const $=s=>document.querySelector(s);
const state={csrf:'',pages:[],photos:[],editor:null,dirty:false,view:'overview',request:0};
const date=value=>value?new Intl.DateTimeFormat('nl-BE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Brussels'}).format(new Date(value)):'Originele website';
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(label,fn,cls)=>{const b=node('button',label,cls);b.type='button';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(showError));return b;};
function notice(message,error=false){$('#notice').textContent=message;$('#notice').className=error?'error':'';}
function showError(e){notice(e.message||'Er is iets misgelopen.',true);}
async function api(action,data,query={}){
  const options={credentials:'same-origin',headers:{}};
  if(data!==undefined){options.method='POST';options.headers['x-csrf-token']=state.csrf;if(data instanceof FormData)options.body=data;else{options.headers['content-type']='application/json';options.body=JSON.stringify(data);}}
  const response=await fetch('/.netlify/functions/api?'+new URLSearchParams({action,...query}),options);
  let result;try{result=await response.json();}catch{throw Error('De beheerbackend is nog niet bereikbaar. Controleer of de Netlify Functions mee zijn gepubliceerd.');}
  if(!response.ok){if(response.status===401&&action!=='login'){showLogin();}throw Error(result.error||'De aanvraag is mislukt.');}
  return result;
}
function showLogin(){if($('#photo-picker').open)$('#photo-picker').close();state.request++;state.editor=null;state.dirty=false;$('#app').hidden=true;$('#login').hidden=false;$('#loading').hidden=true;}
function showApp(session){state.csrf=session.csrf;$('#account').textContent=session.email;$('#login').hidden=true;$('#loading').hidden=true;$('#app').hidden=false;}
function heading(title,description){const h=node('div',undefined,'heading'),text=node('div');text.append(node('p','AB FIRESTOP','eyebrow'),node('h1',title),node('p',description));h.append(text);$('#content').append(h);return h;}
async function navigate(view){
  if(state.editor?.busy)return;
  if(state.dirty&&!confirm('Je hebt wijzigingen die nog niet zijn opgeslagen. Wil je deze pagina verlaten?'))return;
  state.request++;state.dirty=false;state.editor=null;state.view=view;notice('');$('#app').classList.remove('editing');$('#content').replaceChildren();
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  if(view==='overview')await overview();if(view==='pages')await pages();if(view==='photos')await photos();if(view==='history')await history();
}
async function loadPages(){state.pages=await api('pages');return state.pages;}
async function overview(){
  const intro=heading('Websitebeheer','Bewerk je website, beheer je foto’s en volg het bezoek.');
  intro.append(button('Homepage bewerken',()=>editPage('index.html'),'primary'));
  const request=state.request;
  const [pages,stats]=await Promise.all([loadPages(),api('stats')]);
  if(request!==state.request)return;
  const total=stats.days.reduce((n,d)=>n+d.total,0),today=stats.days.at(-1).total;
  const cards=node('div',undefined,'cards');
  for(const [label,value,caption] of [['PAGINAWEERGAVEN',total,'Laatste 30 dagen'],['VANDAAG',today,'Paginaweergaven · UTC'],['PAGINA’S',pages.length,'Nederlands, Frans en Engels']]){const card=node('div',undefined,'card');card.append(node('span',label,'eyebrow'),node('div',String(value),'number'),node('p',caption));cards.append(card);}
  $('#content').append(cards);
  const grid=node('div',undefined,'grid-two'),panel=node('section',undefined,'panel');panel.append(node('h3','Bezoek aan de website'));
  if(!total)panel.append(node('p','Nog geen paginaweergaven geregistreerd. De telling start zodra deze versie online staat.','empty'));
  else{
    const chart=node('div',undefined,'chart'),max=Math.max(...stats.days.map(d=>d.total),1);
    for(const day of stats.days){const col=node('div'),meter=document.createElement('meter');meter.min=0;meter.max=max;meter.value=day.total;meter.setAttribute('aria-label',day.date+': '+day.total+' paginaweergaven');meter.title=day.date+': '+day.total;col.append(meter);chart.append(col);}panel.append(chart);
    const labels=node('div',undefined,'chart-labels');labels.append(node('span',stats.days[0].date),node('span',stats.days.at(-1).date));panel.append(labels);
  }
  panel.append(node('p','Dit zijn paginaweergaven, geen unieke bezoekers. Zonder trackingcookies; geen IP-adressen in de bezoekcijfers. Adblockers kunnen de telling beperken.','help'));
  const recent=node('section',undefined,'panel');recent.append(node('h3','Laatst gewijzigd'));
  const changes=pages.filter(p=>p.updatedAt).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,5);
  if(!changes.length)recent.append(node('p','Je eerste opgeslagen wijziging verschijnt hier.','empty'));
  for(const p of changes){const row=node('div',undefined,'row'),info=node('div');info.append(node('strong',p.title),node('p',p.lang.toUpperCase()+' · '+date(p.updatedAt)));row.append(info,button('Bewerken',()=>editPage(p.path)));recent.append(row);}
  grid.append(panel,recent);$('#content').append(grid);
  const popular=node('section',undefined,'panel');popular.append(node('h3','Meest bekeken pagina’s'));
  const counts={};for(const day of stats.days)for(const [p,n]of Object.entries(day.pages))counts[p]=(counts[p]??0)+n;
  for(const [path,count]of Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8)){const row=node('div',undefined,'row');row.append(node('span',pages.find(p=>p.path===path)?.title??path),node('strong',String(count)));popular.append(row);}
  if(!Object.keys(counts).length)popular.append(node('p','Nog geen gegevens.','muted'));$('#content').append(popular);
}
async function pages(){
  heading('Visuele editor','Kies een pagina en taal om tekst, foto’s en secties te bewerken.');
  const filters=node('div',undefined,'filters'),search=node('input'),select=node('select');search.type='search';search.placeholder='Zoek een pagina…';search.setAttribute('aria-label','Pagina zoeken');
  for(const [v,t]of [['nl','Nederlands'],['fr','Français'],['en','English']]){const o=node('option',t);o.value=v;select.append(o);}select.setAttribute('aria-label','Taal');filters.append(search,select);
  const list=node('div',undefined,'page-list');$('#content').append(filters,list);await loadPages();
  const draw=()=>{list.replaceChildren();for(const p of state.pages.filter(p=>p.lang===select.value&&p.title.toLowerCase().includes(search.value.toLowerCase()))){const row=node('div',undefined,'page-row'),info=node('div');info.append(node('strong',p.title),node('p','Laatst opgeslagen: '+date(p.updatedAt)));row.append(info,button('Bewerken',()=>editPage(p.path)));list.append(row);}if(!list.children.length)list.append(node('p','Geen pagina’s gevonden.','empty'));};
  search.oninput=draw;select.onchange=draw;draw();
}
function labeled(label, control){
  const element=node('label',label);
  element.append(control);
  return element;
}

