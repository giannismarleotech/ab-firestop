(() => {
  const stage = document.querySelector('.hero-stage');
  const image = stage?.querySelector('.hero-background');
  const link = stage?.querySelector('.hero-project-link');
  const choices = stage?.querySelector('.hero-choices');
  const projects = document.querySelector('.home-projects');
  if (!stage || !image || !link || !choices || !projects) return;

  const cards = [...projects.querySelectorAll('.project-card')];
  const buttons = [...choices.querySelectorAll('button')];
  const cover = {src: image.getAttribute('src'), alt: image.alt};
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');

  // Use the rendered card image so the slider respects photos edited in the CMS.
  buttons.forEach((button, index) => {
    const card = cards.find(item => item.getAttribute('href') === button.dataset.project);
    const photo = card?.querySelector('img');
    if (!photo) return;
    if (index > 0) button.querySelector('img').src = photo.src;
    button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      image.src = index === 0 ? cover.src : photo.src;
      image.alt = index === 0 ? cover.alt : photo.alt;
      link.href = card.href;
      if (motion.matches) image.animate([{opacity:.55}, {opacity:1}], {duration:360, easing:'ease-out'});
    });
  });
  buttons[0]?.querySelector('img').setAttribute('src', cover.src);
  choices.hidden = buttons.length < 2;

  const controls = projects.nextElementSibling;
  if (!controls?.matches('.gallery-controls')) return;
  controls.hidden = cards.length < 2;
  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-offset]');
    if (!button || cards.length < 2) return;
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    projects.scrollBy({left: step * Number(button.dataset.offset), behavior: motion.matches ? 'smooth' : 'instant'});
  });
})();
