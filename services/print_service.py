"""
QDC Store Terminal - Thermal Receipt Print Service
Generates exact 80mm/42-column ASCII receipt layouts, spools to native Windows thermal printers,
generates 80mm high-res PDF slips, and automates WhatsApp invoice sharing.
"""
import os
import sys
import logging
import subprocess
import textwrap
from typing import Dict, Any, Optional

logger = logging.getLogger("qdc.print")

STORE_INFO = {
    "name": "QUICK DRY CLEANING SOFTWARE",
    "branch": "Main Commercial Market, DHA Phase 5, Lahore",
    "phone": "Tel: 042-35890000 | Mob: 0300-8800957"
}

class PrintService:
    @staticmethod
    def get_receipt_settings(settings: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Loads receipt settings from SQLite store_settings (with safe defaults fallback)."""
        if settings is not None:
            return settings
        try:
            from database.db import get_connection
            from database.repositories.settings_repo import SettingsRepo
            conn = get_connection()
            try:
                return SettingsRepo.get_receipt_settings(conn)
            finally:
                conn.close()
        except Exception as e:
            logger.warning(f"Could not load receipt settings from DB, using defaults: {e}")
            from database.repositories.settings_repo import RECEIPT_DEFAULTS
            return dict(RECEIPT_DEFAULTS)

    @staticmethod
    def get_store_info() -> Dict[str, Any]:
        """Loads store information from SQLite store_settings (with safe defaults fallback)."""
        try:
            from database.db import get_connection
            from database.repositories.settings_repo import SettingsRepo
            conn = get_connection()
            try:
                return SettingsRepo.get_store_info(conn)
            finally:
                conn.close()
        except Exception as e:
            logger.warning(f"Could not load store info from DB, using defaults: {e}")
            from database.repositories.settings_repo import STORE_INFO_DEFAULTS
            return dict(STORE_INFO_DEFAULTS)

    @classmethod
    def _format_store_meta(cls) -> Dict[str, str]:
        """Returns normalized name, branch/address, contact line, and email from saved store info."""
        info = cls.get_store_info()
        name = str(info.get("store_name") or STORE_INFO["name"]).strip()
        branch = str(info.get("store_address") or STORE_INFO["branch"]).strip()
        phone = str(info.get("store_phone") or "").strip()
        mobile = str(info.get("store_mobile") or "").strip()
        contact_parts = []
        if phone:
            contact_parts.append(f"Tel: {phone}")
        if mobile:
            contact_parts.append(f"Mob: {mobile}")
        contact = " | ".join(contact_parts) if contact_parts else STORE_INFO["phone"]
        email = str(info.get("store_email") or "").strip()
        return {"name": name, "branch": branch, "phone": contact, "email": email}

    @staticmethod
    def _extract_order_time(order: Dict[str, Any]) -> str:
        """Extracts HH:MM time string from order_time / created_at or returns current time."""
        raw = str(order.get("order_time") or order.get("created_at") or "").strip()
        if " " in raw:
            raw = raw.split(" ", 1)[1]
        elif "T" in raw:
            raw = raw.split("T", 1)[1]
        if len(raw) >= 5 and ":" in raw:
            return raw[:5]
        from datetime import datetime
        return datetime.now().strftime("%H:%M")

    @classmethod
    def format_receipt_text(cls, order: Dict[str, Any], settings: Optional[Dict[str, Any]] = None) -> str:
        """Formats an exact 40-42 column monospace thermal slip respecting store receipt settings."""
        cfg = cls.get_receipt_settings(settings)
        order_no = order.get("order_no", order.get("orderNo", "1001"))
        customer_name = order.get("customer_name", order.get("customerName", "Valued Customer"))
        phone = order.get("phone", order.get("mobile", "0300-0000000"))
        order_date = order.get("order_date", order.get("orderDate", "2026-10-16"))
        due_date = order.get("due_date", order.get("dueDate", "2026-10-19"))
        items = order.get("items", [])

        width = 42
        divider = "-" * width
        double_divider = "=" * width

        store = cls._format_store_meta()
        branch_lines = textwrap.wrap(store["branch"], width=width) or [store["branch"]]

        lines = [
            store["name"].center(width)
        ]
        for bl in branch_lines:
            lines.append(bl.center(width))
        lines.extend([
            store["phone"].center(width),
            double_divider,
            f"INVOICE / TOKEN: #{order_no}".center(width),
            double_divider,
            f"Customer: {customer_name[:28]}",
        ])
        if cfg.get("print_phone", True):
            lines.append(f"Mobile  : {phone}")

        booking_str = f"Booking : {order_date}"
        if cfg.get("print_order_time", False):
            booking_str += f" {cls._extract_order_time(order)}"
        if cfg.get("print_due_date", True):
            if len(booking_str) <= 22:
                lines.append(f"{booking_str}   Due: {due_date}")
            else:
                lines.append(booking_str)
                lines.append(f"Due Date: {due_date}")
        else:
            lines.append(booking_str)

        show_price = cfg.get("print_price_details", True)
        show_svc = cfg.get("print_service", True)
        show_border = cfg.get("print_outline_border", False)

        table_div = ("+" + "-" * (width - 2) + "+") if show_border else divider
        lines.append(table_div)
        if show_price:
            hdr = f"{'ITEM / SERVICE' if show_svc else 'ITEM':<22}{'PCS':>4}{'RATE':>7}{'TOTAL':>9}"
        else:
            hdr = f"{'ITEM / SERVICE' if show_svc else 'ITEM':<34}{'PCS':>8}"
        lines.append(hdr)
        lines.append(table_div)

        total_pcs = 0
        gross_amount = 0

        for it in items:
            name = it.get("name", it.get("item_name", "Garment"))
            raw_svc = str(it.get("service", it.get("service_name", "DC"))).lower()
            if "dry" in raw_svc or "dc" in raw_svc:
                svc = "DC"
            elif "wash" in raw_svc or "wi" in raw_svc:
                svc = "WI"
            elif "iron" in raw_svc or "steam" in raw_svc or "si" in raw_svc:
                svc = "SI"
            else:
                svc = raw_svc[:2].upper()

            pcs = int(it.get("pcs", it.get("qty", 1)))
            price = float(it.get("unit_price", it.get("price", 0)))
            tot = float(it.get("total_price", price * pcs))

            total_pcs += pcs
            gross_amount += tot

            if show_svc:
                item_label = f"{name[:17]} [{svc}]" if show_price else f"{name[:28]} [{svc}]"
            else:
                item_label = name[:22] if show_price else name[:33]

            if show_price:
                lines.append(f"{item_label:<22}{pcs:>4}{int(price):>7}{int(tot):>9}")
            else:
                lines.append(f"{item_label:<34}{pcs:>8}")

            remarks = it.get("remarks")
            color = it.get("color")
            if (remarks and remarks != "None") or (color and color != "Default"):
                detail = f"  * {color or ''} {remarks or ''}".strip()
                lines.append(detail[:width])

        total_pcs = order.get("total_pcs", total_pcs or 1)
        gross_amount = float(order.get("amount", gross_amount))
        advance_paid = float(order.get("advance_paid", order.get("advance", 0)))
        balance = float(order.get("balance", gross_amount - advance_paid))
        tax_amount = float(order.get("tax_amount", order.get("tax", 0)) or 0)
        prev_due = float(order.get("previous_due", 0) or 0)

        clean_phone = str(phone).replace("-", "")[-4:] if phone else "9999"
        barcode_token = f"*ORD-{order_no}-{clean_phone}*"

        lines.append(table_div)
        if cfg.get("print_pieces_row", False):
            lines.append(f"{'TOTAL PIECES':<24}{total_pcs:>18}")

        if cfg.get("print_amount", True):
            amt_label = "GROSS AMOUNT" if cfg.get("print_pieces_row", False) else f"GROSS ({total_pcs} Pcs)"
            lines.append(f"{amt_label:<24}{f'Rs. {int(gross_amount)}':>18}")
            if cfg.get("print_tax_amount", False):
                lines.append(f"{'TAX / GST':<24}{f'Rs. {int(tax_amount)}':>18}")
            if cfg.get("print_previous_due", False) and prev_due > 0:
                lines.append(f"{'PREVIOUS DUE':<24}{f'Rs. {int(prev_due)}':>18}")
            lines.append(f"{'ADVANCE PAID':<24}{f'Rs. {int(advance_paid)}':>18}")
            lines.extend([
                double_divider,
                f"{'BALANCE DUE':<20}{f'Rs. {int(balance)}':>22}",
                double_divider,
            ])

        if cfg.get("print_barcode", True):
            lines.extend([
                "",
                "||| | |||| | ||| ||||| | |||| |||".center(width),
                barcode_token.center(width),
            ])

        if cfg.get("print_signature_box", False):
            lines.extend([
                "",
                "Customer Sign: _______________________",
            ])

        if cfg.get("terms_enabled", True):
            terms = [str(cfg.get(f"terms_{i}", "") or "").strip() for i in range(1, 5)]
            terms = [t for t in terms if t]
            if terms:
                lines.append("")
                lines.append("TERMS & CONDITIONS:".center(width))
                for idx, t in enumerate(terms, 1):
                    lines.append(f"{idx}. {t}"[:width].center(width))

        footer_msg = str(cfg.get("receipt_footer") or "").strip()
        lines.append(divider)
        if footer_msg:
            lines.append(footer_msg[:width].center(width))
        lines.append("Software by Devex Solutions | 03228483029".center(width))
        lines.append("\n\n\n")  # Paper feed lines for paper cutter

        return "\n".join(lines)

    @classmethod
    def generate_receipt_pdf(cls, order: Dict[str, Any], output_path: Optional[str] = None, settings: Optional[Dict[str, Any]] = None) -> str:
        """Generates an authentic 80mm thermal receipt PDF matching the on-screen preview and receipt settings."""
        import config
        from reportlab.lib.pagesizes import mm, inch
        from reportlab.pdfgen import canvas
        from reportlab.lib import colors

        cfg = cls.get_receipt_settings(settings)
        is_laser = cfg.get("order_printer_type", "thermal") == "laser"
        order_no = str(order.get("order_no", order.get("orderNo", "1001")))
        customer_name = order.get("customer_name", order.get("customerName", "Valued Customer"))
        phone = order.get("phone", order.get("mobile", "0300-0000000"))
        order_date = order.get("order_date", order.get("orderDate", "2026-10-16"))
        due_date = order.get("due_date", order.get("dueDate", "2026-10-19"))
        items = order.get("items", [])

        if not output_path:
            receipts_dir = os.path.join(config.DATA_DIR, "receipts")
            os.makedirs(receipts_dir, exist_ok=True)
            output_path = os.path.join(receipts_dir, f"Receipt_#{order_no}.pdf")
        else:
            os.makedirs(os.path.dirname(output_path), exist_ok=True)

        if is_laser:
            page_width = 8.5 * inch
            page_height = max(5.5 * inch, (len(items) * 6 + 90) * mm)
            margin = 10 * mm
        else:
            page_width = 80 * mm
            line_count = len(items) * 2 + 36
            page_height = max(195, line_count * 5.5) * mm
            margin = 4 * mm

        c = canvas.Canvas(output_path, pagesize=(page_width, page_height))
        y = page_height - 10 * mm
        content_width = page_width - (2 * margin)

        # Header
        store = cls._format_store_meta()
        c.setFont("Helvetica-Bold", 10.5)
        c.drawCentredString(page_width / 2, y, store["name"])
        y -= 4 * mm

        c.setFont("Helvetica", 7.5)
        c.drawCentredString(page_width / 2, y, store["branch"])
        y -= 3.5 * mm
        c.drawCentredString(page_width / 2, y, store["phone"])
        y -= 4.5 * mm

        # Invoice banner
        c.setFillColor(colors.HexColor("#0f172a"))
        c.rect(margin, y - 2 * mm, content_width, 6 * mm, fill=1, stroke=0)
        c.setFillColor(colors.white)
        c.setFont("Helvetica-Bold", 9)
        c.drawCentredString(page_width / 2, y, f"INVOICE / TOKEN: #{order_no}")
        c.setFillColor(colors.black)
        y -= 7 * mm

        # Customer Details
        c.setFont("Helvetica-Bold", 8)
        c.drawString(margin, y, "Customer:")
        c.setFont("Helvetica", 8)
        c.drawString(margin + 16 * mm, y, str(customer_name)[:28])
        y -= 4 * mm

        if cfg.get("print_phone", True):
            c.setFont("Helvetica-Bold", 8)
            c.drawString(margin, y, "Mobile:")
            c.setFont("Helvetica", 8)
            c.drawString(margin + 16 * mm, y, str(phone))
            y -= 4 * mm

        booking_val = f"{order_date} {cls._extract_order_time(order)}" if cfg.get("print_order_time", False) else str(order_date)
        c.setFont("Helvetica-Bold", 8)
        c.drawString(margin, y, "Booking:")
        c.setFont("Helvetica", 8)
        c.drawString(margin + 16 * mm, y, booking_val)
        if cfg.get("print_due_date", True):
            c.setFont("Helvetica-Bold", 8)
            c.drawString(margin + 42 * mm, y, "Due:")
            c.setFont("Helvetica", 8)
            c.drawString(margin + 50 * mm, y, str(due_date))
        y -= 5 * mm

        show_price = cfg.get("print_price_details", True)
        show_svc = cfg.get("print_service", True)
        show_border = cfg.get("print_outline_border", False)

        table_top_y = y + 1 * mm
        # Table Header Line
        if not show_border:
            c.setDash(2, 2)
        c.line(margin, y, page_width - margin, y)
        y -= 3.5 * mm

        c.setFont("Helvetica-Bold", 7.5)
        c.drawString(margin + (1 * mm if show_border else 0), y, "ITEM / SERVICE" if show_svc else "ITEM")
        if show_price:
            c.drawRightString(margin + 42 * mm, y, "PCS")
            c.drawRightString(margin + 56 * mm, y, "RATE")
            c.drawRightString(page_width - margin - (1 * mm if show_border else 0), y, "TOTAL")
        else:
            c.drawRightString(page_width - margin - (1 * mm if show_border else 0), y, "PCS")
        y -= 2 * mm
        c.line(margin, y, page_width - margin, y)
        c.setDash()
        y -= 4 * mm

        total_pcs = 0
        gross_amount = 0

        for it in items:
            name = it.get("name", it.get("item_name", "Garment"))
            raw_svc = str(it.get("service", it.get("service_name", "DC"))).lower()
            if "dry" in raw_svc or "dc" in raw_svc:
                svc_tag = "[DC]"
            elif "wash" in raw_svc or "wi" in raw_svc:
                svc_tag = "[WI]"
            elif "iron" in raw_svc or "steam" in raw_svc or "si" in raw_svc:
                svc_tag = "[SI]"
            else:
                svc_tag = f"[{raw_svc[:2].upper()}]"

            pcs = int(it.get("pcs", it.get("qty", 1)))
            price = float(it.get("unit_price", it.get("price", 0)))
            tot = float(it.get("total_price", price * pcs))

            total_pcs += pcs
            gross_amount += tot

            c.setFont("Helvetica-Bold", 8)
            item_lbl = f"{name[:16]} {svc_tag}" if show_svc else str(name)[:22]
            c.drawString(margin + (1 * mm if show_border else 0), y, item_lbl)
            c.setFont("Helvetica", 8)
            if show_price:
                c.drawRightString(margin + 42 * mm, y, str(pcs))
                c.drawRightString(margin + 56 * mm, y, str(int(price)))
                c.setFont("Helvetica-Bold", 8)
                c.drawRightString(page_width - margin - (1 * mm if show_border else 0), y, str(int(tot)))
            else:
                c.drawRightString(page_width - margin - (1 * mm if show_border else 0), y, str(pcs))
            y -= 3.5 * mm

            remarks = it.get("remarks")
            color = it.get("color")
            if (remarks and remarks != "None") or (color and color != "Default"):
                detail_txt = f"* {color or ''} {remarks or ''}".strip()
                c.setFont("Helvetica-Oblique", 7)
                c.setFillColor(colors.HexColor("#475569"))
                c.drawString(margin + 2 * mm, y, detail_txt[:35])
                c.setFillColor(colors.black)
                y -= 3.5 * mm

            y -= 1 * mm

        if show_border:
            c.rect(margin, y, content_width, table_top_y - y, fill=0, stroke=1)
        else:
            c.setDash(2, 2)
            c.line(margin, y, page_width - margin, y)
            c.setDash()
        y -= 4 * mm

        # Financial Totals
        total_pcs = order.get("total_pcs", total_pcs or 1)
        gross_amount = float(order.get("amount", gross_amount))
        advance_paid = float(order.get("advance_paid", order.get("advance", 0)))
        balance = float(order.get("balance", max(0, gross_amount - advance_paid)))
        tax_amount = float(order.get("tax_amount", order.get("tax", 0)) or 0)
        prev_due = float(order.get("previous_due", 0) or 0)

        if cfg.get("print_pieces_row", False):
            c.setFont("Helvetica-Bold", 8)
            c.drawString(margin, y, "TOTAL PIECES:")
            c.drawRightString(page_width - margin, y, f"{total_pcs} Pcs")
            y -= 4 * mm

        if cfg.get("print_amount", True):
            c.setFont("Helvetica-Bold", 8)
            gross_lbl = "Gross Subtotal:" if cfg.get("print_pieces_row", False) else f"Gross Subtotal ({total_pcs} Pcs):"
            c.drawString(margin, y, gross_lbl)
            c.drawRightString(page_width - margin, y, f"Rs. {int(gross_amount)}")
            y -= 4 * mm

            if cfg.get("print_tax_amount", False):
                c.drawString(margin, y, "Tax / GST:")
                c.drawRightString(page_width - margin, y, f"Rs. {int(tax_amount)}")
                y -= 4 * mm

            if cfg.get("print_previous_due", False) and prev_due > 0:
                c.drawString(margin, y, "Previous Due:")
                c.drawRightString(page_width - margin, y, f"Rs. {int(prev_due)}")
                y -= 4 * mm

            c.drawString(margin, y, "Advance Paid:")
            c.drawRightString(page_width - margin, y, f"Rs. {int(advance_paid)}")
            y -= 4.5 * mm

            # Balance Box
            c.setFillColor(colors.HexColor("#f1f5f9"))
            c.rect(margin, y - 2 * mm, content_width, 7 * mm, fill=1, stroke=0)
            c.setFillColor(colors.HexColor("#b91c1c") if balance > 0 else colors.HexColor("#15803d"))
            c.setFont("Helvetica-Bold", 9)
            c.drawString(margin + 2 * mm, y + 1 * mm, "BALANCE DUE:")
            c.drawRightString(page_width - margin - 2 * mm, y + 1 * mm, f"Rs. {int(balance)}")
            c.setFillColor(colors.black)
            y -= 9 * mm

        # Barcode Simulation
        c.setDash()
        if cfg.get("print_barcode", True):
            clean_phone = str(phone).replace("-", "").replace(" ", "")[-4:] if phone else "9999"
            barcode_token = f"*ORD-{order_no}-{clean_phone}*"

            bar_x = margin + 10 * mm
            pattern = [2, 1, 3, 1, 2, 4, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 4, 1, 3, 2, 1, 2, 3, 1, 4, 2, 1]
            for w in pattern:
                c.rect(bar_x, y, w * 0.8, 8 * mm, fill=1, stroke=0)
                bar_x += (w * 0.8) + 1

            y -= 4 * mm
            c.setFont("Courier-Bold", 8)
            c.drawCentredString(page_width / 2, y, barcode_token)
            y -= 5 * mm

        # Customer Signature Box
        if cfg.get("print_signature_box", False):
            c.setFont("Helvetica", 7.5)
            c.drawString(margin, y, "Customer Signature: ________________________")
            y -= 6 * mm

        # Terms & Conditions
        if cfg.get("terms_enabled", True):
            terms = [str(cfg.get(f"terms_{i}", "") or "").strip() for i in range(1, 5)]
            terms = [t for t in terms if t]
            if terms:
                c.setFont("Helvetica-Bold", 6.5)
                c.drawCentredString(page_width / 2, y, "TERMS & CONDITIONS")
                y -= 3 * mm
                c.setFont("Helvetica", 6)
                for idx, t in enumerate(terms, 1):
                    c.drawCentredString(page_width / 2, y, f"{idx}. {t}"[:55])
                    y -= 2.5 * mm
                y -= 1 * mm

        footer_msg = str(cfg.get("receipt_footer") or "").strip()
        if footer_msg:
            c.setFont("Helvetica-Bold", 7)
            c.drawCentredString(page_width / 2, y, footer_msg[:48])
            y -= 3.5 * mm
        c.setFont("Helvetica", 6)
        c.setFillColor(colors.HexColor("#475569"))
        c.drawCentredString(page_width / 2, y, "Software by Devex Solutions | Need Software? 0322-8483029")
        c.setFillColor(colors.black)

        c.showPage()
        c.save()
        logger.info(f"Thermal receipt PDF generated: {output_path}")
        return output_path

    @classmethod
    def format_whatsapp_slip(cls, order: Dict[str, Any], settings: Optional[Dict[str, Any]] = None) -> str:
        """Generates an authentic, beautifully-formatted portable WhatsApp digital receipt."""
        cfg = cls.get_receipt_settings(settings)
        order_no = str(order.get("order_no", order.get("orderNo", "1001")))
        customer_name = order.get("customer_name", order.get("customerName", "Valued Customer"))
        phone = order.get("phone", order.get("mobile", "0300-0000000"))
        order_date = order.get("order_date", order.get("orderDate", "2026-10-16"))
        due_date = order.get("due_date", order.get("dueDate", "2026-10-19"))
        items = order.get("items", [])

        show_svc = cfg.get("print_service", True)
        show_price = cfg.get("print_price_details", True)

        # Item summaries
        item_lines = []
        for idx, it in enumerate(items, 1):
            name = it.get("name", it.get("item_name", "Garment"))
            raw_svc = str(it.get("service", it.get("service_name", "DC"))).lower()
            if "dry" in raw_svc or "dc" in raw_svc:
                svc_label = "Dry Clean"
            elif "wash" in raw_svc or "wi" in raw_svc:
                svc_label = "Wash & Iron"
            elif "iron" in raw_svc or "steam" in raw_svc or "si" in raw_svc:
                svc_label = "Steam Press"
            else:
                svc_label = str(it.get("service", "DC"))

            pcs = int(it.get("pcs", it.get("qty", 1)))
            price = float(it.get("unit_price", it.get("price", 0)))
            tot = float(it.get("total_price", price * pcs))

            title_part = f"{idx}. *{name}*" + (f" [{svc_label}]" if show_svc else "")
            if show_price:
                line = f"{title_part}\n   Qty: {pcs} Pc(s) | Rate: Rs. {int(price):,} | Total: Rs. {int(tot):,}"
            else:
                line = f"{title_part}\n   Qty: {pcs} Pc(s)"

            remarks = it.get("remarks")
            color = it.get("color")
            if (remarks and remarks != "None") or (color and color != "Default"):
                detail_txt = f"{color or ''} {remarks or ''}".strip()
                line += f"\n   _{detail_txt}_"
            item_lines.append(line)

        items_text = "\n\n".join(item_lines) if item_lines else "• Garments received for processing"

        total_pcs = order.get("total_pcs", len(items) or 1)
        gross_amount = int(float(order.get("amount", 0)))
        advance_paid = int(float(order.get("advance_paid", order.get("advance", 0))))
        balance = int(float(order.get("balance", max(0, gross_amount - advance_paid))))

        balance_badge = "🔴 *PAYMENT DUE*" if balance > 0 else "🟢 *PAID & CLEARED*"
        clean_phone = str(phone).replace("-", "").replace(" ", "")[-4:] if phone else "9999"
        barcode_token = f"*ORD-{order_no}-{clean_phone}*"

        booking_line = f"📅 *Booking Date:* {order_date}"
        if cfg.get("print_order_time", False):
            booking_line += f" {cls._extract_order_time(order)}"

        store = cls._format_store_meta()
        parts = [
            f"🧺 *{store['name']}*",
            f"📍 {store['branch']}",
            f"📞 {store['phone']}",
            f"━━━━━━━━━━━━━━━━━━━━━━",
            f"🧾 *INVOICE / TOKEN: #{order_no}*",
            f"━━━━━━━━━━━━━━━━━━━━━━",
            f"👤 *Customer:* {customer_name}",
        ]
        if cfg.get("print_phone", True):
            parts.append(f"📱 *Mobile:* {phone}")
        parts.append(booking_line)
        if cfg.get("print_due_date", True):
            parts.append(f"⏰ *Ready for Pickup:* {due_date}")

        parts.extend([
            f"━━━━━━━━━━━━━━━━━━━━━━",
            f"👕 *GARMENT BREAKDOWN:*\n\n{items_text}\n",
            f"━━━━━━━━━━━━━━━━━━━━━━",
            f"🔢 *Total Pieces:* {total_pcs} Pcs",
        ])

        if cfg.get("print_amount", True):
            parts.append(f"💵 *Gross Subtotal:* Rs. {gross_amount:,}")
            if cfg.get("print_tax_amount", False):
                tax_amt = int(float(order.get("tax_amount", order.get("tax", 0)) or 0))
                parts.append(f"🏛️ *Tax / GST:* Rs. {tax_amt:,}")
            if cfg.get("print_previous_due", False):
                prev_due = int(float(order.get("previous_due", 0) or 0))
                if prev_due > 0:
                    parts.append(f"📌 *Previous Due:* Rs. {prev_due:,}")
            parts.extend([
                f"✅ *Advance Paid:* Rs. {advance_paid:,}",
                f"💰 *Balance Due:* *Rs. {balance:,}* ({balance_badge})",
            ])

        parts.append(f"━━━━━━━━━━━━━━━━━━━━━━")
        if cfg.get("print_barcode", True):
            parts.append(f"🏷️ *Tracking Token:* `{barcode_token}`\n")

        if cfg.get("terms_enabled", True):
            terms = [str(cfg.get(f"terms_{i}", "") or "").strip() for i in range(1, 5)]
            terms = [t for t in terms if t]
            if terms:
                parts.append("📜 *Terms:* " + " | ".join(terms) + "\n")

        footer_msg = str(cfg.get("receipt_footer") or "Thank you for choosing Quick Dry Cleaning!").strip()
        parts.append(f"✨ *{footer_msg}*")
        return "\n".join(parts)

    @classmethod
    def share_on_whatsapp(cls, order: Dict[str, Any], custom_phone: Optional[str] = None, preview_only: bool = False) -> Dict[str, Any]:
        """Sends formatted digital invoice text in the background via WhatsAppService (or returns text only when preview_only=True)."""
        # 1. Extract and format phone
        raw_phone = custom_phone or order.get("phone") or order.get("mobile") or ""
        digits = "".join(ch for ch in str(raw_phone) if ch.isdigit())

        # Pakistan phone standard formatting
        if digits.startswith("03") and len(digits) == 11:
            clean_phone = "92" + digits[1:]
        elif digits.startswith("3") and len(digits) == 10:
            clean_phone = "92" + digits
        elif digits.startswith("92") and len(digits) >= 11:
            clean_phone = digits
        else:
            clean_phone = digits

        # 2. Formatted WhatsApp Message
        wa_text = cls.format_whatsapp_slip(order)

        if preview_only:
            return {
                "success": True,
                "phone": clean_phone or raw_phone,
                "slipText": wa_text,
                "message": "Receipt text generated."
            }

        if not clean_phone:
            return {
                "success": False,
                "error": "Valid customer phone number is required to send WhatsApp receipt.",
                "slipText": wa_text,
            }

        # 3. Queue background WhatsApp send via Edge CDP (no browser window popup)
        from services.whatsapp_service import WhatsAppService
        WhatsAppService.send_bulk_in_background([{"phone": clean_phone, "message": wa_text}])

        return {
            "success": True,
            "phone": clean_phone or raw_phone,
            "slipText": wa_text,
            "needs_qr": not WhatsAppService.is_session_initialized(),
            "message": f"WhatsApp receipt queued in background for {clean_phone or raw_phone}!"
        }

    @classmethod
    def format_customer_reminder_text(cls, customer: Dict[str, Any], orders: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Builds the WhatsApp pickup/readiness reminder text and stats for a customer."""
        raw_phone = customer.get("mobile") or customer.get("phone") or ""
        digits = "".join(ch for ch in str(raw_phone) if ch.isdigit())
        if digits.startswith("03") and len(digits) == 11:
            clean_phone = "92" + digits[1:]
        elif digits.startswith("3") and len(digits) == 10:
            clean_phone = "92" + digits
        elif digits.startswith("92") and len(digits) >= 11:
            clean_phone = digits
        else:
            clean_phone = digits

        cust_name = customer.get("name", "Valued Customer")

        # Calculate summary across orders
        ready_orders = [o for o in orders if (o.get("ready", 0) > 0 or o.get("status") == "Ready for Pickup") and o.get("status") != "Delivered"]
        total_ready_pcs = sum(o.get("ready", 0) for o in ready_orders)
        if total_ready_pcs == 0 and ready_orders:
            total_ready_pcs = sum(o.get("total_pcs", 0) for o in ready_orders)

        process_orders = [o for o in orders if o.get("status") == "In Wash"]
        total_process_pcs = sum(o.get("under_process", o.get("total_pcs", 0)) for o in process_orders)

        total_balance = sum(float(o.get("balance", 0)) for o in orders if o.get("status") != "Delivered")
        if total_balance == 0:
            total_balance = float(customer.get("amount_due") or customer.get("amountDue") or 0)

        store = cls._format_store_meta()
        lines = [
            f"*{store['name']}*",
            f"📍 {store['branch']}",
            f"📞 {store['phone']}",
            "--------------------------------",
            f"Mohtaram *{cust_name}* Sahab,",
        ]

        if total_ready_pcs > 0:
            ready_tokens = ", ".join([f"#{o.get('order_no')}" for o in ready_orders])
            lines.extend([
                "",
                f"🧺 *Aapke {total_ready_pcs} Pcs Kapray Ready Hain!*",
                f"Aapki laundry pack ho kar pickup shelf par tayyar hai.",
                "",
                f"📋 *Ready Order(s):* {ready_tokens}",
                f"✨ *Ready Pieces:* {total_ready_pcs} Pcs",
            ])
            if total_process_pcs > 0:
                lines.append(f"⏳ *Under Process:* {total_process_pcs} Pcs")
        else:
            lines.extend([
                "",
                f"🧺 *Garment Processing Status Update*",
                f"Aapke total *{total_process_pcs or len(orders)} Pcs* kapray abhi washing / steam press process mein hain.",
                f"Jaise hi kapray ready honge, aapko foran aagah kar diya jayega.",
            ])

        if total_balance > 0:
            lines.extend([
                "",
                f"💰 *Payable Balance:* Rs. {int(total_balance)}"
            ])
        else:
            lines.extend([
                "",
                f"💰 *Bill Status:* Paid (All Clear)"
            ])

        lines.extend([
            "",
            "🕒 *Store Timings:* 9:00 AM - 10:30 PM",
            f"Shukriya! {store['name']}.",
            "--------------------------------"
        ])

        return {
            "clean_phone": clean_phone,
            "raw_phone": raw_phone,
            "text": "\n".join(lines),
            "ready_pcs": total_ready_pcs,
            "process_pcs": total_process_pcs,
            "balance": total_balance,
        }

    @classmethod
    def send_customer_whatsapp_reminder(cls, customer: Dict[str, Any], orders: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Sends an authentic WhatsApp pickup and readiness status reminder to the customer.
        Background send via Edge CDP (WhatsAppService) — no browser window popup.
        Calculates ready pieces, in-process pieces, and balance due.
        """
        formatted = cls.format_customer_reminder_text(customer, orders)
        clean_phone = formatted["clean_phone"]
        raw_phone = formatted["raw_phone"]
        wa_text = formatted["text"]

        if not clean_phone:
            return {
                "success": False,
                "error": "Valid customer phone number is required to send WhatsApp reminder.",
                "reminderText": wa_text,
                "readyPcs": formatted["ready_pcs"],
                "processPcs": formatted["process_pcs"],
                "balance": formatted["balance"]
            }

        # Queue background WhatsApp send via Edge CDP (no browser window popup)
        from services.whatsapp_service import WhatsAppService
        WhatsAppService.send_bulk_in_background([{"phone": clean_phone, "message": wa_text}])

        return {
            "success": True,
            "phone": clean_phone or raw_phone,
            "reminderText": wa_text,
            "needs_qr": not WhatsAppService.is_session_initialized(),
            "readyPcs": formatted["ready_pcs"],
            "processPcs": formatted["process_pcs"],
            "balance": formatted["balance"]
        }

    @classmethod
    def check_printer_status(cls) -> Dict[str, Any]:
        """Detects whether a thermal POS printer is attached and working on Windows."""
        try:
            import win32print
            try:
                default_printer = win32print.GetDefaultPrinter()
            except Exception:
                default_printer = None

            try:
                printers = win32print.EnumPrinters(win32print.PRINTER_ENUM_LOCAL | win32print.PRINTER_ENUM_CONNECTIONS)
            except Exception:
                printers = []

            thermal_keywords = [
                "thermal", "pos", "receipt", "80mm", "58mm", "80", "58",
                "xprinter", "epson", "black copper", "rongta", "zywell", "gprinter", "citizen", "bixolon", "star"
            ]

            detected_thermal = None
            all_printer_names = [p[2] for p in printers]

            for name in all_printer_names:
                if any(kw in name.lower() for kw in thermal_keywords):
                    detected_thermal = name
                    break

            if detected_thermal:
                return {
                    "connected": True,
                    "isThermal": True,
                    "printerName": detected_thermal,
                    "defaultPrinter": default_printer,
                    "statusText": f"Thermal Printer Online: {detected_thermal}"
                }
            elif default_printer:
                return {
                    "connected": True,
                    "isThermal": False,
                    "printerName": default_printer,
                    "defaultPrinter": default_printer,
                    "statusText": f"Ready: {default_printer} (Thermal Not Attached)"
                }
            else:
                return {
                    "connected": False,
                    "isThermal": False,
                    "printerName": None,
                    "defaultPrinter": None,
                    "statusText": "No Printer Attached"
                }
        except Exception as e:
            return {
                "connected": False,
                "isThermal": False,
                "printerName": None,
                "defaultPrinter": None,
                "statusText": f"Printer Offline: {e}"
            }

    @classmethod
    def list_printers(cls) -> Dict[str, Any]:
        """Lists all installed Windows printers and the current system default printer."""
        try:
            import win32print
            try:
                default_printer = win32print.GetDefaultPrinter()
            except Exception:
                default_printer = None
            try:
                printers = win32print.EnumPrinters(win32print.PRINTER_ENUM_LOCAL | win32print.PRINTER_ENUM_CONNECTIONS)
                names = [p[2] for p in printers if p and len(p) > 2 and p[2]]
            except Exception:
                names = []
            return {"success": True, "printers": names, "defaultPrinter": default_printer}
        except Exception as e:
            logger.warning(f"list_printers error: {e}")
            return {"success": False, "printers": [], "defaultPrinter": None, "error": str(e)}

    @classmethod
    def spool_receipt(cls, order: Dict[str, Any], printer_name: Optional[str] = None, settings: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Spools formatted receipt to configured printer (Thermal RAW or Laser PDF) with optional store copy."""
        cfg = cls.get_receipt_settings(settings)
        printer_type = cfg.get("order_printer_type", "thermal")
        configured_printer = (cfg.get("order_default_printer") or "").strip()
        add_store_copy = bool(cfg.get("print_additional_store_copy", False))

        receipt_text = cls.format_receipt_text(order, settings=cfg)
        if add_store_copy:
            store_copy_header = "\n" + ("=" * 42) + "\n" + "*** STORE COPY ***".center(42) + "\n" + ("=" * 42) + "\n"
            receipt_text_to_spool = receipt_text + store_copy_header + receipt_text
        else:
            receipt_text_to_spool = receipt_text

        # Save last receipt file for audit / preview
        import config
        receipt_file = os.path.join(config.DATA_DIR, "last_receipt.txt")
        try:
            os.makedirs(os.path.dirname(receipt_file), exist_ok=True)
            with open(receipt_file, "w", encoding="utf-8") as f:
                f.write(receipt_text_to_spool)
        except Exception as e:
            logger.warning(f"Failed to write receipt file: {e}")

        # Laser mode: generate 8.5x5.5 PDF and send to printer / default PDF viewer
        if printer_type == "laser":
            try:
                pdf_path = cls.generate_receipt_pdf(order, settings=cfg)
                if sys.platform == "win32":
                    os.startfile(pdf_path)
                return {
                    "success": True,
                    "printerType": "laser",
                    "pdfPath": pdf_path,
                    "message": f"Laser receipt PDF generated ({os.path.basename(pdf_path)})" + (" + Store Copy" if add_store_copy else ""),
                    "receiptText": receipt_text_to_spool
                }
            except Exception as e:
                logger.warning(f"Laser PDF generation failed, falling back to spool: {e}")

        # Thermal mode: attempt native Windows thermal printing via win32print
        try:
            import win32print
            target_printer = printer_name or configured_printer or win32print.GetDefaultPrinter()
            if target_printer:
                h_printer = win32print.OpenPrinter(target_printer)
                try:
                    h_job = win32print.StartDocPrinter(h_printer, 1, ("QDC Thermal Slip", None, "RAW"))
                    win32print.StartPagePrinter(h_printer)
                    win32print.WritePrinter(h_printer, receipt_text_to_spool.encode("utf-8"))
                    win32print.EndPagePrinter(h_printer)
                    win32print.EndDocPrinter(h_printer)
                    logger.info(f"Receipt spooled successfully to {target_printer}")
                    return {
                        "success": True,
                        "printer": target_printer,
                        "printerType": printer_type,
                        "receiptText": receipt_text_to_spool,
                        "message": f"Receipt spooled to {target_printer}" + (" (+ Store Copy)" if add_store_copy else "")
                    }
                finally:
                    win32print.ClosePrinter(h_printer)
        except Exception as e:
            logger.info(f"Direct hardware print skipped (Printer not configured or non-Windows): {e}")

        return {
            "success": True,
            "printerType": printer_type,
            "message": "Receipt formatted and saved locally (Ready for print dialog)",
            "receiptText": receipt_text_to_spool
        }