async function editPage(path){
  if(state.editor?.busy)return;
  if(state.dirty&&!confirm('Deze pagina heeft niet-opgeslagen wijzigingen. Wil je verdergaan?'))return;
  const request=++state.request;
  if(!state.pages.length)await loadPages();
  const page=await api('page',undefined,{page:path});
  if(request!==state.request)return;
  const editor=state.editor={page,busy:false};
  const {content,fields}=page;
  const blocks=page.blocks??[];
  const layout=content.layout??={order:[],hidden:[]};
  const byId=new Map(blocks.map(block=>[block.id,block]));
  const title=state.pages.find(item=>item.path===path)?.title??path;
  state.dirty=false;
  notice('');
  $('#app').classList.add('editing');

  const wrapper=node('section',undefined,'visual-editor');
  const toolbar=node('header',undefined,'visual-toolbar');
  const pages=node('select');
  pages.setAttribute('aria-label','Pagina kiezen');
  for(const [language,label] of [['nl','Nederlands'],['fr','Français'],['en','English']]){
    const group=node('optgroup');group.label=label;
    for(const item of state.pages.filter(item=>item.lang===language)){
      const option=node('option',item.title+' · '+item.path);option.value=item.path;group.append(option);
    }
    pages.append(group);
  }
  pages.value=path;
  pages.onchange=()=>{
    const next=pages.value;pages.value=path;
    editPage(next).catch(showError);
  };
  const status=node('span','','save-state');
  status.setAttribute('aria-live','polite');
  const publish=button('Online publiceren',()=>commit('save'),'primary');
  toolbar.append(button('Dashboard',()=>navigate('pages'),'editor-back'),pages,status,publish);
  const info=node('header',undefined,'visual-title');
  info.append(node('h1',title));
  const controls=node('div',undefined,'viewport-switch');
  const viewportButtons=[];
  for(const [name,mode] of [['Desktop','desktop'],['Mobiel','mobile']]){
    const choice=button(name,()=>{
      frameBox.dataset.viewport=mode;
      viewportButtons.forEach(item=>item.setAttribute('aria-pressed',String(item===choice)));
    });
    choice.setAttribute('aria-pressed',String(mode==='desktop'));
    viewportButtons.push(choice);controls.append(choice);
  }
  const link=node('a','Live website','editor-live-link');link.href=new URL(path,location.origin+'/').href;link.target='_blank';link.rel='noopener';
  controls.append(link);info.append(controls);

  const grid=node('div',undefined,'visual-grid');
  const inspector=node('aside',undefined,'visual-inspector');inspector.setAttribute('aria-label','Pagina-instellingen');
  const tabs=node('div',undefined,'inspector-tabs'),panel=node('div',undefined,'inspector-panel');
  const frameBox=node('div',undefined,'visual-stage');
  frameBox.dataset.viewport='desktop';
  const frame=node('iframe');frame.title='Klikbare preview van '+title;frame.setAttribute('sandbox','allow-same-origin');frame.hidden=true;
  const loading=node('div','Voorbeeld laden…','preview-loading');
  frameBox.append(frame,loading);
  inspector.append(tabs,panel);grid.append(inspector,frameBox);wrapper.append(toolbar,info,grid);
  $('#content').replaceChildren(wrapper);
  window.scrollTo({top:0,behavior:'instant'});

  let canvas,selected,selectedBlock,activeTab='content';
  const tabButtons=[];
  for(const [key,label] of [['content','Inhoud'],['layout','Secties'],['extras','Foto’s'],['history','Versies']]){
    const tab=button(label,()=>switchTab(key));
    tabButtons.push([key,tab]);tabs.append(tab);
  }
  function switchTab(key){
    activeTab=key;
    tabButtons.forEach(([id,tab])=>tab.setAttribute('aria-pressed',String(id===key)));
    if(key==='content')drawFields();
    if(key==='layout')drawBlocks();
    if(key==='extras')drawExtras();
    if(key==='history')drawHistory();
  }
  function updateStatus(){
    status.textContent=state.dirty?'Wijzigingen nog niet online':page.updatedAt?'Gepubliceerd · '+date(page.updatedAt):'Originele versie';
    publish.disabled=!state.dirty||editor.busy;
  }
  function changed(){
    state.dirty=true;
    updateStatus();
    notice('');
  }
  function fieldValue(id){
    const value=content.values[id], field=fields[id];
    return value===field.legacyValue?field.value:(value??field.value);
  }
  function fieldName(id){
    const field=fields[id];
    if(field.type==='image')return field.alt||field.label;
    return field.value.trim().slice(0,90)||field.label;
  }
  function fieldElement(id){return canvas?.querySelector('[data-cms="'+CSS.escape(id)+'"]');}
  function selectField(id,fromCanvas=false){
    if(editor.busy||!Object.hasOwn(fields,id))return;
    selected=id;
    canvas?.querySelector('.cms-selected')?.classList.remove('cms-selected');
    const element=fieldElement(id);
    element?.classList.add('cms-selected');
    if(!fromCanvas)element?.scrollIntoView({block:'center',behavior:'instant'});
    switchTab('content');
    if(fromCanvas)panel.querySelector('textarea,input,button')?.focus({preventScroll:!matchMedia('(max-width:760px)').matches});
  }
  function drawFields(){
    panel.replaceChildren();
    const select=node('select');
    select.append(node('option','Kies een element'));
    select.firstChild.value='';
    const groups=new Map();
    for(const [key,field] of Object.entries(fields)){
      if(fieldElement(key)?.closest('[hidden]')&&key!==selected)continue;
      if(!groups.has(field.area)){
        const group=node('optgroup');group.label=field.area;groups.set(field.area,group);select.append(group);
      }
      const option=node('option',fieldName(key));option.value=key;groups.get(field.area).append(option);
    }
    select.value=selected??'';
    select.onchange=()=>{if(select.value)selectField(select.value);};
    panel.append(labeled('Element',select));
    if(!selected){
      panel.append(node('p','Klik in de pagina op de tekst of foto die je wilt aanpassen. Je kunt ook hierboven een element kiezen.','help editor-tip'));
      return;
    }
    const field=fields[selected], id=selected, element=fieldElement(id);
    const refresh=()=>{
      if(!element)return;
      if(field.type==='text')element.textContent=fieldValue(id);
      else{
        element.src=fieldValue(id);
        element.alt=content.values[id+'-alt']??field.alt;
        canvas.querySelectorAll('[data-cms-photo-of="'+CSS.escape(id)+'"]').forEach(image=>{image.src=fieldValue(id);});
        element.removeAttribute('srcset');
        element.closest('picture')?.querySelectorAll('source').forEach(item=>item.remove());
      }
    };
    if(field.type==='text'){
      const input=node('textarea');input.rows=7;input.maxLength=12000;input.value=fieldValue(id);
      input.oninput=()=>{content.values[id]=input.value;refresh();changed();};
      panel.append(labeled('Tekst',input));
    }else{
      const img=node('img',undefined,'inspector-image');
      img.src=new URL(fieldValue(id),new URL(path,location.origin+'/')).href;img.alt='';
      const alt=node('input');alt.maxLength=400;alt.value=content.values[id+'-alt']??field.alt;
      alt.oninput=()=>{content.values[id+'-alt']=alt.value;if(element)element.alt=alt.value;changed();};
      panel.append(img,button('Foto vervangen',()=>pickPhoto(photo=>{
        if(state.editor!==editor)return;
        content.values[id]=photo.src;img.src=photo.src;refresh();changed();
      })),labeled('Fotobeschrijving',alt));
    }
    panel.append(button('Origineel herstellen',()=>{
      delete content.values[id];
      if(field.type==='image')delete content.values[id+'-alt'];
      refresh();changed();drawFields();
    },'reset-field'));
  }
  function blockOrder(){return [...new Set([...layout.order,...byId.keys()])].filter(id=>byId.has(id));}
  function drawBlocks(){
    panel.replaceChildren(node('p','Verplaats of verberg secties op deze pagina.','help'));
    const order=blockOrder();
    if(!order.length)panel.append(node('p','Deze pagina heeft geen verplaatsbare secties.','help'));
    for(const [index,id] of order.entries()){
      const block=byId.get(id);
      const item=node('div',undefined,'block-item');
      const focus=button(block.title,()=>{
        canvas?.querySelector('.cms-selected-block')?.classList.remove('cms-selected-block');
        selectedBlock=id;
        const section=canvas?.querySelector('[data-cms-block="'+CSS.escape(id)+'"]');
        section?.classList.add('cms-selected-block');
        section?.scrollIntoView({block:'start',behavior:'instant'});
        drawBlocks();
      },'block-name');
      focus.setAttribute('aria-pressed',String(selectedBlock===id));
      const actions=node('div',undefined,'block-actions');
      for(const [direction,text,label] of [[-1,'↑','Omhoog'],[1,'↓','Omlaag']]){
        const move=button(text,()=>{
          [order[index],order[index+direction]]=[order[index+direction],order[index]];
          layout.order=order;
          applyLayout();changed();drawBlocks();
          panel.querySelector('[data-block-id="'+CSS.escape(id)+'"] .block-name')?.focus();
        });
        move.setAttribute('aria-label',block.title+' '+label.toLowerCase());
        move.disabled=!order[index+direction];
        actions.append(move);
      }
      const hidden=layout.hidden.includes(id);
      actions.append(button(hidden?'Tonen':'Verbergen',()=>{
        layout.hidden=hidden?layout.hidden.filter(item=>item!==id):[...layout.hidden,id];
        applyLayout();changed();drawBlocks();
        panel.querySelector('[data-block-id="'+CSS.escape(id)+'"] .block-actions button:last-child')?.focus();
      }));
      item.dataset.blockId=id;item.append(focus,actions);panel.append(item);
    }
  }
  function applyLayout(){
    if(!canvas)return;
    const sections=[...canvas.querySelectorAll('main > [data-cms-block]')];
    const elements=new Map(sections.map(item=>[item.dataset.cmsBlock,item]));
    const slots=sections.map(item=>{const slot=canvas.createComment('section');item.replaceWith(slot);return slot;});
    blockOrder().forEach((id,index)=>{
      const section=elements.get(id);
      if(!section)return;
      section.hidden=layout.hidden.includes(id);
      slots[index]?.replaceWith(section);
    });
  }
  function updateGallery(){
    const main=canvas?.querySelector('main');
    if(!main)return;
    main.querySelector(':scope > .cms-gallery')?.remove();
    if(!content.extras.length)return;
    const section=node('section',undefined,'cms-gallery wrap');
    section.setAttribute('aria-label','Projectfoto’s');
    for(const photo of content.extras){
      const figure=node('figure'),img=node('img');img.src=photo.src;img.alt=photo.alt;
      figure.append(img);
      if(photo.alt)figure.append(node('figcaption',photo.alt));
      section.append(figure);
    }
    main.append(section);
  }
  function drawExtras(){
    panel.replaceChildren(node('p','Voeg foto’s toe aan de galerij onderaan deze pagina.','help'));
    panel.append(button('Foto toevoegen',()=>pickPhoto(photo=>{
      if(content.extras.length>=40)throw Error('Maximaal 40 extra foto’s per pagina.');
      content.extras.push({src:photo.src,alt:''});changed();updateGallery();drawExtras();
    })));
    content.extras.forEach((photo,index)=>{
      const item=node('div',undefined,'extra-item'),img=node('img',undefined,'inspector-image');img.src=photo.src;img.alt='';
      const alt=node('input');alt.value=photo.alt;alt.maxLength=400;
      alt.oninput=()=>{photo.alt=alt.value;changed();updateGallery();};
      item.append(img,labeled('Fotobeschrijving',alt),button('Verwijderen',()=>{
        content.extras.splice(index,1);changed();updateGallery();drawExtras();
      }));panel.append(item);
    });
  }
  function drawHistory(){
    panel.replaceChildren();
    if(!page.history.length)panel.append(node('p','Er zijn nog geen eerdere versies.','help'));
    for(const revision of page.history){
      const row=node('div',undefined,'revision');
      row.append(node('strong',date(revision.at)),button('Terugzetten',()=>{
        const message=state.dirty?'Deze versie online zetten? Je niet-opgeslagen wijzigingen gaan verloren.':'Deze eerdere versie online zetten?';
        if(confirm(message))return commit('restore',revision.id);
      }));
      panel.append(row);
    }
  }
  async function commit(action,id){
    if(editor.busy)return;
    editor.busy=true;
    grid.inert=true;pages.disabled=true;toolbar.querySelector('.editor-back').disabled=true;
    updateStatus();
    try{
      const result=await api(action,{page:path,etag:page.etag,...(action==='save'?{content}:{id})});
      if(state.editor!==editor)return;
      page.etag=result.etag;page.updatedAt=result.updatedAt;state.dirty=false;
      notice('Online gepubliceerd op '+date(result.updatedAt)+'.');
      try{
        if(action==='restore'){
          content.values=result.content.values;content.extras=result.content.extras;
          Object.assign(layout,result.content.layout);
          await loadPreview();
        }
        const fresh=await api('page',undefined,{page:path});
        if(state.editor!==editor)return;
        page.history=fresh.history;
        if(activeTab==='history')drawHistory();
      }catch(error){
        notice('Gepubliceerd. Het bijwerken van het dashboard is mislukt: '+error.message,true);
      }
    }finally{
      editor.busy=false;grid.inert=false;pages.disabled=false;toolbar.querySelector('.editor-back').disabled=false;
      updateStatus();
    }
  }
  async function loadPreview(){
    const result=await api('preview',{page:path,content});
    if(state.editor!==editor)return;
    frame.srcdoc=result.html;
  }
  frame.onload=()=>{
    if(!frame.srcdoc||state.editor!==editor)return;
    canvas=frame.contentDocument;
    if(!canvas?.querySelector('main'))return;
    frame.hidden=false;loading.hidden=true;
    canvas.addEventListener('submit',event=>event.preventDefault(),true);
    canvas.addEventListener('click',event=>{
      const target=event.target;
      const menu=target.closest('header .menu');
      if(menu){
        event.preventDefault();
        const open=menu.getAttribute('aria-expanded')!=='true';
        menu.setAttribute('aria-expanded',String(open));
        canvas.getElementById(menu.getAttribute('aria-controls'))?.classList.toggle('open',open);
        return;
      }
      if(target.closest('a,button'))event.preventDefault();
      const item=target.closest('[data-cms],[data-cms-photo-of]')??target.closest('h1,h2,h3,h4,p,a,figure')?.querySelector('[data-cms]');
      if(item)selectField(item.dataset.cms??item.dataset.cmsPhotoOf,true);
    },true);
    if(selected)fieldElement(selected)?.classList.add('cms-selected');
    switchTab(activeTab);
  };

  switchTab('content');updateStatus();
  try{await loadPreview();}
  catch(error){
    loading.replaceChildren(node('p',error.message),button('Opnieuw laden',loadPreview));
    showError(error);
  }
}

