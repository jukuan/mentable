/* Pure helpers shared between the app (browser) and the Node tests.
 * No DOM access here — everything must be testable in plain Node. */
(function (root) {
  'use strict';

  /* Search: exact symbol/number matches first, then prefix matches, then substring. */
  function findMatches(data, q) {
    q = String(q).trim().toLowerCase();
    if (!q) return [];
    var starts = [], includes = [];
    data.forEach(function (e) {
      var nm = e.name.toLowerCase(), sy = e.s.toLowerCase(), nu = String(e.n);
      if (sy === q || nu === q) starts.unshift(e);            // exact matches first
      else if (sy.indexOf(q) === 0 || nu.indexOf(q) === 0 || nm.indexOf(q) === 0) starts.push(e);
      else if (nm.indexOf(q) > 0) includes.push(e);
    });
    return starts.concat(includes).slice(0, 8);
  }

  /* Temperature: null/undefined → dash, otherwise value + °C */
  function fmtT(v) {
    return (v == null) ? '—' : v + ' °C';
  }

  /* Density line: null → dash; adds the prediction note when present */
  function formatDensity(e) {
    return (e.density == null)
      ? '—' : e.density + ' ' + e.dunit + (e.dnote ? ' (' + e.dnote + ')' : '');
  }

  var api = { findMatches: findMatches, fmtT: fmtT, formatDensity: formatDensity };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PTCORE = api;
})(typeof window !== 'undefined' ? window : globalThis);
