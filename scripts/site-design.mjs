const controls = {
  nl: ['Vorige realisatie', 'Volgende realisatie'],
  en: ['Previous project', 'Next project'],
  fr: ['Réalisation précédente', 'Réalisation suivante']
};

export function applySiteDesign($, lang, fields) {
  applyBrand($, fields);
  applyNavigation($, lang, fields);
  applyTeam($, lang, fields);
  const credit = $('footer .footer-bottom a[href="https://marleo.tech"],footer .footer-bottom a[href="https://marleo.tech/"]');
  credit.each((_,element)=>{
    const link=$(element).addClass('flame-hover marleo-credit');
    link.wrapInner('<span class="marleo-credit-label"></span>');
    link.append('<img src="/assets/marleo-mark.svg" width="21" height="24" alt="" aria-hidden="true"><span class="marleo-wordmark" aria-hidden="true">marleo<span>.tech</span></span>');
  });
  $('header').first().before('<div class="site-arrival" aria-hidden="true"><img src="/assets/ab-flame.svg" alt="" width="465" height="710"></div>');
  $('head').append('<link rel="stylesheet" href="/assets/site-design.css?v=7">');
  const media = $('.hero-stage .hero-media');
  if (media.length) {
    compactHome($);
    media.find('.hero-image-note').remove();
    $('script[src*="fire-motion.js"]').remove();
    $('.hero-content .actions .button.outline').attr('hidden', '');
    const pager = $('<div class="gallery-controls" hidden></div>');
    for (const [index, label] of controls[lang].entries()) {
      pager.append($('<button type="button"></button>').attr('aria-label', label)
        .attr('data-offset', index ? '1' : '-1').text(index ? '›' : '‹'));
    }
    $('.home-projects').after(pager);
    $('.new-hero').after($('.expertise'));
    $('main').append($('.cta'));
    $('body').append('<script src="/assets/project-pager.js?v=5" defer></script>');
    return;
  }

  const heading = $('main > .page-head, main > .detail-head').first();
  const image = $('main img[src*="/projects/"], main img[src*="/werk-"]').first();
  const photo = image.attr('src') || '/assets/projects/interbad-brugge-11.webp';
  const cover = $('<img class="page-cover" alt="" decoding="async">').attr('src', photo);
  const photoField = image.attr('data-cms');
  if (photoField) cover.attr('data-cms-photo-of', photoField);
  heading.prepend(cover);
}

export function applyHoverEffects($) {
  $('header,main,footer').find('a[href],button:not([disabled]),summary').each((_,element)=>{
    const control=$(element);
    const style=control.is('.button,.marleo-credit')?'action':
      control.is('.service-row,.project-card,.photo-button,.photo-story-image,.brand')?'tile':'link';
    control.addClass('flame-hover').attr('data-hover-style',style)
      .append('<i class="hover-flame" aria-hidden="true"></i>');
  });
}

function applyNavigation($, lang, fields) {
  const bar = $('header .topbar');
  const nav = $('header #navigation');
  if (!bar.length || !nav.length) return;
  const services = nav.children('a[href="diensten.html"]');
  if (lang === 'nl') replaceLabel($, services, 'Diensten', fields);
  nav.children('a[href="contact.html"]').before(nav.children('a[href="over-ab-firestop.html"]'));

  const languages = bar.children('.language-switch');
  if (languages.length) {
    const picker = $('<details class="header-language"></details>');
    const label = {nl:'Taal',fr:'Langue',en:'Language'}[lang];
    picker.append($('<summary></summary>').attr('aria-label', label+': '+lang.toUpperCase()).text(lang.toUpperCase()));
    const options = $('<div class="language-options"></div>');
    languages.children('a').each((_,element) => {
      const link = $(element);
      const name = link.attr('title');
      if (name) link.attr('aria-label', name).append($('<span aria-hidden="true"></span>').text(name));
      options.append(link);
    });
    picker.append(options);
    nav.append(picker);
    languages.remove();
  }
  const quickLinks = $('<div class="quick-contact"></div>').append(bar.children());
  const contact = $('.contact-grid .big-mail').first();
  if (contact.length) {
    const copy = quickLinks.clone().removeAttr('data-cms');
    copy.find('a[href^="mailto:"]').remove();
    copy.find('[data-cms]').removeAttr('data-cms');
    contact.after(copy);
  }
  nav.append(quickLinks);
  bar.remove();
}

function replaceLabel($, link, value, fields) {
  const label = link.find('[data-cms]').first();
  const field = fields[label.attr('data-cms')];
  if (!field) { link.text(value); return; }
  field.legacyValue = field.value;
  field.value = value;
  label.text(value);
}

function applyTeam($, lang, fields) {
  $('.people article a[href^="tel:"],.team-grid article a[href^="tel:"]').each((_,element) => {
    const link = $(element);
    link.find('[data-cms]').each((_,label) => { delete fields[$(label).attr('data-cms')]; });
    link.remove();
  });
  $('.people .additional-director a[href*="linkedin"],.team-grid .additional-director a[href*="linkedin"]').each((_,element) => {
    const link = $(element);
    link.attr('href','https://www.linkedin.com/in/bledar-bala-502144105/').attr({target:'_blank',rel:'noopener noreferrer'});
    const label = fields[link.find('[data-cms]').first().attr('data-cms')];
    if (label) label.legacyValue = 'info@airmasters.be';
    link.before('<a href="mailto:info@abfirestop.be">info@abfirestop.be</a>');
  });
  const profileLabel = {nl:'LinkedIn-profiel',fr:'Profil LinkedIn',en:'LinkedIn profile'}[lang];
  const profiles = [
    ['andy','Andy Bliki','andy-bliki-600ba668'],
    ['ardit','Ardit Bala','ardit-bala-4600303a6']
  ];
  for (const [portrait,name,slug] of profiles) {
    const card = $('.people article').has('.contact-portrait.'+portrait);
    if (!card.length || card.find('a[href*="linkedin.com/in/"]').length) continue;
    card.append($('<a></a>').attr({
      href:'https://www.linkedin.com/in/'+slug+'/',target:'_blank',rel:'noopener noreferrer',
      'aria-label':profileLabel+' · '+name
    }).text(profileLabel));
  }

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