const photoLimit=3.5*1024*1024;
const photoAccept='.jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp,image/heic,image/heif';

async function openPhoto(file){
  if(typeof createImageBitmap==='function'){
    try{return await createImageBitmap(file);}catch{}
  }
  const url=URL.createObjectURL(file);
  const image=node('img');
  try{
    await new Promise((resolve,reject)=>{
      image.onload=resolve;image.onerror=reject;image.src=url;
    });
    return image;
  }finally{URL.revokeObjectURL(url);}
}

async function preparePhoto(file){
  let image;
  try{image=await openPhoto(file);}
  catch{
    if(file.size<=photoLimit)return file;
    throw Error('Deze foto is te groot om rechtstreeks te uploaden en je browser kan ze niet verkleinen. Sla ze op als JPG en probeer opnieuw.');
  }
  try{
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('2d');
    for(const [edge,quality] of [[2400,.86],[1800,.8],[1200,.74]]){
      const size=Math.min(1,edge/Math.max(image.width,image.height));
      canvas.width=Math.max(1,Math.round(image.width*size));
      canvas.height=Math.max(1,Math.round(image.height*size));
      context.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
      if(blob?.size&&blob.size<=photoLimit)return blob;
    }
  }finally{image.close?.();}
  if(file.size<=photoLimit)return file;
  throw Error('Deze foto kon niet genoeg worden verkleind. Kies een kleinere versie.');
}

