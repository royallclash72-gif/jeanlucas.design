(()=>{
  const optOutKey='src4mp05-analytics-optout';
  const idKey='src4mp05-analytics-id';
  const sourceKey='src4mp05-analytics-source';
  let storage;
  try{
    storage=localStorage;
    const toggle=document.getElementById('analytics-optout');
    if(toggle){
      toggle.checked=storage.getItem(optOutKey)==='1';
      toggle.addEventListener('change',()=>{
        if(toggle.checked){storage.setItem(optOutKey,'1');storage.removeItem(idKey);sessionStorage.removeItem(sourceKey);}
        else storage.removeItem(optOutKey);
      });
    }
    if(storage.getItem(optOutKey)==='1'||navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
  }catch{return;}
  if(!['jeanlucas.online','www.jeanlucas.online','jeanlucasdesign.vercel.app'].includes(location.hostname))return;
  if(!crypto.randomUUID)return;
  let visitor;
  try{
    const current=JSON.parse(storage.getItem(idKey)||'null');
    visitor=current&&current.expires>Date.now()&&current.id?current.id:crypto.randomUUID();
    if(!current||visitor!==current.id)storage.setItem(idKey,JSON.stringify({id:visitor,expires:Date.now()+30*86400000}));
  }catch{return;}
  let source='direct';
  try{
    const ref=document.referrer?new URL(document.referrer):null;
    if(ref&&ref.hostname!==location.hostname)source=ref.hostname.replace(/^www\./,'');
    else source=sessionStorage.getItem(sourceKey)||'direct';
    sessionStorage.setItem(sourceKey,source);
  }catch{}
  function record(kind,extra={}){
    if(storage.getItem(optOutKey)==='1')return;
    const data=JSON.stringify({action:'event',id:crypto.randomUUID(),visitor_id:visitor,kind,path:location.pathname,source,...extra});
    if(navigator.sendBeacon&&navigator.sendBeacon('/api/analytics',new Blob([data],{type:'application/json'})))return;
    fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:data,keepalive:true}).catch(()=>{});
  }
  record('pageview');
  function pulse(){
    if(document.visibilityState!=='visible'||storage.getItem(optOutKey)==='1')return;
    fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({action:'presence',visitor_id:visitor,path:location.pathname})}).catch(()=>{});
  }
  pulse();setInterval(pulse,120000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pulse();});
  const addons=new Set();
  function discover(root){
    for(const link of root.querySelectorAll('article.card[data-tipo] h3 a[href]')){
      const url=new URL(link.getAttribute('href'),location.origin+'/');
      const match=/^\/src4mp05-site\/([a-z0-9-]+)\.html$/.exec(url.pathname);
      if(match)addons.add(match[1]);
    }
  }
  discover(document);
  if(!addons.size)fetch('/').then(r=>r.text()).then(html=>discover(new DOMParser().parseFromString(html,'text/html'))).catch(()=>{});
  function track(event){
    if(event.type==='auxclick'&&event.button!==1)return;
    const a=event.target.closest?.('a[href]');if(!a)return;
    let url;try{url=new URL(a.href,location.href)}catch{return;}
    if(url.origin!==location.origin)return;
    const file=url.pathname.split('/').pop();
    if(url.pathname.startsWith('/src4mp05-site/arquivos/')&&/^[a-z0-9-]+-\d+\.\d+\.\d+\.mc(?:addon|pack)$/.test(file)){record('download_click',{file});return;}
    const slug=file.replace(/\.html$/,'');
    if(url.pathname.startsWith('/src4mp05-site/')&&(addons.has(slug)||a.closest('article.card[data-tipo]'))&&/^[a-z0-9-]+$/.test(slug)&&url.pathname!==location.pathname)record('addon_click',{addon:slug});
  }
  document.addEventListener('click',track,{capture:true,passive:true});
  document.addEventListener('auxclick',track,{capture:true,passive:true});
})();
