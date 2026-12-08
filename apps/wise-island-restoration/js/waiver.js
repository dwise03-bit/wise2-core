/* ==========================================================================
   WISE ISLAND EXTERIOR RESTORATION — MOBILE AUTHORIZATION WAIVER & SIG PAD
   ========================================================================== */

(function () {
  const HISTORY_KEY = 'wiseIslandWaivers_v1';
  let canvas, ctx;
  let drawing = false;
  let hasSignature = false;
  let lastPt = null;

  function formatTimestamp(date) {
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function resizeCanvas() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const snapshot = hasSignature ? canvas.toDataURL() : null;

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#111827';

    if (snapshot) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
      img.src = snapshot;
    }
  }

  function getPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function setSignedState(signed) {
    hasSignature = signed;
    const placeholder = document.getElementById('sig-placeholder');
    const badge = document.getElementById('sig-status-badge');
    if (placeholder) placeholder.style.display = signed ? 'none' : 'flex';
    if (badge) {
      badge.textContent = signed ? '✔ Signature Captured' : 'Awaiting Signature';
      badge.className = signed ? 'badge badge-green no-print' : 'badge badge-neutral no-print';
    }
  }

  function clearSignature() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    setSignedState(false);
  }

  function initSignaturePad() {
    canvas = document.getElementById('signature-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      lastPt = getPoint(e);
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(lastPt.x + 0.1, lastPt.y + 0.1);
      ctx.stroke();
      if (!hasSignature) setSignedState(true);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      const pt = getPoint(e);
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastPt = pt;
    });

    const endDraw = () => {
      drawing = false;
      lastPt = null;
    };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    document.getElementById('btn-clear-sig').addEventListener('click', clearSignature);
  }

  function collectWaiverData() {
    const surfaces = Array.from(document.querySelectorAll('input[name="surfaces"]:checked')).map(
      (cb) => cb.value
    );
    return {
      id: 'WAIV-' + Date.now().toString().slice(-6),
      timestamp: document.getElementById('w-timestamp').textContent,
      client: document.getElementById('w-client').value.trim(),
      role: document.getElementById('w-role').value,
      address: document.getElementById('w-address').value.trim(),
      surfaces,
      quote: document.getElementById('w-quote').value,
      shield: document.getElementById('w-shield').value,
      notes: document.getElementById('w-notes').value.trim()
    };
  }

  function saveWaiverRecord() {
    const data = collectWaiverData();
    if (!data.client || !data.address) {
      window.WiseSettings.showToast('Enter Client Name and Property Address first.');
      return false;
    }
    try {
      const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      list.unshift(data);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 25)));
      renderHistory();
      window.WiseSettings.showToast(`Authorization ${data.id} saved locally.`);
      return true;
    } catch (e) {
      return false;
    }
  }

  function renderHistory() {
    const container = document.getElementById('waiver-history-list');
    if (!container) return;
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch (e) {
      list = [];
    }
    if (!list.length) {
      container.textContent = 'No waivers saved on this device yet.';
      return;
    }
    container.innerHTML = list
      .map(
        (item) => `
      <div style="padding:10px 12px;border:1px solid var(--border-subtle);border-radius:var(--radius-sm);margin-bottom:8px;background:#121417;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <strong style="color:var(--text-primary);">${escapeHtml(item.client)}</strong>
          <span style="color:var(--text-muted);">(${escapeHtml(item.role)})</span> —
          <span>${escapeHtml(item.address)}</span>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">
            ${escapeHtml(item.surfaces.join(', ') || 'No surfaces checked')} • Shield: ${escapeHtml(item.shield)} • ${escapeHtml(item.timestamp)}
          </div>
        </div>
        <div style="font-family:var(--font-display);font-size:1.3rem;font-weight:800;color:var(--accent-green);">
          $${Number(item.quote || 0).toLocaleString('en-US')}
        </div>
      </div>`
      )
      .join('');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const tsEl = document.getElementById('w-timestamp');
    if (tsEl) tsEl.textContent = formatTimestamp(new Date());

    initSignaturePad();
    renderHistory();

    document.getElementById('btn-save-waiver').addEventListener('click', saveWaiverRecord);
    document.getElementById('btn-clear-history').addEventListener('click', () => {
      localStorage.removeItem(HISTORY_KEY);
      renderHistory();
      window.WiseSettings.showToast('Local waiver history cleared.');
    });

    document.getElementById('waiver-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!hasSignature) {
        window.WiseSettings.showToast('Please capture the customer signature before exporting PDF.');
        return;
      }
      document.getElementById('w-timestamp').textContent = formatTimestamp(new Date());
      saveWaiverRecord();
      window.print();
    });
  });
})();
