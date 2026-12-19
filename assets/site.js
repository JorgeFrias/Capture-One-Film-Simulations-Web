(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // 1. Slider: drive --pos from the native range.
  $$('.ba-range').forEach(function (r) {
    var f = r.closest('.ba');
    var set = function () {
      if (f) f.style.setProperty('--pos', r.value + '%');
      r.setAttribute('aria-valuetext', r.value + '% film style');
    };
    r.addEventListener('input', set);
    set();
  });

  // 2. Pickers: swap before/after (pair) or after only (after) sources.
  // Load the new photo in a detached copy first, so the shown one never drops back to an older image mid-load.
  function setPic(pic, p, alt) {
    if (!pic) return Promise.resolve();
    var tok = pic.dataset.want = p;
    var apply = function (el) {
      var s = $('source', el), i = $('img', el);
      if (s) s.srcset = p + '-800.avif 800w, ' + p + '-1600.avif 1600w';
      if (i) { i.src = p + '-1200.jpg'; if (alt != null) i.alt = alt; }
    };
    var c = pic.cloneNode(true), ci = $('img', c);
    if (ci) ci.removeAttribute('loading');
    apply(c);
    var ready = ci && ci.decode ? ci.decode().catch(function () {}) : Promise.resolve();
    return ready.then(function () { if (pic.dataset.want === tok) apply(pic); });
  }
  $$('.swap, .meter').forEach(function (fs) {
    fs.addEventListener('change', function (e) {
      var r = e.target, fig = $(fs.dataset.target);
      if (!fig || r.type !== 'radio') return;
      var base = (fs.dataset.base || '') + r.value, pair = fs.dataset.mode !== 'after';
      fig.classList.add('loading');
      var tok = fig.dataset.want = base;
      Promise.all([
        pair && setPic($('.ba-before', fig), base + '-before', r.dataset.altBefore),
        setPic($('.ba-after', fig), pair ? base + '-after' : base, r.dataset.altAfter)
      ]).then(function () { if (fig.dataset.want === tok) fig.classList.remove('loading'); });
      var c = $('figcaption', fig);
      if (c && r.dataset.caption) c.textContent = r.dataset.caption;
    });
  });

  // 4. Catalogue as card strips + totals from data-catalog.json (static fallbacks stay on failure).
  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  var cat = $('#catalogue');
  if (cat && window.fetch) {
    fetch('data-catalog.json').then(function (r) { return r.json(); }).then(function (data) {
      var tot = { brands: data.length, stocks: 0, styles: 0 }, frag = document.createDocumentFragment();
      var pills = el('fieldset', null, 'swap');
      pills.appendChild(el('legend', 'Choose a brand', 'sr-only'));
      // Bar: brand pills + prev/next buttons that page the visible strip (hidden on touch, where swiping works).
      var bar = el('div', null, 'cat-bar'), nav = el('div', null, 'cat-nav'), prev = el('button', '\u2190'), next = el('button', '\u2192');
      var shown = function () { return $('.strip:not([hidden])', cat); };
      var upd = function () { var s = shown(); prev.disabled = s.scrollLeft < 2; next.disabled = s.scrollLeft + s.clientWidth > s.scrollWidth - 2; };
      [[prev, -1, 'Previous stocks'], [next, 1, 'Next stocks']].forEach(function (b) {
        b[0].type = 'button';
        b[0].setAttribute('aria-label', b[2]);
        b[0].addEventListener('click', function () { var s = shown(); s.scrollBy({ left: b[1] * s.clientWidth * 0.8 }); });
        nav.appendChild(b[0]);
      });
      bar.appendChild(pills); bar.appendChild(nav);
      frag.appendChild(bar);
      data.forEach(function (b, bi) {
        var n = 0, strip = el('div', null, 'strip'), id = 'roll-' + bi;
        strip.id = id;
        strip.setAttribute('role', 'list');
        strip.setAttribute('tabindex', '0');
        strip.setAttribute('aria-label', b.brand + ' stocks');
        strip.hidden = bi > 0;
        strip.addEventListener('scroll', function () { upd(); }, { passive: true });
        b.stocks.forEach(function (s, i) {
          n += s.styles;
          var f = el('div', null, 'frame'), edge = el('span', null, 'edge'), k = String(i + 1).padStart(2, '0');
          f.setAttribute('role', 'listitem');
          f.style.setProperty('--i', i);
          edge.appendChild(el('span', b.brand + ' ' + (s.type || '')));
          edge.appendChild(el('span', '\u25b8 ' + k + 'A'));
          if (s.box) {
            // Box card: palette names become hard-stop bands (or discs on a field), title on top, info below.
            var box = el('div', null, 'box ' + (s.shape || 'bands') + (/^(cream|white|grey|yellow|orange|sky)$/.test(s.box[0]) ? ' ink-dark' : '')), c = s.box.map(function (x) { return 'var(--p-' + x + ')'; });
            if (s.shape === 'circles') c.forEach(function (v, j) { box.style.setProperty('--c' + j, v); });
            else box.style.background = 'linear-gradient(' + c.map(function (v, j) { return v + ' ' + j / c.length * 100 + '% ' + (j + 1) / c.length * 100 + '%'; }) + ')';
            box.appendChild(el('h4', s.name));
            f.classList.add('boxed');
            f.appendChild(box);
            f.appendChild(el('span', (s.type || '') + ' \u00b7 ' + s.styles + ' styles', 'tag'));
            f.appendChild(el('p', s.note || ''));
          } else {
            f.appendChild(edge);
            f.appendChild(el('h4', s.name));
            f.appendChild(el('p', s.note || ''));
            f.appendChild(el('span', s.styles + ' styles', 'tag'));
          }
          strip.appendChild(f);
        });
        tot.stocks += b.stocks.length; tot.styles += n;
        var lb = el('label'), r = el('input');
        r.type = 'radio'; r.name = 'brand'; r.checked = bi === 0;
        r.setAttribute('aria-controls', id);
        r.addEventListener('change', function () {
          $$('.strip', cat).forEach(function (s) { s.hidden = s.id !== id; });
          strip.scrollLeft = 0;
          upd();
        });
        lb.appendChild(r);
        var t = el('span', b.brand + ' ');
        t.appendChild(el('small', String(b.stocks.length)));
        lb.appendChild(t);
        pills.appendChild(lb);
        frag.appendChild(strip);
      });
      cat.replaceChildren(frag);
      upd();
      $$('[data-total]').forEach(function (t) { t.textContent = tot[t.dataset.total]; });
    }).catch(function () {});
  }

  // 4b. Layer lab: original < base curve < film stock (opacity capped at the strength the stock was rendered at) < CSS grain.
  var view = $('.lab-view'), film = $('#lab-film'), grain = $('#lab-grain');
  if (view && film) {
    var stockName = function () { var r = $('[name=labstock]:checked'); return r ? r.nextElementSibling.textContent : ''; };
    var cap = function () { var r = $('[name=labstock]:checked'); return +(r && r.dataset.max || 70); };
    var setFilm = function () {
      var v = film.value + '%', n = stockName(), m = cap();
      view.style.setProperty('--film', Math.min(film.value, m) / m);
      film.setAttribute('aria-valuetext', v);
      $$('output[for=lab-film]').forEach(function (o) { o.textContent = v; });
      $('[data-show=film]').textContent = n + ' \u00b7 ' + v;
      $('#lab-read').textContent = n + ' ' + v + (grain && grain.checked ? ' \u00b7 Grain' : '');
    };
    film.addEventListener('input', setFilm);
    $$('[name=labstock]').forEach(function (r) {
      r.addEventListener('change', function () { setPic($('.lab-film', view), 'assets/img/' + r.value); film.value = cap(); setFilm(); });
    });
    if (grain) grain.addEventListener('change', function () {
      view.classList.toggle('grain', grain.checked);
      $('[data-show=grain]').textContent = grain.checked ? 'On' : 'Off';
      setFilm();
    });
    setFilm();
  }

  // 6b. Releases from the GitHub API: the full table on releases.html, the latest one under Install.
  // Notes are one plain paragraph, so textContent is enough; the static links stay on failure.
  var rows = $('#release-rows'), latest = $('#latest');
  var day = function (iso) { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  var stamp = function (iso) { var t = el('time', day(iso)); t.dateTime = iso.slice(0, 10); return t; };
  if ((rows || latest) && window.fetch) {
    fetch('https://api.github.com/repos/JorgeFrias/Capture-One-Film-Simulations/releases').then(function (r) {
      if (!r.ok) throw r.status;
      return r.json();
    }).then(function (list) {
      if (!list.length) return;
      if (latest) {
        var more = latest.firstChild;
        latest.textContent = 'Latest: ' + list[0].tag_name + ', released ';
        latest.appendChild(stamp(list[0].published_at));
        latest.appendChild(document.createTextNode('. '));
        more.textContent = 'See what changed';
        latest.appendChild(more);
      }
      if (rows) {
        rows.textContent = '';
        list.forEach(function (rel) {
          var tr = el('tr'), v = el('td', null, 'mono'), a = el('a', rel.tag_name), d = el('td');
          a.href = rel.html_url; a.rel = 'noopener';
          v.appendChild(a); tr.appendChild(v);
          d.appendChild(stamp(rel.published_at)); tr.appendChild(d);
          tr.appendChild(el('td', (rel.body || '').trim()));
          rows.appendChild(tr);
        });
      }
    }).catch(function () {});
  }

  // 6. Motion: reveal sections below the fold, ease the closing photo in.
  if (!calm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.sec > *, .fixed li, .steps li, .brands li').forEach(function (n) {
      if (n.getBoundingClientRect().top < innerHeight) return; // already visible: never hide it
      var p = n.parentElement, k = Array.prototype.indexOf.call(p.children, n);
      if (/^(UL|OL)$/.test(p.tagName)) n.style.setProperty('--d', Math.min(k, 8) * 60 + 'ms');
      n.classList.add('rv'); io.observe(n);
    });
    var cl = $('.close');
    if (cl) io.observe(cl);

  }

})();
