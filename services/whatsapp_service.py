"""
QDC Store Terminal - Background WhatsApp Automation Service
Sends WhatsApp notifications automatically in the background using Microsoft Edge
via Chrome DevTools Protocol (CDP) with a persistent WhatsApp Web session —
zero external browser tabs and zero manual "Send" clicks after one-time QR link.
"""
import os
import json
import time
import socket
import subprocess
import urllib.parse
import logging
import threading
from typing import List, Dict, Any, Optional

import requests
import websocket

import config

logger = logging.getLogger("qdc.whatsapp")

SESSION_DIR = os.path.join(config.DATA_DIR, "whatsapp_session")
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"
)
EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


class _EdgeCDPClient:
    """Minimal synchronous CDP client over websocket-client."""

    def __init__(self, ws_url: str):
        self.ws = websocket.create_connection(ws_url, timeout=15)
        self._msg_id = 0

    def call(self, method: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        self._msg_id += 1
        req_id = self._msg_id
        payload = {"id": req_id, "method": method, "params": params or {}}
        self.ws.send(json.dumps(payload))
        deadline = time.time() + 20.0
        while time.time() < deadline:
            raw = self.ws.recv()
            data = json.loads(raw)
            if data.get("id") == req_id:
                if "error" in data:
                    raise RuntimeError(str(data["error"]))
                return data.get("result", {})
        raise TimeoutError(f"CDP timeout waiting for {method}")

    def eval_js(self, expression: str) -> Any:
        res = self.call(
            "Runtime.evaluate",
            {"expression": expression, "returnByValue": True, "awaitPromise": False},
        )
        return res.get("result", {}).get("value")

    def navigate(self, url: str) -> None:
        self.call("Page.navigate", {"url": url})

    def close(self) -> None:
        try:
            self.ws.close()
        except Exception:
            pass


class WhatsAppService:
    _lock = threading.Lock()
    _status: Dict[str, Any] = {
        "active": False,
        "needs_qr": False,
        "total": 0,
        "sent": 0,
        "failed": 0,
        "current_customer": "",
        "last_error": "",
    }

    @classmethod
    def get_status(cls) -> Dict[str, Any]:
        return dict(cls._status)

    @staticmethod
    def format_pk_phone(raw_phone: str) -> str:
        digits = "".join(ch for ch in str(raw_phone or "") if ch.isdigit())
        if digits.startswith("03") and len(digits) == 11:
            return "92" + digits[1:]
        if digits.startswith("3") and len(digits) == 10:
            return "92" + digits
        return digits

    @classmethod
    def is_session_initialized(cls) -> bool:
        return os.path.isdir(SESSION_DIR) and any(os.scandir(SESSION_DIR))

    @staticmethod
    def _find_edge_exe() -> Optional[str]:
        for path in EDGE_CANDIDATES:
            if os.path.isfile(path):
                return path
        return None

    @staticmethod
    def _free_port() -> int:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(("127.0.0.1", 0))
            return int(s.getsockname()[1])

    @classmethod
    def _launch_edge_cdp(cls, edge_exe: str, headless: bool) -> tuple:
        os.makedirs(SESSION_DIR, exist_ok=True)
        port = cls._free_port()
        cmd = [
            edge_exe,
            f"--remote-debugging-port={port}",
            f"--user-data-dir={SESSION_DIR}",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-blink-features=AutomationControlled",
            f"--user-agent={USER_AGENT}",
        ]
        if headless:
            cmd.append("--headless=new")
            cmd.append("--disable-gpu")
        else:
            cmd.append("--window-size=980,760")
        cmd.append("https://web.whatsapp.com")

        creation_flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if headless else 0
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=creation_flags,
        )

        ws_url = None
        deadline = time.time() + 15.0
        while time.time() < deadline:
            try:
                resp = requests.get(f"http://127.0.0.1:{port}/json/list", timeout=1.5)
                pages = resp.json()
                for pg in pages:
                    if pg.get("type") == "page" and pg.get("webSocketDebuggerUrl"):
                        ws_url = pg["webSocketDebuggerUrl"]
                        break
                if ws_url:
                    break
            except Exception:
                pass
            time.sleep(0.35)

        if not ws_url:
            cls._kill_proc(proc)
            raise RuntimeError("Could not connect to Microsoft Edge DevTools port.")

        client = _EdgeCDPClient(ws_url)
        client.call("Page.enable")
        client.call("Runtime.enable")
        return proc, client

    @staticmethod
    def _kill_proc(proc) -> None:
        try:
            proc.terminate()
            proc.wait(timeout=4)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass

    @classmethod
    def _wait_for_login(cls, client: _EdgeCDPClient, timeout_sec: float = 25.0) -> bool:
        deadline = time.time() + timeout_sec
        js_check = """
        (() => {
          if (document.querySelector('div[aria-label="Chat list"], #pane-side, div[data-testid="chat-list-search"]')) {
            return 'LOGGED_IN';
          }
          if (document.querySelector('canvas[aria-label*="Scan"], div[data-ref]')) {
            return 'QR';
          }
          return 'LOADING';
        })()
        """
        while time.time() < deadline:
            try:
                state = client.eval_js(js_check)
                if state == "LOGGED_IN":
                    return True
                if state == "QR" and timeout_sec <= 30.0:
                    return False
            except Exception:
                pass
            time.sleep(0.6)
        return False

    @classmethod
    def _send_single_on_cdp(cls, client: _EdgeCDPClient, clean_phone: str, text: str) -> bool:
        encoded = urllib.parse.quote(text)
        url = f"https://web.whatsapp.com/send?phone={clean_phone}&text={encoded}"
        client.navigate(url)

        js_try_send = """
        (() => {
          const modal = document.querySelector('div[data-animate-modal-popup="true"]');
          if (modal) {
            const txt = (modal.innerText || '').toLowerCase();
            if (txt.includes('invalid') || txt.includes('not on whatsapp')) {
              return 'INVALID';
            }
          }
          const btn = document.querySelector('button[aria-label="Send"]')
            || document.querySelector('span[data-icon="send"]')?.closest('button')
            || document.querySelector('span[data-icon="wds-ic-send-filled"]')?.closest('button');
          if (btn) {
            btn.click();
            return 'SENT';
          }
          return 'WAITING';
        })()
        """
        deadline = time.time() + 30.0
        while time.time() < deadline:
            try:
                res = client.eval_js(js_try_send)
                if res == "SENT":
                    time.sleep(2.5)
                    return True
                if res == "INVALID":
                    logger.warning(f"WhatsApp number invalid/not registered: {clean_phone}")
                    return False
            except Exception:
                pass
            time.sleep(0.6)

        logger.warning(f"Timed out waiting for WhatsApp Send button for {clean_phone}")
        return False

    @classmethod
    def send_bulk_in_background(cls, messages: List[Dict[str, str]]) -> Dict[str, Any]:
        """Queues a list of {'phone', 'name', 'text'} messages to send in background."""
        if not messages:
            return {"started": False, "queued": 0}

        cls._status.update({
            "active": True,
            "needs_qr": False,
            "total": len(messages),
            "sent": 0,
            "failed": 0,
            "current_customer": "",
            "last_error": "",
        })

        t = threading.Thread(
            target=cls._worker_send_bulk,
            args=(list(messages),),
            daemon=True,
        )
        t.start()
        return {"started": True, "queued": len(messages)}

    @classmethod
    def _worker_send_bulk(cls, messages: List[Dict[str, str]]) -> None:
        with cls._lock:
            edge_exe = cls._find_edge_exe()
            if not edge_exe:
                cls._status["active"] = False
                cls._status["last_error"] = "Microsoft Edge not found on this PC."
                logger.error(cls._status["last_error"])
                return

            proc = None
            client = None
            try:
                headless_mode = cls.is_session_initialized()
                proc, client = cls._launch_edge_cdp(edge_exe, headless=headless_mode)
                logged_in = cls._wait_for_login(client, timeout_sec=25.0)

                if not logged_in:
                    cls._status["needs_qr"] = True
                    if headless_mode:
                        client.close()
                        cls._kill_proc(proc)
                        proc, client = cls._launch_edge_cdp(edge_exe, headless=False)

                    logged_in = cls._wait_for_login(client, timeout_sec=120.0)
                    if not logged_in:
                        cls._status["last_error"] = "WhatsApp Web QR scan timed out. Please try again."
                        cls._status["failed"] = len(messages)
                        return

                    cls._status["needs_qr"] = False
                    client.close()
                    cls._kill_proc(proc)
                    proc, client = cls._launch_edge_cdp(edge_exe, headless=True)
                    cls._wait_for_login(client, timeout_sec=20.0)

                for item in messages:
                    name = item.get("name", "Customer")
                    clean_phone = cls.format_pk_phone(item.get("phone", ""))
                    text = item.get("text", "")
                    cls._status["current_customer"] = name

                    if not clean_phone or len(clean_phone) < 10:
                        cls._status["failed"] += 1
                        continue

                    try:
                        ok = cls._send_single_on_cdp(client, clean_phone, text)
                        if ok:
                            cls._status["sent"] += 1
                            logger.info(f"WhatsApp sent in background to {name} ({clean_phone})")
                        else:
                            cls._status["failed"] += 1
                    except Exception as send_err:
                        cls._status["failed"] += 1
                        logger.error(f"WhatsApp send error for {name} ({clean_phone}): {send_err}")

            except Exception as e:
                cls._status["last_error"] = str(e)
                logger.error(f"WhatsApp background worker error: {e}")
            finally:
                if client:
                    client.close()
                if proc:
                    cls._kill_proc(proc)
                cls._status["active"] = False
                cls._status["current_customer"] = ""
