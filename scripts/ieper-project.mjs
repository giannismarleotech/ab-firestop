export const ieperProject = {
  nl: {
    title: 'Zwembad Ieper', type: 'Realisatie · Ieper', city: 'Ieper', images: '7 beelden',
    description: 'Werfbeelden van de brandwerende omkastingen rond technische installaties in het zwembad van Ieper.',
    action: 'Bekijk het project', gallery: '7 werfbeelden uit het zwembad van Ieper.'
  },
  fr: {
    title: 'Piscine d’Ypres', type: 'Réalisation · Ypres', city: 'Ypres', images: '7 photos',
    description: 'Photos de chantier des habillages coupe-feu autour des installations techniques de la piscine d’Ypres.',
    action: 'Voir le projet', gallery: '7 photos du chantier de la piscine d’Ypres.'
  },
  en: {
    title: 'Ypres swimming pool', type: 'Project · Ypres', city: 'Ypres', images: '7 photos',
    description: 'Site photos of fire-resistant enclosures around technical installations at the Ypres swimming pool.',
    action: 'View project', gallery: '7 site photos from the Ypres swimming pool.'
  }
};

export function addIeperProjectCard($, lang, fields) {
  const overview = $('main > .work-strip .home-projects, main > .project-overview');
  if (!overview.length || !overview.find('[href="realisatie-q8-gent.html"]').length) return;
  const project = ieperProject[lang];
  const image = $('<img width="560" height="700" loading="lazy" decoding="async">')
    .attr({src:'/assets/projects/ieper-1-thumb.webp', alt:project.title, 'data-cms':'ieper-cover'});
  fields['ieper-cover'] = {type:'image',label:'Projectfoto',value:image.attr('src'),alt:project.title,area:'Foto’s'};
  const card = $('<a class="project-card" href="realisatie-zwembad-ieper.html"></a>');
  const meta = $('<div class="project-card-meta"></div>')
    .append($('<span></span>').text(project.city), $('<span></span>').text(project.images));
  const title = $('<h3></h3>');
  const description = $('<p></p>');
  [[title,'ieper-title','H3',project.title],[description,'ieper-description','P',project.description]].forEach(([element,id,label,value])=>{
    element.append($('<cms-text></cms-text>').attr('data-cms',id).text(value));
    fields[id]={type:'text',label,value,area:'Pagina-inhoud'};
  });
  const action = $('<span class="project-card-link"></span>').text(project.action);
  card.append($('<div class="project-card-photo"></div>').append(image));
  if (overview.hasClass('home-projects')) {
    card.append($('<div class="project-card-details"></div>').append(meta,title,description,action));
  } else {
    card.append(meta,title,description,action);
  }
  overview.prepend(card);
}