async function upload(file){
  if(!file)throw Error('Kies eerst een foto.');
  if(!/\.(?:jpe?g|png|webp|heic|heif)$/i.test(file.name)&&
     !/^image\/(?:jpeg|png|webp|heic|heif)(?:-sequence)?$/i.test(file.type)){
    throw Error('Kies een JPG, PNG, WebP of HEIC.');
  }
  if(file.size>35*1024*1024)throw Error('Kies een origineel van maximaal 35 MB.');
  const photo=await preparePhoto(file);
  const filename=photo===file?file.name:file.name.replace(/(?:\.[^.]+)?$/,photo.type==='image/webp'?'.webp':'.png');
  const form=new FormData();form.append('image',photo,filename);
  return api('upload',form);
}

function uploadZone(onDone){
  const zone=node('div',undefined,'upload-zone'),label=node('label','Nieuwe foto uploaden'),input=node('input');
  input.type='file';input.accept=photoAccept;label.append(input);
  const status=node('p','', 'upload-status');status.setAttribute('role','status');
  const submit=button('Uploaden',async()=>{
    submit.disabled=true;input.disabled=true;
    status.classList.remove('upload-error');status.textContent='Foto verwerken en uploaden…';
    try{
      const result=await upload(input.files[0]);
      input.value='';
      status.textContent='Foto toegevoegd aan de bibliotheek.';
      await onDone(result);
    }catch(error){
      status.classList.add('upload-error');status.textContent=error.message;
    }finally{input.disabled=false;submit.disabled=!input.files.length;}
  });
  input.onchange=()=>{submit.disabled=!input.files.length;status.textContent='';};
  submit.disabled=true;
  zone.append(label,node('p','JPG, PNG, WebP of HEIC. Grote foto’s worden waar mogelijk automatisch verkleind.'),submit,status);
  return zone;
}

