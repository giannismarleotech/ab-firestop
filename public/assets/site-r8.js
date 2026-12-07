const menu=document.querySelector('.menu'),nav=document.querySelector('#navigation');
function closeMenu(){menu?.setAttribute('aria-expanded','false');nav?.classList.remove('open')}
menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav?.classList.toggle('open',open)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();menu?.focus()}});
nav?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('click',e=>{if(!e.target.closest('header'))closeMenu()});
matchMedia('(max-width:1100px)').addEventListener('change',closeMenu);
const current=location.pathname.replace(/\/$/,'');
document.querySelectorAll('#navigation > a:not(.button)').forEach(link=>{
  if(new URL(link.href).pathname.replace(/\/$/,'')===current)link.setAttribute('aria-current','page');
});
const viewer=document.querySelector('#viewer');document.querySelectorAll('[data-image]').forEach(b=>b.addEventListener('click',()=>{viewer.querySelector('img').src=b.dataset.image;viewer.showModal()}));viewer?.querySelector('.close').addEventListener('click',()=>viewer.close());viewer?.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});const lang=document.documentElement.lang;
const formCopy={nl:['Projectaanvraag','Naam','Bedrijf','E-mail','Onderwerp','Uw e-mailprogramma wordt geopend. Opent er niets? Mail dan rechtstreeks naar info@abfirestop.be.'],en:['Project enquiry','Name','Company','Email','Subject','Your email application is opening. If nothing happens, email info@abfirestop.be directly.'],fr:['Demande de projet','Nom','Entreprise','E-mail','Objet','Votre logiciel de messagerie va s’ouvrir. Si rien ne se passe, écrivez directement à info@abfirestop.be.']}[lang]||[];
document.querySelector('#aanvraag')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);const subject=formCopy[0]+' — '+f.get('dienst');const body=[formCopy[1]+': '+f.get('naam'),formCopy[2]+': '+f.get('bedrijf'),formCopy[3]+': '+f.get('email'),formCopy[4]+': '+f.get('dienst'),' ',f.get('bericht')].join('\n');location.href='mailto:info@abfirestop.be?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);document.querySelector('#form-status').textContent=formCopy[5]});
