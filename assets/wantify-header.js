// Native details handles pointer and keyboard activation even without JavaScript.
const menuSelector = '.wf-head__menu';

function closeMenusOutside(target) {
  for (const menu of document.querySelectorAll(menuSelector + '[open]')) {
    if (!menu.contains(target)) menu.open = false;
  }
}

document.addEventListener('pointerdown', event => closeMenusOutside(event.target));
document.addEventListener('focusin', event => closeMenusOutside(event.target));
document.addEventListener('click', event => {
  if (event.target.closest('.wf-head__menu a')) closeMenusOutside(null);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = event.target.closest(menuSelector + '[open]');
  if (menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