function photoList(grid,onPick){
  return async()=>{
    grid.replaceChildren(node('p','Foto’s laden…','empty'));
    try{
      state.photos=await api('media');
      grid.replaceChildren();
      if(!state.photos.length)grid.append(node('p','Er zijn nog geen foto’s geüpload.','empty'));
      for(const photo of state.photos){
        const name=photo.name||'Geüploade foto';
        const img=node('img');img.src=photo.src;img.loading='lazy';
        if(onPick){
          const item=button('',()=>onPick(photo),'photo-choice');
          item.append(img,node('span',name));img.alt='';item.title=name;grid.append(item);
        }else{
          const item=node('div',undefined,'photo-card'),details=node('div');
          img.alt=name;details.append(node('p',name),node('span',date(photo.at),'help'));item.append(img,details);grid.append(item);
        }
      }
    }catch(error){
      grid.replaceChildren(node('p',error.message,'upload-error'),button('Opnieuw laden',photoList(grid,onPick)));
    }
  };
}

async function photos(){
  heading('Fotobibliotheek','Upload nieuwe foto’s en gebruik ze op een of meerdere pagina’s. De oorspronkelijke websitefoto’s kun je vervangen via de pagina-editor.');
  const grid=node('div',undefined,'photo-grid');
  const draw=photoList(grid);
  $('#content').append(uploadZone(draw),grid);
  await draw();
}

