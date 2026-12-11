import { load } from 'cheerio';
import { publicPath } from './public-path.mjs';
export function render(template,content,previewOrigin){
  const $=load(template.html);
  for(const [id,field] of Object.entries(template.fields)){
    const node=$(`[data-cms="${id}"]`);const saved=content.values[id];const value=saved===field.legacyValue?field.value:(saved??field.value);
    if(field.type==='image'){
      node.attr('src',value).attr('alt',content.values[id+'-alt']??field.alt);
      if(value!==field.value){
        node.removeAttr('srcset');
        node.closest('picture').find('source').remove();
        node.closest('.photo-button[data-image]').attr('data-image',value);
      }
      $(`[data-cms-photo-of="${id}"]`).attr('src',value);
    }else node.text(value);
  }
  const blocks=$('main > [data-cms-block]').toArray();
  const byId=new Map(blocks.map(el=>[$(el).attr('data-cms-block'),el]));
  const hidden=new Set(content.layout?.hidden);
  for(const [id,el] of byId)if(hidden.has(id))$(el).attr('hidden','');
  if(content.layout?.order?.length){
    const sequence=[...new Set([...content.layout.order,...byId.keys()])].filter(id=>byId.has(id));
    const slots=blocks.map(el=>{
      const slot=$('<!--section-->');$(el).before(slot);$(el).remove();return slot;
    });
    slots.forEach((slot,index)=>slot.replaceWith(byId.get(sequence[index])));
  }
  if(content.extras.length){
    const section=$('<section class="cms-gallery wrap" aria-label="Projectfoto’s"></section>');
    for(const photo of content.extras){const figure=$('<figure></figure>');figure.append($('<img loading="lazy">').attr('src',photo.src).attr('alt',photo.alt));if(photo.alt)figure.append($('<figcaption></figcaption>').text(photo.alt));section.append(figure);}
    $('main').append(section);
  }
  $('base').remove();
  const path=template.publicPath??publicPath(template.path);
  $('head').prepend($('<base>').attr('href',previewOrigin?new URL(path,previewOrigin).href:path));
  if(previewOrigin){
    $('script').remove();
    $('body').addClass('cms-edit-canvas');
    $('head').append('<link rel="stylesheet" href="/admin/canvas.css?v=2">');
  }
  return $.html();
}
