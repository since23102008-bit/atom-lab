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
    // Arabic first, like the rest of the site: the browser language no longer
    // decides, because it put English in front of Arabic visitors. English is a
    // choice (?lang=en or the toggle), and that choice is remembered above.
    var wanted = null;
    try {
      wanted = new URLSearchParams(location.search).get('lang');
    } catch (e) {
      /* ignore */
    }
    lang = wanted === 'en' ? 'en' : 'ar';
  }
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
})();
