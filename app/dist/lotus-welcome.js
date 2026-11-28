'use strict';
(() => {
  const welcome = document.getElementById('lotus-welcome');
  const enter = document.getElementById('lotus-welcome-enter');
  if (!welcome || !enter) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    welcome.remove();
    return;
  }
  let dismissed = false;
  let timer;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    window.clearTimeout(timer);
    welcome.classList.add('is-leaving');
    window.setTimeout(() => welcome.remove(), 900);
  };
  timer = window.setTimeout(dismiss, 7400);
  enter.addEventListener('click', dismiss);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
  enter.focus({ preventScroll: true });
})();