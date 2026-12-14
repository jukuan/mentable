/* Periodic table PWA logic */
(function () {
  'use strict';
  var DATA = window.PT_DATA;
  var PTCORE = window.PTCORE;
  var table = document.getElementById('table');
  var legend = document.getElementById('legend');
  var cellsByN = {};

  // ——— legend: element types; clicking highlights that type ———
  var seen = {};
  var legendChips = [];
  DATA.forEach(function (e) {
    if (!seen[e.type]) {
      seen[e.type] = true;
      var s = document.createElement('span');
      s.textContent = e.type;
      s.dataset.type = e.type;
      s.title = 'Паказаць толькі: ' + e.type;
      s.style.background = e.bg;
      s.style.borderColor = e.fg;
      s.style.color = e.fg;
      s.addEventListener('click', function () {
        var on = s.classList.contains('on');
        legendChips.forEach(function (c) { c.classList.remove('on'); });
        if (on) {
          document.querySelectorAll('.el.dim').forEach(function (x) { x.classList.remove('dim'); });
        } else {
          s.classList.add('on');
          document.querySelectorAll('.el').forEach(function (x) {
            x.classList.toggle('dim', x.dataset.type !== e.type);
          });
        }
      });
      legendChips.push(s);
      legend.appendChild(s);
    }
  });

  // ——— group headers 1–18 (first sticks left) ———
  for (var g = 1; g <= 18; g++) {
    var gh = document.createElement('div');
    gh.className = 'gh' + (g === 1 ? ' c1' : '');
    gh.textContent = g;
    gh.style.gridColumn = g;
    table.appendChild(gh);
  }

  // ——— element cells ———
  DATA.forEach(function (e) {
    var b = document.createElement('button');
    b.className = 'el' + (e.col === 1 ? ' c1' : '');
    b.dataset.type = e.type;
    b.style.background = e.bg;
    b.style.color = e.fg;
    b.style.gridColumn = e.col;
    b.style.gridRow = e.row;
    b.setAttribute('aria-label', e.n + ', ' + e.s + ', ' + e.name + ', ' + e.type);
    b.innerHTML = '<span class="n">' + e.n + '</span><span class="sym">' + e.s +
                  '</span><span class="nm">' + e.name + '</span>';
    b.addEventListener('click', function () { openSheet(e); });
    cellsByN[e.n] = b;
    table.appendChild(b);
  });

  // ——— long names: shrink cell font so no ellipsis ———
  var NM_SIZES = [8, 7, 6.2, 5.4, 4.8];
  DATA.forEach(function (e) {
    var nm = cellsByN[e.n].querySelector('.nm');
    for (var i = 1; i < NM_SIZES.length; i++) {
      if (nm.scrollWidth <= nm.clientWidth) break;
      nm.style.fontSize = NM_SIZES[i] + 'px';
    }
  });

  // ——— f-block labels ———
  [[10, '58–71'], [11, '90–103']].forEach(function (p) {
    var f = document.createElement('div');
    f.className = 'fblab';
    f.style.gridRow = p[0];
    f.textContent = p[1];
    table.appendChild(f);
  });

  /* ============ SEARCH ============ */
  var search = document.getElementById('search');
  var results = document.getElementById('results');

  function findMatches(q) {
    return PTCORE.findMatches(DATA, q);
  }

  function renderResults(list) {
    results.innerHTML = '';
    if (!list.length) { results.classList.remove('show'); return; }
    list.forEach(function (e) {
      var b = document.createElement('button');
      b.innerHTML = '<span class="rsym" style="color:' + e.fg + '">' + e.s +
                    '</span><span>' + e.name + '</span><span class="rnum">№' + e.n + '</span>';
      b.addEventListener('click', function () {
        search.value = '';
        results.classList.remove('show');
        jumpTo(e);
      });
      results.appendChild(b);
    });
    results.classList.add('show');
  }

  search.addEventListener('input', function () { renderResults(findMatches(search.value)); });
  search.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') {
      var m = findMatches(search.value);
      if (m.length) { search.value = ''; results.classList.remove('show'); jumpTo(m[0]); }
    } else if (ev.key === 'Escape') {
      search.value = '';
      results.classList.remove('show');
      search.blur();
    }
  });
  document.addEventListener('click', function (ev) {
    if (!results.contains(ev.target) && ev.target !== search) results.classList.remove('show');
  });

  function jumpTo(e) {
    var cell = cellsByN[e.n];
    cell.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    cell.classList.remove('flash');
    void cell.offsetWidth;               // restart the animation
    cell.classList.add('flash');
    openSheet(e);
  }

  /* ============ OFFLINE CACHE ============ */
  var dlbtn = document.getElementById('dlbtn');
  var DL_FLAG = 'pt-offline-all';
  var total = DATA.length;

  function setDlState(done, progress) {
    if (done) { dlbtn.textContent = 'Усё даступна афлайн ✓'; dlbtn.disabled = true; }
    else if (progress != null) { dlbtn.textContent = 'Спампоўваем… ' + progress + '/' + total; dlbtn.disabled = true; }
    else { dlbtn.textContent = 'Спампаваць мадэлі для афлайну (~300 МБ)'; dlbtn.disabled = false; }
  }

  if (localStorage.getItem(DL_FLAG) === '1') setDlState(true);
  else setDlState(false);

  dlbtn.addEventListener('click', function () {
    var i = 0;
    setDlState(false, 0);
    function next() {
      if (i >= total) {
        localStorage.setItem(DL_FLAG, '1');
        setDlState(true);
        return;
      }
      var e = DATA[i++];
      fetch('./resources/' + e.model + '/' + e.model + '.glb', { cache: 'force-cache' })
        .then(function () { setDlState(false, i); next(); })
        .catch(function () { setDlState(false); });
    }
    next();
  });

  var backdrop = document.getElementById('backdrop');
  var sheet = document.getElementById('sheet');
  var mv = document.getElementById('mv');

  function openSheet(e) {
    document.getElementById('d-name').textContent = e.name;
    document.getElementById('d-sym').textContent = '(' + e.s + ') ' + e.n;
    var t = document.getElementById('d-type');
    t.textContent = e.type;
    t.style.background = e.bg;
    t.style.color = e.fg;
    document.getElementById('d-num').textContent = e.n;
    document.getElementById('d-mass').textContent = e.mass + ' u';
    document.getElementById('d-isobar').hidden = !/\[/.test(e.mass);
    document.getElementById('d-group').textContent = (e.row <= 8) ? e.col : '—';
    document.getElementById('d-period').textContent = e.period;
    document.getElementById('d-density').textContent = PTCORE.formatDensity(e);
    document.getElementById('d-mp').textContent = PTCORE.fmtT(e.mp);
    document.getElementById('d-bp').textContent = PTCORE.fmtT(e.bp);
    document.getElementById('d-shells').textContent = (e.shells && e.shells.length)
      ? e.shells.join(', ') : '—';
    document.getElementById('d-disc').textContent = e.disc || '—';
    document.getElementById('fact').textContent = e.fact || '';

    mv.setAttribute('src', './resources/' + e.model + '/' + e.model + '.glb');
    mv.setAttribute('ios-src', './resources/' + e.model + '/' + e.model + '.usdz');

    backdrop.classList.add('show');
    sheet.classList.add('show');
    if (location.hash !== '#el' + e.n) location.hash = 'el' + e.n;
  }

  function hideSheet() {
    backdrop.classList.remove('show');
    sheet.classList.remove('show');
    mv.removeAttribute('src');
    mv.removeAttribute('ios-src');
  }

  function closeSheet() {
    if (location.hash.indexOf('#el') === 0) history.back();   // hashchange → hideSheet
    else hideSheet();
  }

  window.addEventListener('hashchange', function () {
    var m = location.hash.match(/^#el(\d+)$/);
    if (m) {
      var e = DATA[Number(m[1]) - 1];
      if (e) openSheet(e);                                    // opens without pushing history (hash is already set)
    } else {
      hideSheet();
    }
  });

  backdrop.addEventListener('click', closeSheet);
  document.getElementById('closebtn').addEventListener('click', closeSheet);

  var m0 = location.hash.match(/^#el(\d+)$/);
  if (m0) {
    var e0 = DATA[Number(m0[1]) - 1];
    if (e0) openSheet(e0);
  }

  /* ============ THEME (light/dark) ============ */
  var themebtn = document.getElementById('themebtn');
  var THEME_KEY = 'pt-theme';
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    themebtn.textContent = dark ? '\u2600\uFE0E' : '🌙';
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#131314' : '#ffffff');
  }
  var savedTheme = localStorage.getItem(THEME_KEY);
  applyTheme(savedTheme ? savedTheme === 'dark'
                        : window.matchMedia('(prefers-color-scheme: dark)').matches);

  themebtn.addEventListener('click', function () {
    var dark = !document.documentElement.classList.contains('dark');
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    applyTheme(dark);
  });

  // ——— Service Worker ———
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(function (err) {
      console.warn('SW registration failed:', err);
    });
  }
})();
