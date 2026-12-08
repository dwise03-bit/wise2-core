/* ==========================================================================
   WISE ISLAND EXTERIOR RESTORATION — SUBCONTRACTOR DISPATCH OPERATIONS HUB
   1. 50/50 Margin & Payout Calculator (8-14% Material Allowance Target)
   2. 1-Click SMS Work-Order Generator with Mandatory SOP Rules
   3. Subcontractor Roster & COI Tracker (LocalStorage)
   ========================================================================== */

(function () {
  const ROSTER_KEY = 'wiseIslandSubRoster_v1';

  const DEFAULT_ROSTER = [
    {
      id: 'sub-1',
      name: 'Island Edge Commercial Painting',
      phone: '(631) 555-0144',
      equipment: 'Airless Sprayer',
      coiExpiry: '2027-08-15',
      w9: 'On File',
      agreement: 'Signed'
    },
    {
      id: 'sub-2',
      name: 'Suffolk Pressure & Masonry LLC',
      phone: '(631) 555-0178',
      equipment: 'Both (Airless + Hot-Water)',
      coiExpiry: '2027-01-05',
      w9: 'On File',
      agreement: 'Signed'
    },
    {
      id: 'sub-3',
      name: 'Mid-Island Gate & Coat Crew',
      phone: '(631) 555-0162',
      equipment: 'Hot-Water Rig',
      coiExpiry: '2026-10-01',
      w9: 'Pending',
      agreement: 'Pending'
    }
  ];

  function loadRoster() {
    try {
      const raw = localStorage.getItem(ROSTER_KEY);
      if (!raw) {
        localStorage.setItem(ROSTER_KEY, JSON.stringify(DEFAULT_ROSTER));
        return [...DEFAULT_ROSTER];
      }
      return JSON.parse(raw);
    } catch (e) {
      return [...DEFAULT_ROSTER];
    }
  }

  function saveRoster(list) {
    localStorage.setItem(ROSTER_KEY, JSON.stringify(list));
    renderRoster();
    populateSubDropdown();
  }

  /* ------------------------------------------------------------------------
     1. 50/50 MARGIN & PAYOUT CALCULATOR
     ------------------------------------------------------------------------ */
  function fmtCurrency(n) {
    return '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function updateMarginCalc() {
    const quote = Math.max(0, parseFloat(document.getElementById('m-quote').value) || 0);
    const materials = Math.max(0, parseFloat(document.getElementById('m-materials').value) || 0);

    const subPayout = quote * 0.5;
    const netProfit = quote - subPayout - materials;

    const matPct = quote > 0 ? (materials / quote) * 100 : 0;
    const netPct = quote > 0 ? (netProfit / quote) * 100 : 0;

    document.getElementById('kpi-sub').textContent = fmtCurrency(subPayout);
    document.getElementById('kpi-mat').textContent = fmtCurrency(materials);
    document.getElementById('kpi-net').textContent = fmtCurrency(netProfit);

    const matPctEl = document.getElementById('kpi-mat-pct');
    if (quote === 0) {
      matPctEl.textContent = '0.0%';
      matPctEl.style.color = 'var(--text-muted)';
    } else if (matPct >= 8 && matPct <= 14) {
      matPctEl.textContent = `${matPct.toFixed(1)}% (On Target 8–14%)`;
      matPctEl.style.color = 'var(--accent-green)';
    } else if (matPct < 8) {
      matPctEl.textContent = `${matPct.toFixed(1)}% (Under 8% Target)`;
      matPctEl.style.color = '#60A5FA';
    } else {
      matPctEl.textContent = `${matPct.toFixed(1)}% (Above 14% Target)`;
      matPctEl.style.color = '#FCA5A5';
    }

    const netEl = document.getElementById('kpi-net');
    netEl.style.color = netProfit >= 0 ? 'var(--accent-green)' : 'var(--accent-red)';
    document.getElementById('kpi-net-pct').textContent = `${netPct.toFixed(1)}% net margin`;

    const barSub = quote > 0 ? 50 : 0;
    const barMat = quote > 0 ? Math.min(50, matPct) : 0;
    const barNet = quote > 0 ? Math.max(0, 100 - barSub - barMat) : 0;

    document.getElementById('bar-sub').style.width = `${barSub}%`;
    document.getElementById('bar-mat').style.width = `${barMat}%`;
    document.getElementById('bar-net').style.width = `${barNet}%`;

    return { quote, materials, subPayout, netProfit };
  }

  /* ------------------------------------------------------------------------
     2. 1-CLICK SMS WORK-ORDER GENERATOR
     ------------------------------------------------------------------------ */
  function buildWorkOrderText() {
    const woNum = document.getElementById('wo-num').value.trim() || 'WI-2026-101';
    const property = document.getElementById('wo-property').value.trim() || '[Property Name & Address]';
    const contact = document.getElementById('wo-contact').value.trim() || '[On-Site Contact]';
    const scope = document.getElementById('wo-scope').value.trim() || '[Surface & Color-Match Scope]';
    const windowStr = document.getElementById('wo-window').value.trim() || '[Target Window]';
    const payout = parseFloat(document.getElementById('wo-payout').value) || 0;
    const settings = window.WiseSettings.get();

    return [
      `WISE ISLAND DISPATCH — WORK ORDER #${woNum}`,
      `Property: ${property}`,
      `On-Site Contact: ${contact}`,
      `Scope: ${scope}`,
      `Target Window: ${windowStr}`,
      `Sub Payout: ${fmtCurrency(payout)} (Released upon photo verification)`,
      ``,
      `MANDATORY SOP RULES:`,
      `1) SAME-ANGLE BEFORE/AFTER PHOTO RULE: Text wide + close-up BEFORE and AFTER photos from the exact same camera angle & distance before leaving site.`,
      `2) 20-FT VEHICLE/TRIM OVERSPRAY MASKING RULE: Mask all adjacent glass, signage & trim and maintain 20-ft vehicle clearance before spraying.`,
      ``,
      `Reply CONFIRM to accept. Dispatch: Darrin Wise ${settings.phoneDisplay}`
    ].join('\n');
  }

  function updateWorkOrderUI() {
    const msg = buildWorkOrderText();
    document.getElementById('wo-preview').textContent = msg;

    const subPhone = document.getElementById('wo-sub-phone').value.trim();
    const smsBtn = document.getElementById('btn-launch-sms');
    if (subPhone) {
      smsBtn.href = window.WiseSettings.buildSmsHref(subPhone, msg);
    } else {
      smsBtn.href = `sms:?&body=${encodeURIComponent(msg)}`;
    }
  }

  /* ------------------------------------------------------------------------
     3. SUBCONTRACTOR ROSTER & COI TRACKER
     ------------------------------------------------------------------------ */
  function getCoiBadge(dateStr) {
    if (!dateStr) return '<span class="badge badge-neutral">Not Set</span>';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(dateStr + 'T00:00:00');
    const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `<span class="badge badge-red">EXPIRED (${dateStr})</span>`;
    }
    if (diffDays <= 30) {
      return `<span class="badge badge-amber">Expiring in ${diffDays}d (${dateStr})</span>`;
    }
    return `<span class="badge badge-green">Valid (${dateStr})</span>`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function populateSubDropdown() {
    const select = document.getElementById('wo-sub-select');
    if (!select) return;
    const current = select.value;
    const roster = loadRoster();
    select.innerHTML =
      '<option value="">-- Manual Phone / Select Crew --</option>' +
      roster
        .map(
          (s) =>
            `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${escapeHtml(s.phone)})</option>`
        )
        .join('');
    if (current) select.value = current;
  }

  function renderRoster() {
    const tbody = document.getElementById('roster-tbody');
    const countBadge = document.getElementById('roster-count-badge');
    const roster = loadRoster();
    countBadge.textContent = `${roster.length} Crew${roster.length === 1 ? '' : 's'}`;

    if (!roster.length) {
      tbody.innerHTML =
        '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">No subcontractors on roster yet. Add your first crew above.</td></tr>';
      return;
    }

    tbody.innerHTML = roster
      .map(
        (sub) => `
      <tr>
        <td><strong>${escapeHtml(sub.name)}</strong></td>
        <td><a href="${window.WiseSettings.buildTelHref(sub.phone)}" style="color:var(--accent-amber);font-weight:600;">${escapeHtml(sub.phone)}</a></td>
        <td><span class="badge badge-neutral">${escapeHtml(sub.equipment)}</span></td>
        <td>${getCoiBadge(sub.coiExpiry)}</td>
        <td>
          <span class="badge ${sub.w9 === 'On File' ? 'badge-green' : 'badge-amber'}">W-9: ${escapeHtml(sub.w9)}</span>
          <span class="badge ${sub.agreement === 'Signed' ? 'badge-green' : 'badge-amber'}" style="margin-left:4px;">Agmt: ${escapeHtml(sub.agreement)}</span>
        </td>
        <td style="text-align:right;white-space:nowrap;">
          <button type="button" class="btn btn-primary btn-sm" data-dispatch-id="${escapeHtml(sub.id)}">Dispatch</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete-id="${escapeHtml(sub.id)}" style="margin-left:6px;">Remove</button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('[data-dispatch-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-dispatch-id');
        const sub = loadRoster().find((r) => r.id === id);
        if (!sub) return;
        document.getElementById('wo-sub-select').value = sub.id;
        document.getElementById('wo-sub-phone').value = sub.phone;
        updateWorkOrderUI();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        window.WiseSettings.showToast(`Selected ${sub.name} for SMS dispatch.`);
      });
    });

    tbody.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-id');
        const next = loadRoster().filter((r) => r.id !== id);
        saveRoster(next);
        window.WiseSettings.showToast('Subcontractor removed from roster.');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Margin calculator listeners
    ['m-quote', 'm-materials'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updateMarginCalc);
    });
    updateMarginCalc();

    document.getElementById('btn-push-payout').addEventListener('click', () => {
      const { subPayout } = updateMarginCalc();
      document.getElementById('wo-payout').value = Math.round(subPayout);
      updateWorkOrderUI();
      window.WiseSettings.showToast(`Payout ${fmtCurrency(subPayout)} loaded into Work Order.`);
    });

    document.getElementById('btn-set-11pct').addEventListener('click', () => {
      const quote = Math.max(0, parseFloat(document.getElementById('m-quote').value) || 0);
      document.getElementById('m-materials').value = Math.round(quote * 0.11);
      updateMarginCalc();
    });

    // Work Order listeners
    ['wo-num', 'wo-property', 'wo-contact', 'wo-window', 'wo-scope', 'wo-payout', 'wo-sub-phone'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updateWorkOrderUI);
    });

    document.getElementById('wo-sub-select').addEventListener('change', (e) => {
      const id = e.target.value;
      if (!id) return;
      const sub = loadRoster().find((r) => r.id === id);
      if (sub) {
        document.getElementById('wo-sub-phone').value = sub.phone;
        updateWorkOrderUI();
      }
    });

    document.getElementById('btn-next-wo').addEventListener('click', () => {
      const el = document.getElementById('wo-num');
      const m = el.value.match(/^(.*?)(\d+)$/);
      if (m) {
        el.value = m[1] + String(parseInt(m[2], 10) + 1).padStart(m[2].length, '0');
      } else {
        el.value = 'WI-2026-102';
      }
      updateWorkOrderUI();
    });

    document.getElementById('btn-copy-wo').addEventListener('click', async () => {
      const text = buildWorkOrderText();
      try {
        await navigator.clipboard.writeText(text);
        window.WiseSettings.showToast('SMS Work Order copied to clipboard!');
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        window.WiseSettings.showToast('SMS Work Order copied to clipboard!');
      }
    });

    window.addEventListener('wiseSettingsChanged', updateWorkOrderUI);

    // Roster form
    document.getElementById('roster-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const roster = loadRoster();
      roster.unshift({
        id: 'sub-' + Date.now(),
        name: document.getElementById('sub-name').value.trim(),
        phone: document.getElementById('sub-phone').value.trim(),
        equipment: document.getElementById('sub-equip').value,
        coiExpiry: document.getElementById('sub-coi').value,
        w9: document.getElementById('sub-w9').value,
        agreement: document.getElementById('sub-agreement').value
      });
      saveRoster(roster);
      e.target.reset();
      window.WiseSettings.showToast('Subcontractor added to roster.');
    });

    renderRoster();
    populateSubDropdown();
    updateWorkOrderUI();
  });
})();