async function pickPhoto(onPick){
  const dialog=$('#photo-picker'),grid=$('#picker-grid');
  if(dialog.open)return;
  const list=node('div',undefined,'photo-grid');
  const select=photo=>{
    if(!dialog.open||!grid.contains(list))return;
    onPick(photo);dialog.close();
  };
  grid.replaceChildren(uploadZone(select),list);
  dialog.showModal();
  await photoList(list,select)();
}
async function history(){
  heading('Wijzigingsgeschiedenis','Bekijk wanneer een pagina is aangepast. Open een pagina om eerdere versies terug te zetten.');
  await loadPages();const pages=state.pages.filter(p=>p.updatedAt).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));const panel=node('div',undefined,'panel');
  if(!pages.length)panel.append(node('p','Er zijn nog geen wijzigingen opgeslagen.','empty'));
  for(const page of pages){const row=node('div',undefined,'row'),info=node('div');info.append(node('strong',page.title+' · '+page.lang.toUpperCase()),node('p',date(page.updatedAt)));row.append(info,button('Versies bekijken',()=>editPage(page.path)));panel.append(row);}$('#content').append(panel);
}
$('#login-form').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;$('#login-error').textContent='';try{const session=await api('login',{email:$('#email').value,password:$('#password').value});$('#password').value='';showApp(session);await navigate('overview').catch(showError);}catch(error){$('#login-error').textContent=error.message;}finally{b.disabled=false;}});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>navigate(b.dataset.view).catch(showError));
$('#logout').onclick=async()=>{if(state.editor?.busy)return;if(state.dirty&&!confirm('Afmelden zonder je wijzigingen op te slaan?'))return;try{await api('logout',{});showLogin();}catch(e){showError(e);}};
$('#close-picker').onclick=()=>$('#photo-picker').close();
window.addEventListener('beforeunload',e=>{if(state.dirty){e.preventDefault();e.returnValue='';}});
(async()=>{
  let session;
  try{session=await api('session');}
  catch(error){
    showLogin();
    if(!error.message.includes('Meld je aan')&&!error.message.includes('sessie'))$('#login-error').textContent=error.message;
    return;
  }
  showApp(session);
  await navigate('overview').catch(showError);
})();
