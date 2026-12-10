/**
 * Runs as a classic script in <head>, before first paint, so the document has
 * the right lang/dir from the very first frame (no RTL/LTR flash).
 * The full i18n module takes over after boot().
 */
(function () {
  var root = document.documentElement;
  var lang = null;
  try {
    var saved = localStorage.getItem('atomlab:v1:lang');
    if (saved) lang = JSON.parse(saved);
  } catch (e) {
    /* ignore */
  }
  if (lang !== 'ar' && lang !== 'en') {
    var list = (navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || 'en']).join(',').toLowerCase();
    lang = list.indexOf('ar') > -1 ? 'ar' : 'en';
  }
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
})();
