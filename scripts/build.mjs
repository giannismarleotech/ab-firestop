import { readdir,readFile,writeFile } from 'node:fs/promises';
import { load } from 'cheerio';
import { enhancePresentation } from './presentation.mjs';
import { enhancePhotoStory } from './photo-story.mjs';
import { enhanceFirePresentation } from './fire-presentation.mjs';
import { enhanceHomeLayout } from './home-layout.mjs';
import { applyHoverEffects, applySiteDesign } from './site-design.mjs';
import { addIeperProjectCard } from './ieper-project.mjs';
import { publicPath } from '../server/public-path.mjs';
import { buildIcons } from './build-icons.mjs';
const rewriteCopy=value=>value
  .replace(/specialisten/gi,word=>word===word.toUpperCase()?'SPECIALISATIE':word[0]==='S'?'Specialisatie':'specialisatie')
  .replace(/PASSIVE FIRE PROTECTION SPECIALISTS/g,'SPECIALISATION IN PASSIVE FIRE PROTECTION')
  .replace(/Specialists in/g,'Specialising in')
  .replace(/SPÉCIALISTES EN/g,'SPÉCIALISATION EN')
  .replace(/Spécialistes en/g,'Spécialisation en')
  .replace(/Spécialistes du/g,'Spécialisation dans le');
const templates={},redirects=[];
const siteOrigin='https://abfirestop.be';
const folders=await Promise.all(['','fr/','en/'].map(async prefix=>[
  prefix,(await readdir('public/'+prefix)).filter(name=>name.endsWith('.html'))
]));
const publicFiles=new Set(folders.flatMap(([prefix,names])=>names.map(name=>prefix+name)));
for(const [prefix,names] of folders){
  for(const name of names){
    const path=prefix+name,$=load(await readFile('public/'+path,'utf8')),fields={};let number=0;
    $('h1,h2,h3,h4,p,li,a,span,strong,small,button,label,figcaption,em,b,dt,dd').each((_,el)=>{
      if($(el).closest('svg,script,style,head').length)return;
      for(const node of [...el.children])if(node.type==='text'&&node.data.trim()){
        const id='text-'+number++;const value=rewriteCopy(node.data);
        fields[id]={type:'text',label:el.tagName.toUpperCase(),value,...(value!==node.data?{legacyValue:node.data}:{}),area:$(el).closest('header').length?'Menu en bovenbalk':$(el).closest('footer').length?'Voettekst':'Pagina-inhoud'};
        const span=$('<cms-text></cms-text>').attr('data-cms',id).text(value);$(node).replaceWith(span);
      }
    });
    $('img').each((_,el)=>{if($(el).closest('.brand-intro').length)return;const id='image-'+number++;const oldSource=$(el).attr('src')??'';
      const home=path==='index.html'||path==='en/index.html'||path==='fr/index.html';
      const replacements={'interbad-brugge-6-thumb.webp':'interbad-brugge-11.webp','kortemark-2-thumb.webp':'kortemark-6.webp','abattoir-molenbeek-3-thumb.webp':'abattoir-molenbeek-3.webp','aquafin-gent-6-thumb.webp':'aquafin-gent-2.webp'};
      let value=oldSource;
      if(home&&$(el).hasClass('hero-background'))value=oldSource.replace('aquafin-gent-4.webp','aquafin-gent-6.webp');
      else if(home&&$(el).closest('.home-projects').length){for(const [from,to] of Object.entries(replacements))value=value.replace(from,to);}
      fields[id]={type:'image',label:'Foto',value,...(value!==oldSource?{legacyValue:oldSource}:{}),alt:$(el).attr('alt')??'',area:'Foto’s'};$(el).attr('data-cms',id);});
    $('head').append('<link rel="stylesheet" href="/assets/cms-gallery.css?v=2">');
    $('meta[name="description"]').each((_,el)=>$(el).attr('content',rewriteCopy($(el).attr('content')||'')));
    $('body').attr('data-cms-page',path).append('<script src="/assets/analytics.js" defer></script>');
    enhancePresentation($,{path,lang:prefix.slice(0,2)||'nl'});
    enhancePhotoStory($,{path,lang:prefix.slice(0,2)||'nl'});
    enhanceFirePresentation($,{path,lang:prefix.slice(0,2)||'nl'});
    enhanceHomeLayout($);
    applySiteDesign($, prefix.slice(0, 2) || 'nl', fields);
    addIeperProjectCard($, prefix.slice(0, 2) || 'nl', fields);
    applyHoverEffects($);
    $('.service-row').each((_,row)=>{
      const image=$(row).find('.service-visual img,.service-catalog-photo img').first();
      const slug=$(row).attr('href')?.match(/(?:^|\/)([a-z-]+)\.html$/)?.[1];
      if(!image.length||image.attr('data-cms')||!slug)return;
      const id='service-photo-'+slug;
      fields[id]={type:'image',label:'Dienstfoto',value:image.attr('src'),alt:image.attr('alt')??'',area:'Foto’s'};
      image.attr('data-cms',id);
    });
    const blocks=[];
    const blockCounts=new Map();
    $('main > section:not([hidden],.hero,.page-head,.detail-head,.cta)').each((_,el)=>{
      const section=$(el);
      const key=(section.attr('class')??'').match(/[a-z][a-z0-9-]*/i)?.[0]??'section';
      const count=(blockCounts.get(key)??0)+1;
      blockCounts.set(key,count);
      const id=key+'-'+count;
      const heading=section.find('h2,h3').first().clone();
      heading.find('br').replaceWith(' ');
      const title=heading.text().trim()||section.attr('aria-label')||('Sectie '+(blocks.length+1));
      section.attr('data-cms-block',id);
      blocks.push({id,title});
    });
    const clean=publicPath(path);
    $('a[href],link[rel="alternate"][href]').each((_,element)=>{
      const link=$(element);
      const href=link.attr('href');
      if(!href||href.startsWith('#'))return;
      let url;
      try{url=new URL(href,siteOrigin+'/'+path);}catch{return;}
      const destination=url.pathname.slice(1);
      if(url.origin!==siteOrigin||!publicFiles.has(destination))return;
      const origin=link.is('link')?siteOrigin:'';
      link.attr('href',origin+publicPath(destination)+url.search+url.hash);
    });
    $('head link[rel="canonical"]').remove();
    $('head').append($('<link rel="canonical">').attr('href',siteOrigin+clean));
    $('script[src$="site-r8.js"]').each((_,el)=>$(el).attr('src',$(el).attr('src')+'?v=2'));
    templates[path]={path,publicPath:clean,blocks,title:$('title').text().split('|')[0].trim(),lang:prefix.slice(0,2)||'nl',html:$.html(),fields};
    const target='/.netlify/functions/page?page='+path;
    redirects.push('/'+path+' '+clean+' 301!');
    redirects.push(clean+' '+target+' 200!');
    if(clean.endsWith('/')&&clean!=='/')redirects.push(clean.slice(0,-1)+' '+target+' 200!');
    else if(!clean.endsWith('/'))redirects.push(clean+'/'+' '+target+' 200!');
  }
}
await writeFile('server/templates.json',JSON.stringify(templates));
await writeFile('public/_redirects',redirects.join('\n')+'\n');
await buildIcons();
console.log(`${Object.keys(templates).length} pagina’s voorbereid voor beheer.`);
