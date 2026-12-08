/* ==========================================================================
   WISE ISLAND EXTERIOR RESTORATION — LANDING PAGE LOGIC
   1. Interactive Before & After Split-Screen Slider (4 surfaces + image auto-detect + canvas fallback)
   2. Live Square-Footage Quote Calculator ($150 min + optional shield)
   3. Google Apps Script Webhook Submission + SMS/Email Fallback
   ========================================================================== */

(function () {
  const SURFACES = {
    cinderblock: {
      title: 'Painted Cinderblock Walls',
      desc: 'Retail alleys & strip centers — stain-blocking primer + color-matched elastomeric masonry finish.',
      asset: 'assets/cinderblock-ba.jpg',
      draw: drawCinderblock
    },
    rollgate: {
      title: 'Metal Roll-Down Security Gates',
      desc: 'Storefronts & loading bays — degreased, rust-inhibited, and spray-matched corrugated steel slats.',
      asset: 'assets/rollgate-ba.jpg',
      draw: drawRollGate
    },
    stucco: {
      title: 'Textured Exterior Stucco',
      desc: 'Commercial facades — deep-texture pigment blending with zero sheen halos or mismatched squares.',
      asset: 'assets/stucco-ba.jpg',
      draw: drawStucco
    },
    woodfence: {
      title: 'Wooden Privacy Fencing',
      desc: 'Perimeter & dumpster enclosures — controlled restoration or solid-stain color match.',
      asset: 'assets/woodfence-ba.jpg',
      draw: drawWoodFence
    }
  };

  let activeSurfaceKey = 'cinderblock';
  let sliderPct = 50;
  let isDragging = false;
  const assetCache = {};

  /* ------------------------------------------------------------------------
     PROCEDURAL FALLBACK CANVASES (used until /assets/*-ba.jpg are dropped in)
     ------------------------------------------------------------------------ */
  function setupCanvas(canvas) {
    const w = 960;
    const h = 540;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return canvas.getContext('2d');
  }

  function drawGraffitiOverlay(ctx, w, h, style) {
    ctx.save();
    // Subtle dark spray shadow
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Throw-up bubble outline + fill
    ctx.font = '900 138px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Drip marks
    const dripColor = style === 'wood' ? '#F43F5E' : '#38BDF8';
    ctx.fillStyle = dripColor;
    for (let i = 0; i < 14; i++) {
      const dx = 180 + i * 44 + (i % 3) * 11;
      const dy = 260 + (i % 4) * 22;
      ctx.fillRect(dx, dy, 5, 45 + (i % 5) * 18);
    }

    // Main tag
    ctx.save();
    ctx.translate(w * 0.48, h * 0.5);
    ctx.rotate(-0.08);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#09090B';
    ctx.strokeText('KRYP-631', 0, 0);
    ctx.fillStyle = style === 'stucco' ? '#EC4899' : '#FACC15';
    ctx.fillText('KRYP-631', 0, 0);

    // Secondary scrawl
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-260, 88);
    ctx.bezierCurveTo(-110, 40, 120, 130, 290, 68);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#22D3EE';
    ctx.beginPath();
    ctx.moveTo(-220, -90);
    ctx.bezierCurveTo(-40, -145, 90, -55, 250, -110);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawCinderblock(ctx, w, h, withGraffiti) {
    ctx.fillStyle = '#B8B2A6';
    ctx.fillRect(0, 0, w, h);

    const bw = 96;
    const bh = 48;
    for (let row = 0; row <= Math.ceil(h / bh); row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col <= Math.ceil(w / bw) + 1; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        const shade = 172 + ((row * 7 + col * 13) % 14);
        ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
    // Mortar lines
    ctx.strokeStyle = 'rgba(70, 66, 58, 0.45)';
    ctx.lineWidth = 3;
    for (let y = 0; y <= h; y += bh) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    if (withGraffiti) drawGraffitiOverlay(ctx, w, h, 'masonry');
  }

  function drawRollGate(ctx, w, h, withGraffiti) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5A6370');
    grad.addColorStop(1, '#3D444E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Corrugated horizontal slats
    const slatH = 22;
    for (let y = 0; y < h; y += slatH) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y, w, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(0, y + slatH - 4, w, 4);
    }
    // Side tracks
    ctx.fillStyle = '#252A31';
    ctx.fillRect(0, 0, 34, h);
    ctx.fillRect(w - 34, 0, 34, h);
    // Bottom lock bar
    ctx.fillStyle = '#1F242B';
    ctx.fillRect(0, h - 36, w, 36);

    if (withGraffiti) drawGraffitiOverlay(ctx, w, h, 'metal');
  }

  function drawStucco(ctx, w, h, withGraffiti) {
    ctx.fillStyle = '#D4C6B0';
    ctx.fillRect(0, 0, w, h);

    // Textured stucco grain (deterministic pseudo-random)
    let seed = 42;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }
    for (let i = 0; i < 4800; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 1 + rand() * 2.4;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.22)' : 'rgba(110,95,78,0.18)';
      ctx.fillRect(x, y, r, r);
    }
    // Control joint line
    ctx.strokeStyle = 'rgba(95, 82, 66, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.33, 0);
    ctx.lineTo(w * 0.33, h);
    ctx.moveTo(w * 0.67, 0);
    ctx.lineTo(w * 0.67, h);
    ctx.stroke();

    if (withGraffiti) drawGraffitiOverlay(ctx, w, h, 'stucco');
  }

  function drawWoodFence(ctx, w, h, withGraffiti) {
    ctx.fillStyle = '#7C5A3B';
    ctx.fillRect(0, 0, w, h);

    const plankW = 64;
    for (let x = 0; x < w; x += plankW) {
      const tone = ((x / plankW) * 19) % 18;
      ctx.fillStyle = `rgb(${124 + tone}, ${88 + Math.floor(tone * 0.7)}, ${56 + Math.floor(tone * 0.5)})`;
      ctx.fillRect(x + 2, 0, plankW - 4, h);
      // Wood grain streaks
      ctx.strokeStyle = 'rgba(55, 34, 18, 0.22)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.moveTo(x + 12 + g * 18, 0);
        ctx.lineTo(x + 16 + g * 18, h);
        ctx.stroke();
      }
    }
    // Horizontal cross-rail shadow
    ctx.fillStyle = 'rgba(40, 24, 12, 0.28)';
    ctx.fillRect(0, h * 0.22, w, 14);
    ctx.fillRect(0, h * 0.76, w, 14);

    if (withGraffiti) drawGraffitiOverlay(ctx, w, h, 'wood');
  }

  /* ------------------------------------------------------------------------
     SLIDER RENDERING & ASSET DETECTION
     ------------------------------------------------------------------------ */
  function checkImageAsset(url, callback) {
    if (assetCache[url] !== undefined) {
      callback(assetCache[url]);
      return;
    }
    const img = new Image();
    img.onload = () => {
      assetCache[url] = true;
      callback(true);
    };
    img.onerror = () => {
      assetCache[url] = false;
      callback(false);
    };
    img.src = url;
  }

  function renderSurface(key) {
    activeSurfaceKey = key;
    const cfg = SURFACES[key];
    if (!cfg) return;

    document.getElementById('ba-caption-title').textContent = cfg.title;
    document.getElementById('ba-caption-desc').textContent = cfg.desc;

    const beforeCanvas = document.getElementById('ba-before-canvas');
    const afterCanvas = document.getElementById('ba-after-canvas');
    const beforePhoto = document.getElementById('ba-before-photo');
    const afterPhoto = document.getElementById('ba-after-photo');
    const sourceBadge = document.getElementById('ba-source-badge');

    // Always draw crisp fallback canvas immediately
    const bCtx = setupCanvas(beforeCanvas);
    const aCtx = setupCanvas(afterCanvas);
    cfg.draw(bCtx, beforeCanvas.width, beforeCanvas.height, true);
    cfg.draw(aCtx, afterCanvas.width, afterCanvas.height, false);

    checkImageAsset(cfg.asset, (exists) => {
      if (activeSurfaceKey !== key) return;
      if (exists) {
        beforeCanvas.style.display = 'none';
        afterCanvas.style.display = 'none';
        beforePhoto.style.display = 'block';
        afterPhoto.style.display = 'block';
        beforePhoto.style.backgroundImage = `url("${cfg.asset}")`;
        afterPhoto.style.backgroundImage = `url("${cfg.asset}")`;
        sourceBadge.textContent = `Live Asset: /${cfg.asset}`;
        sourceBadge.className = 'badge badge-green';
      } else {
        beforePhoto.style.display = 'none';
        afterPhoto.style.display = 'none';
        beforeCanvas.style.display = 'block';
        afterCanvas.style.display = 'block';
        sourceBadge.textContent = `Canvas Preview (Drop /${cfg.asset} to override)`;
        sourceBadge.className = 'badge badge-neutral';
      }
    });
  }

  function setSliderPosition(pct) {
    sliderPct = Math.max(2, Math.min(98, pct));
    const beforeWrap = document.getElementById('ba-before-wrap');
    const divider = document.getElementById('ba-divider');
    const stage = document.getElementById('ba-stage');
    if (!beforeWrap || !divider) return;
    beforeWrap.style.clipPath = `inset(0 ${100 - sliderPct}% 0 0)`;
    divider.style.left = `${sliderPct}%`;
    stage.setAttribute('aria-valuenow', String(Math.round(sliderPct)));
  }

  function initSlider() {
    const stage = document.getElementById('ba-stage');
    if (!stage) return;

    const updateFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setSliderPosition(pct);
    };

    stage.addEventListener('pointerdown', (e) => {
      isDragging = true;
      stage.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      updateFromClientX(e.clientX);
    });

    stage.addEventListener('pointerup', () => {
      isDragging = false;
    });

    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSliderPosition(sliderPct - 5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSliderPosition(sliderPct + 5);
      }
    });

    document.querySelectorAll('.surface-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.surface-tab').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        renderSurface(btn.getAttribute('data-surface'));
      });
    });

    renderSurface('cinderblock');
    setSliderPosition(50);
  }

  /* ------------------------------------------------------------------------
     LIVE SQUARE-FOOTAGE QUOTE CALCULATOR
     ------------------------------------------------------------------------ */
  const MIN_SERVICE_CALL = 150;
  const SHIELD_RATE = 2.25;
  const SHIELD_MIN = 95;

  function computeEstimate() {
    const surfaceEl = document.getElementById('calc-surface');
    const widthEl = document.getElementById('calc-width');
    const heightEl = document.getElementById('calc-height');
    const shieldEl = document.getElementById('calc-shield');

    const opt = surfaceEl.options[surfaceEl.selectedIndex];
    const rateLow = parseFloat(opt.getAttribute('data-low')) || 2.5;
    const rateHigh = parseFloat(opt.getAttribute('data-high')) || 4.0;
    const surfaceLabel = opt.textContent.split('(')[0].trim();

    const width = Math.max(1, parseFloat(widthEl.value) || 0);
    const height = Math.max(1, parseFloat(heightEl.value) || 0);
    const sqft = Math.round(width * height * 10) / 10;

    const rawLow = sqft * rateLow;
    const rawHigh = sqft * rateHigh;
    const baseLow = Math.max(MIN_SERVICE_CALL, rawLow);
    const baseHigh = Math.max(MIN_SERVICE_CALL, rawHigh);

    const includeShield = shieldEl.checked;
    const shieldCost = includeShield ? Math.max(SHIELD_MIN, sqft * SHIELD_RATE) : 0;

    const totalLow = baseLow + shieldCost;
    const totalHigh = baseHigh + shieldCost;

    return {
      surfaceKey: surfaceEl.value,
      surfaceLabel,
      rateLow,
      rateHigh,
      width,
      height,
      sqft,
      baseLow,
      baseHigh,
      minApplied: rawLow < MIN_SERVICE_CALL,
      includeShield,
      shieldCost,
      totalLow,
      totalHigh
    };
  }

  function fmtMoney(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function fmtMoneyExact(n) {
    return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function updateCalculatorUI() {
    const est = computeEstimate();

    document.getElementById('calc-sqft-badge').textContent = `${est.sqft} sq ft`;
    document.getElementById('calc-total-range').textContent =
      Math.round(est.totalLow) === Math.round(est.totalHigh)
        ? fmtMoney(est.totalLow)
        : `${fmtMoney(est.totalLow)} – ${fmtMoney(est.totalHigh)}`;

    document.getElementById('calc-base-range').textContent =
      Math.round(est.baseLow) === Math.round(est.baseHigh)
        ? fmtMoneyExact(est.baseLow)
        : `${fmtMoneyExact(est.baseLow)} – ${fmtMoneyExact(est.baseHigh)}`;

    document.getElementById('calc-rate-label').textContent =
      `$${est.rateLow.toFixed(2)} – $${est.rateHigh.toFixed(2)} / sq ft`;

    const minNote = document.getElementById('calc-min-note');
    minNote.textContent = est.minApplied
      ? '$150.00 minimum commercial service call applied to base removal. Final flat price confirmed via photo.'
      : 'Includes $150.00 minimum service call protection. Final flat price confirmed from photo.';

    const shieldLine = document.getElementById('calc-shield-line');
    const shieldRow = document.getElementById('shield-toggle-row');
    if (est.includeShield) {
      shieldLine.style.display = 'flex';
      document.getElementById('calc-shield-cost').textContent = `+${fmtMoneyExact(est.shieldCost)}`;
      shieldRow.classList.add('active');
    } else {
      shieldLine.style.display = 'none';
      shieldRow.classList.remove('active');
    }

    return est;
  }

  function initCalculatorAndForm() {
    ['calc-surface', 'calc-width', 'calc-height', 'calc-shield'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', updateCalculatorUI);
      if (el) el.addEventListener('change', updateCalculatorUI);
    });
    updateCalculatorUI();

    const form = document.getElementById('quote-lead-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const est = updateCalculatorUI();
      const settings = window.WiseSettings.get();
      const submitBtn = document.getElementById('lead-submit-btn');

      const payload = {
        timestamp: new Date().toISOString(),
        name: document.getElementById('lead-name').value.trim(),
        phone: document.getElementById('lead-phone').value.trim(),
        address: document.getElementById('lead-address').value.trim(),
        email: document.getElementById('lead-email').value.trim(),
        notes: document.getElementById('lead-notes').value.trim(),
        surfaceType: est.surfaceLabel,
        widthFt: est.width,
        heightFt: est.height,
        totalSqFt: est.sqft,
        includeShield: est.includeShield,
        baseLow: Number(est.baseLow.toFixed(2)),
        baseHigh: Number(est.baseHigh.toFixed(2)),
        shieldCost: Number(est.shieldCost.toFixed(2)),
        estimateRange: `${fmtMoney(est.totalLow)} - ${fmtMoney(est.totalHigh)}`
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting Estimate...';

      let sentToWebhook = false;
      if (settings.webhookUrl && settings.webhookUrl.trim()) {
        try {
          await fetch(settings.webhookUrl.trim(), {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
          });
          sentToWebhook = true;
        } catch (err) {
          console.warn('Webhook submission fallback:', err);
        }
      }

      // Always store locally as a backup record
      try {
        const existing = JSON.parse(localStorage.getItem('wiseIslandLeads_v1') || '[]');
        existing.unshift(payload);
        localStorage.setItem('wiseIslandLeads_v1', JSON.stringify(existing.slice(0, 50)));
      } catch (err) {
        // Ignore storage quota errors
      }

      const smsText =
        `Hi Wise Island, I just submitted an online quote request:\n` +
        `Name: ${payload.name}\n` +
        `Property: ${payload.address}\n` +
        `Surface: ${payload.surfaceType} (${payload.widthFt}x${payload.heightFt}ft = ${payload.totalSqFt} sq ft)\n` +
        `Anti-Graffiti Shield: ${payload.includeShield ? 'YES' : 'No'}\n` +
        `Online Estimate: ${payload.estimateRange}\n` +
        (payload.notes ? `Notes: ${payload.notes}` : '');

      const smsFallback = document.getElementById('lead-sms-fallback');
      smsFallback.href = window.WiseSettings.buildSmsHref(settings.phoneDisplay, smsText);

      const mailSubject = `24-Hr Graffiti Quote Request — ${payload.address}`;
      const mailFallback = document.getElementById('lead-email-fallback');
      mailFallback.href = `mailto:${settings.email}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(smsText)}`;

      const confirmBox = document.getElementById('lead-confirmation');
      const confirmTitle = document.getElementById('lead-confirm-title');
      const confirmMsg = document.getElementById('lead-confirm-msg');

      if (sentToWebhook) {
        confirmTitle.textContent = '✔ Quote Sent to Wise Island Dispatch!';
        confirmMsg.textContent = `Your ${payload.estimateRange} estimate for ${payload.address} has been logged to our dispatch sheet. Text us a photo now for immediate 10-minute confirmation.`;
      } else {
        confirmTitle.textContent = '✔ Estimate Ready — Send via SMS or Email';
        confirmMsg.textContent = `Your ${payload.estimateRange} estimate for ${payload.address} is saved locally (Google Apps Script webhook not yet connected in Business Settings). Tap below to text or email this pre-filled quote directly to Darrin Wise.`;
      }

      confirmBox.style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Request 24-Hour Quote & Dispatch';
      window.WiseSettings.showToast(
        sentToWebhook ? 'Quote submitted to Google Sheets!' : 'Estimate ready — use SMS or Email button below.'
      );
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSlider();
    initCalculatorAndForm();
  });
})();
