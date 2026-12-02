/**
 * DatabaseBackupTab Component
 * Cloud MySQL / MariaDB sync configuration, test connection, manual trigger, and automated backup schedules.
 */

import { showAlertDialog } from '../common/DialogModal.js';

export function renderDatabaseBackupTab(container) {
  let currentBackupSettings = {};

  container.innerHTML = `
    <div class="card-modern" style="padding: 1.75rem; background: white;">
      <div style="display: flex; align-items: flex-start; justify-content: space-between; border-bottom: 1px solid var(--slate-100); padding-bottom: 1.25rem; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 0.75rem;">
        <div style="display: flex; gap: 0.875rem;">
          <div style="width: 2.5rem; height: 2.5rem; border-radius: 0.5rem; background: #eff6ff; color: #2563eb; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">
            ☁️
          </div>
          <div>
            <h2 style="font-size: 1.0625rem; font-weight: 800; color: var(--slate-900); margin: 0;">Online Cloud Database Backup (MySQL / MariaDB)</h2>
            <p style="font-size: 0.8125rem; color: var(--slate-500); margin-top: 0.25rem;">
              Configure remote cloud database credentials to automatically synchronize local SQLite records.
            </p>
          </div>
        </div>
        
        <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
          <span style="font-size: 0.8125rem; font-weight: 700; color: var(--slate-700);">Auto Backup</span>
          <input type="checkbox" id="backup-enabled-toggle" style="width: 1.25rem; height: 1.25rem; accent-color: var(--primary-600); cursor: pointer;">
        </label>
      </div>

      <!-- Status Pill Box -->
      <div id="backup-status-banner" style="background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: 0.5rem; padding: 0.875rem 1rem; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;">
        <div style="display: flex; align-items: center; gap: 0.625rem;">
          <span id="backup-status-indicator" style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #94a3b8;"></span>
          <div>
            <div id="backup-status-text" style="font-size: 0.8125rem; font-weight: 700; color: var(--slate-800);">Status: Loading...</div>
            <div id="backup-last-time" style="font-size: 0.75rem; color: var(--slate-500); margin-top: 0.125rem;">Last Sync: Never</div>
          </div>
        </div>
        <button id="btn-manual-sync" class="btn-primary" style="font-size: 0.75rem; padding: 0.45rem 0.875rem; display: inline-flex; align-items: center; gap: 0.375rem;">
          <span>⚡</span>
          <span>Sync Now (Manual Backup)</span>
        </button>
      </div>

      <!-- Connection Form -->
      <form id="backup-config-form" onsubmit="return false;" dir="ltr">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem; margin-bottom: 1.25rem;">
          
          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase;">
              Server Host / IP <span style="color: #ef4444;">*</span>
            </label>
            <input type="text" id="cfg-host" placeholder="e.g. sql.myhosting.com" dir="ltr" style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; direction: ltr !important; text-align: left !important;" />
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase;">
              Port (Default 3306)
            </label>
            <input type="number" id="cfg-port" value="3306" dir="ltr" style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; direction: ltr !important; text-align: left !important;" />
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase;">
              Database Name <span style="color: #ef4444;">*</span>
            </label>
            <input type="text" id="cfg-database" placeholder="e.g. qdc_cloud_backup" dir="ltr" style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; direction: ltr !important; text-align: left !important;" />
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase;">
              Database User <span style="color: #ef4444;">*</span>
            </label>
            <input type="text" id="cfg-user" placeholder="e.g. qdc_dbuser" dir="ltr" style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; direction: ltr !important; text-align: left !important;" />
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase;">
              Database Password
            </label>
            <input type="password" id="cfg-password" placeholder="Enter DB password" dir="ltr" style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; direction: ltr !important; text-align: left !important;" />
            <span id="cfg-pwd-hint" style="font-size: 0.6875rem; color: var(--slate-400); display: none; margin-top: 2px;">
              Password already saved securely. Leave blank to keep unchanged.
            </span>
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase;">
              Backup Frequency (Interval)
            </label>
            <select id="cfg-interval" dir="ltr" style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; background: white;">
              <option value="1">Every 1 Hour</option>
              <option value="3">Every 3 Hours</option>
              <option value="6" selected>Every 6 Hours (Recommended)</option>
              <option value="12">Every 12 Hours</option>
              <option value="24">Daily (Every 24 Hours)</option>
            </select>
          </div>

        </div>

        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid var(--slate-100); padding-top: 1.25rem;">
          <button id="btn-test-connection" type="button" class="btn-secondary" style="font-size: 0.8125rem; padding: 0.55rem 1rem; display: inline-flex; align-items: center; gap: 0.375rem;">
            <span>🔌</span>
            <span>Test Connection</span>
          </button>
          <button id="btn-save-settings" type="button" class="btn-primary" style="font-size: 0.8125rem; padding: 0.55rem 1.25rem; display: inline-flex; align-items: center; gap: 0.375rem;">
            <span>💾</span>
            <span>Save & Connect</span>
          </button>
        </div>
      </form>
    </div>
  `;

  async function loadSettings() {
    try {
      const res = await window.pyApi.get_backup_settings();
      if (res && res.success && res.settings) {
        currentBackupSettings = res.settings;
        populateBackupForm(container, currentBackupSettings);
      }
    } catch (e) {
      console.error('Failed to load backup settings:', e);
    }
  }

  function populateBackupForm(root, s) {
    if (!s) return;
    root.querySelector('#backup-enabled-toggle').checked = !!s.enabled;
    root.querySelector('#cfg-host').value = s.host || '';
    root.querySelector('#cfg-port').value = s.port || 3306;
    root.querySelector('#cfg-database').value = s.database || '';
    root.querySelector('#cfg-user').value = s.user || '';
    root.querySelector('#cfg-interval').value = s.interval_hours || 6;

    if (s.has_password) {
      const hint = root.querySelector('#cfg-pwd-hint');
      if (hint) hint.style.display = 'block';
    }

    const lastTime = s.last_backup_time || 'Never';
    root.querySelector('#backup-last-time').textContent = `Last Sync: ${lastTime}`;

    if (s.last_backup_status === 'success') {
      updateBackupStatusBanner(root, 'success', s.last_backup_message || 'Online backup synced successfully');
    } else if (s.last_backup_status === 'error') {
      updateBackupStatusBanner(root, 'error', s.last_backup_message || 'Last backup failed');
    } else if (s.enabled) {
      updateBackupStatusBanner(root, 'connected', `Auto sync active (every ${s.interval_hours} hrs)`);
    } else {
      updateBackupStatusBanner(root, 'disabled', 'Auto sync is paused');
    }
  }

  function getBackupFormData(root) {
    const host = root.querySelector('#cfg-host').value.trim();
    const port = parseInt(root.querySelector('#cfg-port').value || 3306, 10);
    const database = root.querySelector('#cfg-database').value.trim();
    const user = root.querySelector('#cfg-user').value.trim();
    const password = root.querySelector('#cfg-password').value;

    const data = {
      host,
      port,
      database,
      user,
      has_password: currentBackupSettings ? currentBackupSettings.has_password : false
    };
    if (password) data.password = password;
    return data;
  }

  function updateBackupStatusBanner(root, status, message) {
    const dot = root.querySelector('#backup-status-indicator');
    const txt = root.querySelector('#backup-status-text');
    if (!dot || !txt) return;

    if (status === 'success' || status === 'connected') {
      dot.style.background = '#22c55e';
      dot.style.boxShadow = '0 0 6px rgba(34,197,94,0.6)';
      txt.textContent = message;
      txt.style.color = '#15803d';
    } else if (status === 'error') {
      dot.style.background = '#ef4444';
      dot.style.boxShadow = '0 0 6px rgba(239,68,68,0.6)';
      txt.textContent = message;
      txt.style.color = '#b91c1c';
    } else {
      dot.style.background = '#94a3b8';
      dot.style.boxShadow = 'none';
      txt.textContent = message;
      txt.style.color = '#475569';
    }
  }

  // Event Listeners
  container.querySelector('#btn-test-connection').onclick = async () => {
    const btn = container.querySelector('#btn-test-connection');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerText = 'Testing...';
    const payload = getBackupFormData(container);
    try {
      const res = await window.pyApi.test_backup_connection(JSON.stringify(payload));
      if (res && res.success) {
        await showAlertDialog({
          title: 'Connection Successful',
          message: res.message || 'Remote database connection verified. Database is ready for synchronization.',
          type: 'success'
        });
        updateBackupStatusBanner(container, 'success', 'Connection Verified: Ready for sync');
      } else {
        await showAlertDialog({
          title: 'Connection Failed',
          message: res ? res.error : 'Unknown connection error.',
          type: 'danger'
        });
        updateBackupStatusBanner(container, 'error', 'Connection Failed: ' + (res ? res.error : ''));
      }
    } catch (err) {
      await showAlertDialog({
        title: 'Connection Test Error',
        message: err.message || 'An unexpected error occurred.',
        type: 'danger'
      });
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  };

  container.querySelector('#btn-save-settings').onclick = async () => {
    const btn = container.querySelector('#btn-save-settings');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerText = 'Saving...';
    const payload = getBackupFormData(container);
    payload.enabled = container.querySelector('#backup-enabled-toggle').checked;
    payload.interval_hours = parseFloat(container.querySelector('#cfg-interval').value || 6);

    try {
      const res = await window.pyApi.save_backup_settings(JSON.stringify(payload));
      if (res && res.success) {
        currentBackupSettings = res.settings || currentBackupSettings;
        if (window.showToast) window.showToast('💾 Backup settings saved successfully!');
        updateBackupStatusBanner(container, payload.enabled ? 'connected' : 'disabled', payload.enabled ? `Auto sync active (every ${payload.interval_hours} hrs)` : 'Auto sync paused');
      } else {
        await showAlertDialog({
          title: 'Save Settings Error',
          message: res ? res.error : 'Unknown error saving settings.',
          type: 'warning'
        });
      }
    } catch (err) {
      await showAlertDialog({
        title: 'Save Error',
        message: err.message || 'An unexpected error occurred.',
        type: 'danger'
      });
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  };

  container.querySelector('#btn-manual-sync').onclick = async () => {
    const btn = container.querySelector('#btn-manual-sync');
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerText = 'Syncing...';
    try {
      const res = await window.pyApi.trigger_manual_backup();
      if (res && res.success) {
        if (window.showToast) window.showToast('✅ ' + (res.message || 'Backup completed!'));
        const now = new Date().toLocaleTimeString();
        updateBackupStatusBanner(container, 'success', `Synced successfully at ${now}`);
        container.querySelector('#backup-last-time').textContent = `Last Sync: Just now (${now})`;
      } else {
        await showAlertDialog({
          title: 'Backup Failed',
          message: res ? res.error : 'Manual backup execution failed.',
          type: 'danger'
        });
        updateBackupStatusBanner(container, 'error', 'Last sync failed: ' + (res ? res.error : ''));
      }
    } catch (err) {
      await showAlertDialog({
        title: 'Sync Error',
        message: err.message || 'An unexpected error occurred.',
        type: 'danger'
      });
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  };

  const toggle = container.querySelector('#backup-enabled-toggle');
  toggle.onchange = () => {
    if (!toggle.checked) updateBackupStatusBanner(container, 'disabled', 'Auto sync disabled');
    else updateBackupStatusBanner(container, 'connected', `Auto sync active (every ${container.querySelector('#cfg-interval').value} hrs)`);
  };

  loadSettings();
}
