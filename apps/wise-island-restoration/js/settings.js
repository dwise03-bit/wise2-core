/* ==========================================================================
   WISE ISLAND EXTERIOR RESTORATION — GLOBAL DYNAMIC SETTINGS & SHARED NAV
   Persists Business Phone, Email, Domain & Google Apps Script Webhook URL
   in localStorage and updates every link/text/QR across all pages.
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'wiseIslandSettings_v1';

  const DEFAULT_SETTINGS = {
    businessName: 'Wise Island Exterior Restoration',
    ownerName: 'Darrin Wise',
    phoneDisplay: '(934) 236-1961',
    email: 'darrinwisejr@gmail.com',
    domain: 'wisevillain86.github.io/wise-island-restoration',
    webhookUrl: ''
  };

  function getSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      if (parsed.phoneDisplay === '(631) 555-0199') {
        parsed.phoneDisplay = DEFAULT_SETTINGS.phoneDisplay;
      }
      if (parsed.domain === 'wiseislandrestoration.com') {
        parsed.domain = DEFAULT_SETTINGS.domain;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...DEFAULT_SETTINGS, ...parsed }));
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch (e) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(next) {
    const merged = { ...DEFAULT_SETTINGS, ...next };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    applySettingsToDOM(merged);
    window.dispatchEvent(new CustomEvent('wiseSettingsChanged', { detail: merged }));
    return merged;
  }

  function normalizePhoneDigits(phoneStr) {
    const digits = String(phoneStr || '').replace(/\D/g, '');
    if (digits.length === 10) return '+1' + digits;
    if (digits.length === 11 && digits.startsWith('1')) return '+' + digits;
    return digits ? '+' + digits : '+19342361961';
  }

  function buildSmsHref(phoneDisplay, message) {
    const e164 = normalizePhoneDigits(phoneDisplay);
    const body = encodeURIComponent(
      message || 'Hi Wise Island, here is a photo of graffiti for a quick quote:'
    );
    return `sms:${e164}?&body=${body}`;
  }

  function buildTelHref(phoneDisplay) {
    return `tel:${normalizePhoneDigits(phoneDisplay)}`;
  }

  function buildDomainUrl(domain) {
    const clean = String(domain || DEFAULT_SETTINGS.domain)
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, '');
    return 'https://' + clean;
  }

  function showToast(msg) {
    let toast = document.getElementById('wi-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'wi-toast';
      toast.className = 'toast no-print';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function applySettingsToDOM(settings) {
    const s = settings || getSettings();

    document.querySelectorAll('[data-setting-text="phone"]').forEach((el) => {
      el.textContent = s.phoneDisplay;
    });
    document.querySelectorAll('[data-setting-text="email"]').forEach((el) => {
      el.textContent = s.email;
    });
    document.querySelectorAll('[data-setting-text="domain"]').forEach((el) => {
      el.textContent = s.domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    });

    document.querySelectorAll('[data-setting-href="sms"]').forEach((el) => {
      const customMsg = el.getAttribute('data-sms-body');
      el.setAttribute('href', buildSmsHref(s.phoneDisplay, customMsg));
    });

    document.querySelectorAll('[data-setting-href="tel"]').forEach((el) => {
      el.setAttribute('href', buildTelHref(s.phoneDisplay));
    });

    document.querySelectorAll('[data-setting-href="mailto"]').forEach((el) => {
      const subject = el.getAttribute('data-mail-subject');
      const base = `mailto:${s.email}`;
      el.setAttribute(
        'href',
        subject ? `${base}?subject=${encodeURIComponent(subject)}` : base
      );
    });

    document.querySelectorAll('[data-setting-href="domain"]').forEach((el) => {
      el.setAttribute('href', buildDomainUrl(s.domain));
    });

    document.querySelectorAll('[data-webhook-status]').forEach((el) => {
      if (s.webhookUrl && s.webhookUrl.trim()) {
        el.textContent = 'Google Sheets Webhook Connected';
        el.className = 'badge badge-green';
      } else {
        el.textContent = 'Webhook Not Set (Local + SMS Fallback Active)';
        el.className = 'badge badge-amber';
      }
    });
  }

  function injectSettingsModal() {
    if (document.getElementById('wi-settings-modal')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'wi-settings-modal';
    backdrop.className = 'modal-backdrop no-print';
    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="wi-settings-title">
        <div class="modal-header">
          <div>
            <div class="eyebrow" style="margin-bottom:4px;">Global Configuration</div>
            <h2 id="wi-settings-title" style="margin:0;font-size:1.75rem;">Business Settings</h2>
          </div>
          <button type="button" class="modal-close" id="wi-settings-close" aria-label="Close">&times;</button>
        </div>
        <p style="margin-top:0;color:var(--text-secondary);font-size:0.9rem;">
          Update your live contact details and Google Apps Script Web App URL once. Every SMS button, email link, printable flyer, QR code, waiver, and quote webhook updates automatically across all pages.
        </p>
        <form id="wi-settings-form" class="form-grid" style="margin-top:16px;">
          <div class="form-group">
            <label for="set-phone">Business Phone Number</label>
            <input type="tel" id="set-phone" placeholder="(934) 236-1961" required />
          </div>
          <div class="form-group">
            <label for="set-email">Business Email</label>
            <input type="email" id="set-email" placeholder="darrinwisejr@gmail.com" required />
          </div>
          <div class="form-group full">
            <label for="set-domain">Website Domain</label>
            <input type="text" id="set-domain" placeholder="wisevillain86.github.io/wise-island-restoration" required />
          </div>
          <div class="form-group full">
            <label for="set-webhook">Google Apps Script Web App URL (Optional)</label>
            <input type="url" id="set-webhook" placeholder="https://script.google.com/macros/s/.../exec" />
            <small style="color:var(--text-muted);font-size:0.78rem;">
              Paste the deployed Web App URL from <code>google-apps-script/Code.gs</code> to auto-log quotes into Google Sheets &amp; create Gmail drafts.
            </small>
          </div>
          <div class="form-group full" style="display:flex;flex-direction:row;justify-content:space-between;gap:10px;margin-top:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="wi-settings-reset">Reset Defaults</button>
            <div style="display:flex;gap:10px;">
              <button type="button" class="btn btn-secondary" id="wi-settings-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary">Save &amp; Update All Pages</button>
            </div>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(backdrop);

    const closeModal = () => backdrop.classList.remove('open');
    document.getElementById('wi-settings-close').addEventListener('click', closeModal);
    document.getElementById('wi-settings-cancel').addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    document.getElementById('wi-settings-reset').addEventListener('click', () => {
      saveSettings({ ...DEFAULT_SETTINGS });
      populateForm();
      showToast('Business settings reset to defaults.');
    });

    document.getElementById('wi-settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      saveSettings({
        phoneDisplay: document.getElementById('set-phone').value.trim() || DEFAULT_SETTINGS.phoneDisplay,
        email: document.getElementById('set-email').value.trim() || DEFAULT_SETTINGS.email,
        domain: document.getElementById('set-domain').value.trim() || DEFAULT_SETTINGS.domain,
        webhookUrl: document.getElementById('set-webhook').value.trim()
      });
      closeModal();
      showToast('Business settings saved across all pages.');
    });
  }

  function populateForm() {
    const s = getSettings();
    const phoneEl = document.getElementById('set-phone');
    if (!phoneEl) return;
    phoneEl.value = s.phoneDisplay;
    document.getElementById('set-email').value = s.email;
    document.getElementById('set-domain').value = s.domain;
    document.getElementById('set-webhook').value = s.webhookUrl || '';
  }

  function openSettingsModal() {
    injectSettingsModal();
    populateForm();
    document.getElementById('wi-settings-modal').classList.add('open');
  }

  function bindSettingsButtons() {
    document.querySelectorAll('[data-open-settings]').forEach((btn) => {
      btn.addEventListener('click', openSettingsModal);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectSettingsModal();
    bindSettingsButtons();
    applySettingsToDOM(getSettings());
  });

  window.WiseSettings = {
    get: getSettings,
    save: saveSettings,
    openModal: openSettingsModal,
    normalizePhoneDigits,
    buildSmsHref,
    buildTelHref,
    buildDomainUrl,
    showToast
  };
})();
