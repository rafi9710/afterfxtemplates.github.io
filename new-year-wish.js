/* ===== NEW YEAR WISH (added 2026-12-24) =====
   A greeting shown ONLY on 1 January (India time) and ONLY once per visitor (per browser).
   Works every year by itself: the year in the text and in the "seen" key is automatic.
   Also: on 31 December (India time) the home page hero shows a live countdown. At 12:00 it goes
   away and the wish opens by itself for anyone still on the site.
   Preview on any day: ?nywish=1 = the wish, ?nycount=1 = the countdown (neither counts as "seen"). */
(function () {
  var preview = /[?&]nywish=1(&|$)/.test(location.search);
  function ist() { return new Date(Date.now() + 5.5 * 3600e3); }          // read with getUTC*
  function isDay() { var d = ist(); return d.getUTCMonth() === 0 && d.getUTCDate() === 1; }
  function isEve() { var d = ist(); return d.getUTCMonth() === 11 && d.getUTCDate() === 31; }
  var countPreview = /[?&]nycount=1(&|$)/.test(location.search);
  if (!preview && !countPreview && !isDay() && !isEve()) return;

  var year = ist().getUTCFullYear();
  if (ist().getUTCMonth() === 11) year++;                                  // in December = the coming year
  var KEY = 'afx_ny_wish_' + year;
  function seen() { try { return !!localStorage.getItem(KEY); } catch (e) { return true; } } // no storage = can't promise "once", so stay quiet

  var pop = null;

  /* Is something important already open (cart, quote form, detail page, payment, another popup)? */
  function busy() {
    return ['#overlay', '#qfOv', '#tplModal', '#emOv', '#okOv', '.hb-ov', '.wo', '#afxOfferPop', 'body.fs-open .fsheet', '.razorpay-container'].some(function (s) {
      return [].some.call(document.querySelectorAll(s), function (el) {
        var c = getComputedStyle(el);
        return !el.hidden && c.display !== 'none' && c.visibility !== 'hidden';
      });
    });
  }

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '#nyPop{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(4,4,10,.84);opacity:0;transition:opacity .35s}' +
      '#nyPop.on{opacity:1}' +
      '#nyPop canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
      '#nyPop .ny-c{position:relative;box-sizing:border-box;width:min(420px,100%);max-height:calc(100vh - 36px);overflow:auto;padding:44px 30px 32px;text-align:center;border-radius:16px;border:1px solid rgba(201,168,76,.55);background:radial-gradient(120% 70% at 50% 0,#241d10 0,#100f18 62%);box-shadow:0 30px 80px rgba(0,0,0,.6);transform:translateY(18px) scale(.97);transition:transform .45s cubic-bezier(.2,.8,.2,1)}' +
      '#nyPop .ny-c:focus{outline:none}#nyPop.on .ny-c{transform:none}' +
      '#nyPop .ny-h{margin:0;font:600 22px/1.3 Cinzel,Georgia,serif;letter-spacing:.06em;color:#f3ead2}' +
      '#nyPop .ny-y{margin:4px 0 16px;font:700 76px/1 Cinzel,Georgia,serif;letter-spacing:.02em;color:#C9A84C;background:linear-gradient(180deg,#f7e7b4,#C9A84C 55%,#9a7a2c);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}' +
      '#nyPop p{margin:0 auto;max-width:310px;font:400 15.5px/1.65 "DM Sans",system-ui,sans-serif;color:#d9d3c3}' +
      '#nyPop .ny-s{margin-top:14px;font-size:13.5px;color:#C9A84C}' +
      '#nyPop .ny-b{margin-top:24px;padding:13px 30px;border:0;border-radius:8px;background:#C9A84C;color:#14100a;font:700 15px/1 "DM Sans",system-ui,sans-serif;cursor:pointer}' +
      '#nyPop .ny-b:hover{background:#dcbc62}' +
      '#nyPop .ny-x{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:none;color:#b9b2a0;font-size:24px;line-height:1;cursor:pointer}' +
      '#nyPop button:focus-visible{outline:2px solid #f3ead2;outline-offset:2px}' +
      '@media(max-width:380px){#nyPop .ny-c{padding:40px 20px 26px}#nyPop .ny-y{font-size:62px}}' +
      '@media(prefers-reduced-motion:reduce){#nyPop,#nyPop .ny-c{transition:none}}';
    document.head.appendChild(s);
  }

  /* a few gold firework bursts behind the card, then it stops by itself */
  function fireworks(cv) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var W = cv.clientWidth, H = cv.clientHeight, r = Math.min(window.devicePixelRatio || 1, 2), x = cv.getContext('2d');
    if (!W || !H) return;
    cv.width = W * r; cv.height = H * r; x.scale(r, r);
    var col = ['#C9A84C', '#F2E6C2', '#E5CE8A', '#ffffff'], P = [], t0 = performance.now(), n = 0, last = t0;
    var at = [[.2, .2], [.8, .16], [.5, .1], [.12, .6], [.88, .55], [.3, .12], [.72, .3]];
    function frame(t) {
      if (!pop) return;
      var k = Math.min((t - last) / 16.7, 3); last = t;
      while (n < at.length && t - t0 > 350 + n * 520) {
        for (var i = 0; i < 46; i++) {
          var a = Math.random() * 6.283, v = 1 + Math.random() * 3.2;
          P.push({ x: at[n][0] * W, y: at[n][1] * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: col[i % 4] });
        }
        n++;
      }
      x.clearRect(0, 0, W, H);
      P = P.filter(function (p) { return p.l > 0; });
      P.forEach(function (p) {
        p.x += p.vx * k; p.y += p.vy * k; p.vx *= Math.pow(.975, k); p.vy = p.vy * Math.pow(.975, k) + .035 * k; p.l -= .013 * k;
        x.globalAlpha = Math.max(p.l, 0); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 1.9, 0, 6.283); x.fill();
      });
      if (n < at.length || P.length) requestAnimationFrame(frame); else x.clearRect(0, 0, W, H);
    }
    requestAnimationFrame(frame);
  }

  function open() {
    if (!preview) { try { localStorage.setItem(KEY, '1'); } catch (e) { return; } }
    css();
    var back = document.activeElement, oldFlow = document.body.style.overflow;
    pop = document.createElement('div'); pop.id = 'nyPop';
    pop.innerHTML = '<canvas aria-hidden="true"></canvas>' +
      '<div class="ny-c" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="nyH">' +
      '<button class="ny-x" type="button" aria-label="Close">×</button>' +
      '<div id="nyH"><div class="ny-h">Happy New Year</div><div class="ny-y">' + year + '</div></div>' +
      '<p>Wishing you and your family a year full of joy, love and beautiful celebrations.</p>' +
      '<p class="ny-s">With love, Team AfterFX Templates</p>' +
      '<button class="ny-b" type="button">Same to you! 🎉</button></div>';
    document.body.appendChild(pop);
    document.body.style.overflow = 'hidden';
    var el = pop, btn = el.querySelector('.ny-b');
    function close() {
      if (!pop) return;
      pop = null; el.classList.remove('on'); el.style.pointerEvents = 'none';
      document.body.style.overflow = oldFlow;
      document.removeEventListener('keydown', key);
      setTimeout(function () { el.remove(); }, 350);
      if (back && back.focus) back.focus({ preventScroll: true });
    }
    function key(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === btn ? el.querySelector('.ny-x') : btn).focus(); }
    }
    document.addEventListener('keydown', key);
    btn.onclick = function () { try { if (!preview) gtag('event', 'ny_wish_reply'); } catch (e) {} close(); };
    el.querySelector('.ny-x').onclick = close;
    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    void el.offsetWidth; el.classList.add('on'); el.querySelector('.ny-c').focus({ preventScroll: true });
    fireworks(el.querySelector('canvas'));
    try { if (!preview) gtag('event', 'ny_wish_shown'); } catch (e) {}
  }

  /* The site's other popups wait while the wish is on screen */
  ['wofferOpen', 'pushShowBar'].forEach(function (name) {
    var f = window[name];
    if (typeof f !== 'function') return;
    window[name] = function g() {
      var a = arguments;
      if (pop) { setTimeout(function () { g.apply(null, a); }, 4000); return; }
      return f.apply(this, a);
    };
  });

  /* 1.5s after load; if the visitor is busy (cart, payment...), wait until they are done */
  function wait(ms) {
    setTimeout(function () {
      if (pop) return;
      if (!preview && (seen() || !isDay())) return;
      if (busy()) wait(1500); else open();
    }, ms);
  }

  /* 31 December: countdown in the home page hero, in place of the small festive ribbon */
  function countdown() {
    var hero = document.querySelector('.hero'), box = null, u = [];
    var end = countPreview && !isEve()
      ? (Math.floor((Date.now() + 5.5 * 3600e3) / 864e5) + 1) * 864e5 - 5.5 * 3600e3   // preview: tonight 12:00
      : Date.UTC(year, 0, 1) - 5.5 * 3600e3;
    if (hero) {
      var st = document.createElement('style');
      st.textContent =
        '.hero.ny-on .fx-rib{display:none}' +
        '#nyCount{box-sizing:border-box;margin:0 auto 24px;padding:16px 26px 14px;max-width:100%;border:1px solid var(--gb,rgba(201,168,76,.3));border-radius:14px;background:linear-gradient(135deg,rgba(201,168,76,.16),rgba(201,168,76,.05));text-align:center;font-family:"DM Sans",system-ui,sans-serif;color:var(--tx,#eee)}' +
        '#nyCount .nc-t{font:600 15px/1.4 Cinzel,Georgia,serif;letter-spacing:.05em;color:var(--gold,#C9A84C)}' +
        '#nyCount .nc-r{display:flex;justify-content:center;gap:10px;margin:10px 0 8px}' +
        '#nyCount .nc-u{width:74px;padding:9px 0 8px;border-radius:9px;background:var(--bg2,#12121c);border:1px solid var(--gb,rgba(201,168,76,.3))}' +
        '#nyCount .nc-u b{display:block;font:700 32px/1 "DM Sans",system-ui,sans-serif;font-variant-numeric:tabular-nums;color:var(--gold,#C9A84C)}' +
        '#nyCount .nc-u span{display:block;margin-top:5px;font-size:12px;opacity:.75}' +
        '#nyCount .nc-s{font-size:13.5px;opacity:.85}' +
        '@media(max-width:480px){#nyCount{padding:14px 16px 12px}#nyCount .nc-u{width:66px}#nyCount .nc-u b{font-size:27px}}';
      document.head.appendChild(st);
      box = document.createElement('div'); box.id = 'nyCount'; box.setAttribute('role', 'timer'); box.setAttribute('aria-label', 'Countdown to New Year ' + year);
      box.innerHTML = '<div class="nc-t">We are counting down to ' + year + '</div><div class="nc-r">' +
        ['Hours', 'Minutes', 'Seconds'].map(function (n) { return '<div class="nc-u"><b>00</b><span>' + n + '</span></div>'; }).join('') +
        '</div><div class="nc-s">Welcome the New Year with us 🎉</div>';
      hero.insertBefore(box, hero.firstChild); hero.classList.add('ny-on');
      u = box.querySelectorAll('b');
    }
    function tick() {
      var s = Math.ceil((end - Date.now()) / 1000);
      if (s <= 0) {
        clearInterval(iv);
        if (box) { box.remove(); hero.classList.remove('ny-on'); }
        if (countPreview && !preview) preview = true;                        // preview also shows what happens at 12:00
        wait(300); return;
      }
      [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].forEach(function (v, i) {
        if (u[i]) { v = (v < 10 ? '0' : '') + v; if (u[i].textContent !== v) u[i].textContent = v; }
      });
    }
    var iv = setInterval(tick, 1000); tick();
  }

  if (preview || (isDay() && !countPreview)) wait(1500); else countdown();
})();
