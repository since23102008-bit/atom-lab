/**
 * Navigation state. Multi-page site for now: the current page is declared on
 * <body data-page="..."> and matching links get aria-current="page".
 */

export function markActiveNav(page) {
  if (!page) return;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === page) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}
