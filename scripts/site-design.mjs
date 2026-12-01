const controls = {
  nl: ['Vorige realisatie', 'Volgende realisatie'],
  en: ['Previous project', 'Next project'],
  fr: ['Réalisation précédente', 'Réalisation suivante']
};

export function applySiteDesign($, lang, fields) {
  applyBrand($, fields);
  $('head').append('<link rel="stylesheet" href="/assets/site-design.css?v=4">');
  const media = $('.hero-stage .hero-media');
  if (media.length) {
    compactHome($);
    media.find('.hero-image-note').remove();
    $('script[src*="fire-motion.js"]').remove();
    const coverLink = $('<a class="button hero-project-link"></a>')
      .text({nl: 'Bekijk de werf', en: 'View the project', fr: 'Voir le chantier'}[lang]);
    const cards = $('.home-projects .project-card').toArray();
    const defaultProject = cards.find(card => $(card).attr('href')?.endsWith('aquafin-gent.html')) || cards[0];
    if (defaultProject) {
      coverLink.attr('href', $(defaultProject).attr('href'));
      $('.hero-content .actions').prepend(coverLink);
      $('.hero-content .actions .button.outline').attr('hidden', '');
      const choices = $('<div class="hero-choices" hidden></div>');
      const orderedCards = [defaultProject, ...cards.filter(card => card !== defaultProject)];
      for (const [index, card] of orderedCards.entries()) {
        const project = $(card);
        choices.append($('<button type="button"></button>')
          .attr({'data-project': project.attr('href'), 'aria-pressed': index === 0 ? 'true' : 'false'})
          .append($('<img alt="" loading="lazy" decoding="async">').attr('src', project.find('img').attr('src')))
          .append($('<span></span>').text(project.find('h3').text())));
      }
      $('.hero-stage').append(choices);
    }
    const pager = $('<div class="gallery-controls" hidden></div>');
    for (const [index, label] of controls[lang].entries()) {
      pager.append($('<button type="button"></button>').attr('aria-label', label)
        .attr('data-offset', index ? '1' : '-1').text(index ? '›' : '‹'));
    }
    $('.home-projects').after(pager);
    $('.new-hero').after($('.expertise'));
    $('main').append($('.cta'));
    $('body').append('<script src="/assets/project-pager.js?v=4" defer></script>');
    return;
  }

  const heading = $('main > .page-head, main > .detail-head').first();
  const image = $('main img[src*="/projects/"], main img[src*="/werk-"]').first();
  const photo = image.attr('src') || '/assets/projects/interbad-brugge-11.webp';
  heading.prepend($('<img class="page-cover" alt="" decoding="async">').attr('src', photo));
}

function applyBrand($, fields) {
  const brand = $('header .brand');
  const wordmark = brand.find('.brand-wordmark img').remove();
  if (!wordmark.length) return;
  const source = wordmark.attr('src');
  const field = fields[wordmark.attr('data-cms')];
  if (field && /(?:^|\/)logo\.png$/.test(field.value)) {
    field.legacyValue = field.value;
    field.value = '/assets/ab-wordmark.svg';
    wordmark.attr('src', field.value);
  }
  brand.children().attr('hidden', '');
  wordmark.addClass('brand-name').attr({width:743, height:83});
  brand.append('<img class="brand-mark" src="/assets/ab-flame.svg" alt="" width="465" height="710">');
  brand.append($('<span class="brand-lockup"></span>').append(wordmark, '<small>Fire Protection Sealing Services</small>'));
  const footer = $('footer .footer-brand');
  footer.children().attr('hidden', '');
  footer.append($('<img class="brand-original" alt="AB Firestop">').attr('src', source));
}

function compactHome($) {
  $('main > .intro, main > .photo-story, main > .systems-section, main > .why, main > .process-band, main > .document-callout, main > .faq, .hero-points').attr('hidden', '');
  $('.expertise .section-heading > p, .expertise .section-heading h2 br, .expertise .section-heading h2 br ~ cms-text').attr('hidden', '');
  $('.hero-content > .eyebrow').prepend('<img class="brand-flame" src="/assets/beeldmerk.png" alt="" width="17" height="25">');
}
