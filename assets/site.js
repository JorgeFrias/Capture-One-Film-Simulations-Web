(function () {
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
  function setPic(pic, p, alt) {
    if (!pic) return;
    var s = $('source', pic), i = $('img', pic);
    if (s) s.srcset = p + '-800.avif 800w, ' + p + '-1600.avif 1600w';
    if (i) { i.src = p + '-1200.jpg'; if (alt != null) i.alt = alt; }
  }
  $$('.swap').forEach(function (fs) {
    fs.addEventListener('change', function (e) {
      var r = e.target, fig = $(fs.dataset.target);
      if (!fig || r.type !== 'radio') return;
      var base = (fs.dataset.base || '') + r.value, pair = fs.dataset.mode !== 'after';
      if (pair) setPic($('.ba-before', fig), base + '-before', r.dataset.altBefore);
      setPic($('.ba-after', fig), pair ? base + '-after' : base, r.dataset.altAfter);
      var c = $('figcaption', fig);
      if (c && r.dataset.caption) c.textContent = r.dataset.caption;
    });
  });

  // 3. Copy buttons.
  $$('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var code = $(b.dataset.copy), st = $('#status'), old = b.textContent;
      if (!code) return;
      var done = function (msg) {
        b.textContent = msg;
        if (st) st.textContent = msg;
        setTimeout(function () { b.textContent = old; if (st) st.textContent = ''; }, 2000);
      };
      var fail = function () {
        var s = getSelection(), rg = document.createRange();
        rg.selectNodeContents(code); s.removeAllRanges(); s.addRange(rg);
        done('Select and copy');
      };
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(code.textContent).then(function () { done('Copied'); }, fail);
    });
  });

  // 4. Catalogue + totals from data-catalog.json (static fallbacks stay on failure).
  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  var cat = $('#catalogue');
  if (cat && window.fetch) {
    fetch('data-catalog.json').then(function (r) { return r.json(); }).then(function (data) {
      var open = matchMedia('(min-width:768px)').matches, tot = { brands: data.length, stocks: 0, styles: 0 };
      var frag = document.createDocumentFragment();
      data.forEach(function (b) {
        var n = 0, ul = el('ul');
        b.stocks.forEach(function (s) {
          n += s.styles;
          ul.appendChild(el('li', s.name + ' \u2014 ' + s.styles + ' styles'));
        });
        tot.stocks += b.stocks.length; tot.styles += n;
        var d = el('details'), sm = el('summary', b.brand + ' \u00b7 ' + b.stocks.length + ' stocks');
        d.open = open;
        d.appendChild(sm); d.appendChild(ul); frag.appendChild(d);
      });
      cat.textContent = '';
      cat.appendChild(frag);
      $$('[data-total]').forEach(function (t) { t.textContent = tot[t.dataset.total]; });
    }).catch(function () {});
  }

  // 5. Default install tab.
  var os = $('#os-win'), pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  if (os && /win/i.test(pf)) os.checked = true;
})();
