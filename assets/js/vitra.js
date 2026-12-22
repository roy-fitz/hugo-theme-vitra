/* Vitra interactions: greeting, runtime, views, palette, water ripple, TOC.
   Kept external for strict CSP; only anti-flash snippets stay inline. */
(function () {
  var script = document.currentScript;
  var cfg = (script && script.dataset) || {};

  /* Greeting + blessing */
  var g = document.getElementById('time-greeting');
  if (g) {
    var h = new Date().getHours();
    var p = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : 'evening';
    var icon = g.querySelector('.time-greeting-icon');
    if (icon) icon.dataset.period = p;
    var t = g.querySelector('.time-greeting-text');
    if (t && g.dataset[p]) t.textContent = g.dataset[p];
    var b = document.getElementById('greeting-blessing');
    var blessing = g.dataset['blessing' + p.charAt(0).toUpperCase() + p.slice(1)];
    if (b && blessing) b.textContent = blessing;
  }

  /* TOC default open state follows the 1132px breakpoint */
  var toc = document.querySelector('.toc-details');
  if (toc) {
    var mq = matchMedia('(max-width:1132px)');
    toc.open = !mq.matches;
    var onMq = function (e) { toc.open = !e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  /* Left/home status-line runtime (ticks every second) */
  var lr = document.getElementById('runtime');
  if (lr && lr.dataset.start) {
    var ls = Date.parse(lr.dataset.start);
    if (Number.isFinite(ls)) {
      var tick = function () {
        if (document.hidden || !lr.getClientRects().length) return;
        var diff = Math.max(0, Date.now() - ls);
        var d = Math.floor(diff / 864e5), hh = Math.floor(diff / 36e5) % 24,
            m = Math.floor(diff / 6e4) % 60, sec = Math.floor(diff / 1e3) % 60;
        lr.textContent = ' ' + d + 'd ' + String(hh).padStart(2, '0') + 'h ' +
          String(m).padStart(2, '0') + 'm ' + String(sec).padStart(2, '0') + 's';
      };
      tick();
      setInterval(tick, 1000);
    }
  }

  /* Right-sidebar runtime pre-fill (theme.js takes over ticking) */
  var rr = document.getElementById('site-runtime');
  if (rr) {
    var rs0 = Date.parse(rr.dataset.start);
    if (Number.isFinite(rs0) && Date.now() >= rs0) {
      var diff0 = Date.now() - rs0;
      var vals = [Math.floor(diff0 / 864e5), Math.floor(diff0 / 36e5) % 24,
                  Math.floor(diff0 / 6e4) % 60, Math.floor(diff0 / 1e3) % 60];
      rr.querySelectorAll('.site-runtime-value').forEach(function (e, i) {
        e.textContent = i ? String(vals[i]).padStart(2, '0') : vals[i];
      });
      var widget = rr.closest('.runtime-widget');
      var st = document.querySelector('[data-runtime-status]');
      if (st && widget && widget.dataset.runningLabel) st.textContent = widget.dataset.runningLabel;
    }
  }

  /* Views counter */
  if (cfg.viewsApi) {
    var fmtViews = function (n) {
      function u(v, s) { return v.toFixed(1).replace(/\.0$/, '') + s; }
      if (n < 1000) return '' + n;
      if (n < 1000000) return u(n / 1000, 'k');
      if (n < 1000000000) return u(n / 1000000, 'M');
      return u(n / 1000000000, 'B');
    };
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 5000) : null;
    fetch(cfg.viewsApi, { credentials: 'omit', signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
      if (!r.ok) throw new Error('views ' + r.status);
      return r.json();
    }).then(function (v) {
      if (!v || !Number.isSafeInteger(v.views) || v.views < 0) return;
      var a = document.getElementById('views');
      if (a) a.textContent = (cfg.viewsLabel || 'Views') + ' ' + fmtViews(v.views);
      var bs = document.getElementById('views-side');
      if (bs) bs.textContent = fmtViews(v.views);
    }).catch(function () {}).then(function () { if (timer) clearTimeout(timer); });
  }

  /* Palette button */
  var pb = document.querySelector('.palette-btn');
  var social = document.querySelector('.sidebar-social') || document.querySelector('.social-icons');
  if (pb && social) {
    var sets = [['aurora', 'Aurora', 'conic-gradient(from 40deg,#64beff,#d2aaff,#64beff)'],
                ['ocean', 'Ocean', 'conic-gradient(from 40deg,#40c8be,#50a0ff,#40c8be)'],
                ['sakura', 'Sakura', 'conic-gradient(from 40deg,#ff96be,#ffbed7,#ff96be)'],
                ['indigo', 'Indigo', 'conic-gradient(from 40deg,#7882ff,#aa8cff,#7882ff)'],
                ['sand', 'Sand', 'conic-gradient(from 40deg,#f0c88c,#e1bea0,#f0c88c)']];
    var cur = document.documentElement.dataset.palette || 'aurora';
    var showPalette = function () {
      var m = sets.find(function (x) { return x[0] === cur; }) || sets[0];
      var cols = m[2].match(/#[0-9a-f]{6}/gi);
      if (cols) {
        var s1 = pb.querySelector('#shirt-s1'); if (s1) s1.setAttribute('stop-color', cols[0]);
        var s2 = pb.querySelector('#shirt-s2'); if (s2) s2.setAttribute('stop-color', cols[1]);
      }
      pb.title = (pb.dataset.gradientLabel || 'Gradient') + ': ' + m[1];
      pb.setAttribute('aria-label', (pb.dataset.gradientPaletteLabel || 'Gradient palette') + ': ' + m[1]);
    };
    showPalette();
    pb.addEventListener('click', function () {
      var i = sets.findIndex(function (x) { return x[0] === cur; });
      cur = sets[(i + 1) % sets.length][0];
      document.documentElement.dataset.palette = cur;
      try { localStorage.setItem('palette', cur); } catch (e) {}
      showPalette();
      pb.blur();
    });
  }

  window.__vitraWater = window.__vitraWater || {};
  /* Water toggle button */
  var wb = document.querySelector('.water-btn');
  if (document.querySelector('.controls-row') && wb) {
    var off = matchMedia('(max-width:1132px)').matches;
    try { var w = localStorage.getItem('water'); if (w) off = w === 'off'; } catch (e) {}
    (window.__vitraWater = window.__vitraWater || {}).off = off;
    var showWater = function () {
      document.documentElement.classList.toggle('water-off', off);
      wb.classList.toggle('off', off);
      wb.title = (wb.dataset.waterRippleLabel || 'Water ripple') + ': ' +
        (off ? (wb.dataset.waterOffLabel || 'off') : (wb.dataset.waterOnLabel || 'on'));
      wb.setAttribute('aria-label', wb.title);
      wb.setAttribute('aria-pressed', String(!off));
    };
    showWater();
    wb.addEventListener('click', function () {
      off = !off;
      (window.__vitraWater = window.__vitraWater || {}).off = off;
      if (off && window.__vitraWater.clear) window.__vitraWater.clear();
      try { localStorage.setItem('water', off ? 'off' : 'on'); } catch (e) {}
      showWater();
      wb.blur();
    });
  }

  /* Water ripple simulation */
  var c = document.getElementById('meteor');
  if (c && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    var x = c.getContext && c.getContext('2d');
    if (!x) { /* canvas unsupported */ } else {
    var CELL = 4, gw, gh, curA, prevA, img, active = false, raf = 0, lx = null, ly = null;
    function pickCell() {
      var px = innerWidth * innerHeight;
      return px <= 1200000 ? 4 : px <= 2600000 ? 5 : px <= 4200000 ? 6 : px <= 6500000 ? 7 : 8;
    }
    function rs() {
      CELL = pickCell();
      gw = Math.ceil(innerWidth / CELL); gh = Math.ceil(innerHeight / CELL);
      c.width = gw; c.height = gh;
      c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
      curA = new Float32Array(gw * gh); prevA = new Float32Array(gw * gh);
      img = x.createImageData(gw, gh);
    }
    var rT = 0;
    addEventListener('resize', function () {
      if (!curA || window.__vitraWater.off) return;
      clearTimeout(rT); rT = setTimeout(rs, 120);
    });
    (window.__vitraWater = window.__vitraWater || {}).clear = function () {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (curA) { curA.fill(0); prevA.fill(0); x.clearRect(0, 0, gw, gh); }
    };
    function stamp(px, py, str) {
      if (window.__vitraWater.off) return;
      if (!curA) rs();
      var cx = px / CELL, cy = py / CELL, R = 20 / CELL, B = Math.ceil(R) + 1;
      for (var j = -B; j <= B; j++) for (var i = -B; i <= B; i++) {
        var gx = Math.round(cx + i), gy = Math.round(cy + j);
        if (gx < 1 || gy < 1 || gx >= gw - 1 || gy >= gh - 1) continue;
        var d = Math.hypot(i, j); if (d > R) continue;
        var idx = gy * gw + gx;
        curA[idx] = Math.max(-.95, Math.min(.95, curA[idx] - str * Math.cos(d / R * Math.PI / 2)));
      }
      if (!active) { active = true; lastT = 0; acc = 0; raf = requestAnimationFrame(loop); }
    }
    addEventListener('pointermove', function (e) {
      if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
      var mx = e.clientX - lx, my = e.clientY - ly, sp = Math.hypot(mx, my);
      if (sp > 1) {
        var steps = Math.max(1, Math.min(14, Math.ceil(sp / 10)));
        var str = Math.min(.18, (.06 + sp / 480) / Math.sqrt(steps));
        for (var i = 1; i <= steps; i++) stamp(lx + mx * i / steps, ly + my * i / steps, str);
      }
      lx = e.clientX; ly = e.clientY;
    }, { passive: true });
    var resetPtr = function () { lx = null; ly = null; };
    addEventListener('pointerleave', resetPtr);
    addEventListener('blur', resetPtr);
    addEventListener('pointerdown', function (e) { stamp(e.clientX, e.clientY, .8); }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && active && !raf && !window.__vitraWater.off) {
        lastT = 0; acc = 0; raf = requestAnimationFrame(loop);
      }
    });
    var lastT = 0, acc = 0;
    function loop(now) {
      raf = 0;
      if (document.hidden) return; /* paused; visibilitychange resumes */
      if (!lastT) lastT = now;
      acc += Math.min(50, now - lastT); lastT = now;
      if (acc < 16.67) { raf = requestAnimationFrame(loop); return; }
      acc = acc % 16.67;
      if (!active || window.__vitraWater.off) { active = false; return; }
      var max = 0;
      for (var gy = 1; gy < gh - 1; gy++) for (var gx = 1; gx < gw - 1; gx++) {
        var idx = gy * gw + gx;
        var v = ((curA[idx - 1] + curA[idx + 1] + curA[idx - gw] + curA[idx + gw]) / 2 - prevA[idx]) * .986;
        prevA[idx] = v;
        var a = Math.abs(v); if (a > max) max = a;
      }
      var tmp = curA; curA = prevA; prevA = tmp;
      var dark = document.documentElement.dataset.theme === 'dark', d = img.data;
      for (var gy2 = 1; gy2 < gh - 1; gy2++) for (var gx2 = 1; gx2 < gw - 1; gx2++) {
        var i2 = gy2 * gw + gx2, o = i2 * 4;
        var sx = (curA[i2 + 1] - curA[i2 - 1]) * .5, sy = (curA[i2 + gw] - curA[i2 - gw]) * .5;
        var slope = Math.hypot(sx, sy);
        var fade = Math.min(1, Math.max(0, (slope - .001) / .008));
        if (fade <= 0) { d[o + 3] = 0; continue; }
        var inv = 1 / Math.hypot(sx * 2.2, sy * 2.2, 1);
        var nx = -sx * 2.2 * inv, ny = -sy * 2.2 * inv, nz = inv;
        var diff = nx * -.45 + ny * -.55 + nz * .72;
        var dp = diff > 0 ? diff : 0;
        var d2 = dp * dp, d4 = d2 * d2, d8 = d4 * d4, d16 = d8 * d8, d32 = d16 * d16;
        var spec = d32 * d8 * d2; /* dp^42 by repeated squaring */
        var shade = (diff - .72) * 2.4;
        if (shade >= 0) {
          var a2 = Math.min(200, shade * 72 + spec * 210);
          d[o] = dark ? 215 : 255; d[o + 1] = dark ? 240 : 255; d[o + 2] = 255; d[o + 3] = a2 * fade;
        } else {
          var a3 = Math.min(dark ? 64 : 48, -shade * 52);
          d[o] = dark ? 0 : 20; d[o + 1] = dark ? 10 : 60; d[o + 2] = dark ? 30 : 120; d[o + 3] = a3 * fade;
        }
      }
      x.putImageData(img, 0, 0);
      if (max < .003) { active = false; x.clearRect(0, 0, gw, gh); curA.fill(0); prevA.fill(0); return; }
      raf = requestAnimationFrame(loop);
    }
  }
    }
})();
