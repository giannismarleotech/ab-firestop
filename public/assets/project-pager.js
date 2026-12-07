(() => {
  const projects = document.querySelector('.home-projects');
  const controls = projects?.nextElementSibling;
  if (!controls?.matches('.gallery-controls')) return;
  const cards = [...projects.querySelectorAll('.project-card')];
  if (cards.length < 2) return;

  controls.hidden = false;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-offset]');
    if (!button) return;
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    projects.scrollBy({left: step * Number(button.dataset.offset), behavior: motion.matches ? 'smooth' : 'instant'});
  });
})();
