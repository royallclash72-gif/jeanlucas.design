(()=>{
 const $=id=>document.getElementById(id);
 const fmt=n=>Number(n||0).toLocaleString('pt-BR');
 const date=s=>s.split('-').reverse().slice(0,2).join('/');
 const displayName=s=>s.split('-').map(x=>x[0]?.toUpperCase()+x.slice(1)).join(' ');
 const countries=new Intl.DisplayNames(['pt-BR'],{type:'region'});
 const labels={mobile:'Celular',desktop:'Computador',tablet:'Tablet',unknown:'Desconhecido',direct:'Acesso direto','--':'Desconhecido'};
 let token=sessionStorage.getItem('src4mp05-admin-token'), data=null;
 let requestCount=0;
 async function api(body,auth=false){
   const headers={'Content-Type':'application/json'};
   if(auth&&token)headers.Authorization='Bearer '+token;
   const res=await fetch('/api/analytics',{method:'POST',headers,body:JSON.stringify(body)});
   const result=await res.json().catch(()=>({}));
   if(!res.ok){const err=new Error(result.error||'Não foi possível acessar o servidor.');err.status=res.status;throw err;}
   return result;
 }
 function loggedOut(){token=null;sessionStorage.removeItem('src4mp05-admin-token');data=null;$('dashboard').hidden=true;$('data').hidden=true;$('logout').hidden=true;$('login').hidden=false;$('password').value='';}
 function loggedIn(){$('login').hidden=true;$('logout').hidden=false;$('dashboard').hidden=false;load();}
 $('loginForm').addEventListener('submit',async e=>{
   e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;$('loginStatus').textContent='Entrando...';
   try{const r=await api({action:'login',email:$('email').value.trim(),password:$('password').value});token=r.token;sessionStorage.setItem('src4mp05-admin-token',token);$('password').value='';$('loginStatus').textContent='';loggedIn();}
   catch(err){$('loginStatus').textContent=err.message;}finally{button.disabled=false;}
 });
 $('logout').addEventListener('click',()=>{requestCount++;loggedOut();$('loginStatus').textContent='Sessão encerrada.';});
 $('period').addEventListener('change',load);$('reload').addEventListener('click',load);
 async function load(){
   const id=++requestCount;$('status').textContent='Atualizando estatísticas...';$('reload').disabled=true;$('data').hidden=true;
   try{const r=await api({action:'summary',days:Number($('period').value)},true);if(id!==requestCount)return;data=r;render(r);$('data').hidden=false;draw();$('status').textContent='Atualizado às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Cuiaba'});}
   catch(err){if(id!==requestCount)return;if(err.status===401||err.status===403){loggedOut();$('loginStatus').textContent=err.message;}else $('status').textContent=err.message;}
   finally{if(id===requestCount)$('reload').disabled=false;}
 }
 function table(id,rows,colCount){
   const el=$(id);el.replaceChildren();
   if(!rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=colCount;td.className='empty';td.textContent='Nenhum dado no período.';tr.append(td);el.append(tr);return;}
   for(const row of rows){const tr=document.createElement('tr');for(const value of row){const td=document.createElement('td');td.textContent=String(value);tr.append(td);}el.append(tr);}
 }
 function bars(id,rows,rename=x=>labels[x]||x){
   const el=$(id);el.replaceChildren();if(!rows.length){el.textContent='Nenhum dado no período.';return;}
   const max=Math.max(1,...rows.map(x=>x.total));
   for(const r of rows){const item=document.createElement('div');item.className='bar-row';const label=document.createElement('div');label.className='bar-label';const name=document.createElement('span'),amount=document.createElement('strong');name.textContent=rename(r.name);amount.textContent=fmt(r.total);label.append(name,amount);const track=document.createElement('div'),fill=document.createElement('div');track.className='track';fill.className='fill';fill.style.width=(100*r.total/max)+'%';track.append(fill);item.append(label,track);el.append(item);}
 }
 function render(r){
   for(const id of ['visits','visitors','clicks','downloads'])$(id).textContent=fmt(r[id]);
   table('daily',r.daily.map(x=>[date(x.day),fmt(x.visits),fmt(x.clicks),fmt(x.downloads)]),4);
   table('addons',r.addons.map(x=>[displayName(x.addon),fmt(x.clicks),fmt(x.downloads)]),3);
   table('versions',r.versions.map(x=>[displayName(x.addon)+' · '+x.file,x.version,fmt(x.downloads)]),3);
   bars('countries',r.countries,x=>x==='--'?'Desconhecido':countries.of(x)||x);
   bars('devices',r.devices);bars('sources',r.sources);
 }
 function draw(){
   if(!data||$('data').hidden)return;
   const el=$('chart'),w=el.clientWidth,h=el.clientHeight,dpr=devicePixelRatio||1;
   if(!w||!h)return;el.width=w*dpr;el.height=h*dpr;const c=el.getContext('2d');c.scale(dpr,dpr);c.clearRect(0,0,w,h);
   const rows=data.daily;const pad={l:48,r:14,t:17,b:30};const cw=w-pad.l-pad.r,ch=h-pad.t-pad.b;
   const max=Math.max(4,...rows.flatMap(r=>[r.visits,r.clicks,r.downloads]));const limit=Math.ceil(max/4)*4;
   c.font='11px system-ui';c.textBaseline='middle';c.fillStyle='#a7b9b3';c.strokeStyle='#36504a';
   for(let i=0;i<=4;i++){const y=pad.t+ch*i/4;c.beginPath();c.moveTo(pad.l,y);c.lineTo(w-pad.r,y);c.stroke();c.textAlign='right';c.fillText(fmt(limit*(4-i)/4),pad.l-7,y);}
   const x=i=>rows.length===1?pad.l+cw/2:pad.l+cw*i/(rows.length-1);
   const step=Math.max(1,Math.ceil(rows.length/Math.max(2,Math.floor(cw/65))));
   c.textAlign='center';for(let i=0;i<rows.length;i++)if(i%step===0||i===rows.length-1)c.fillText(date(rows[i].day),x(i),h-10);
   for(const [key,color] of [['visits','#73c9bb'],['clicks','#ffcb47'],['downloads','#a4da79']]){
     c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;c.beginPath();rows.forEach((r,i)=>{const y=pad.t+ch*(1-r[key]/limit);i?c.lineTo(x(i),y):c.moveTo(x(i),y);});c.stroke();if(rows.length<=30)rows.forEach((r,i)=>{c.beginPath();c.arc(x(i),pad.t+ch*(1-r[key]/limit),2.5,0,2*Math.PI);c.fill();});
   }
 }
 window.addEventListener('resize',draw);if(token)loggedIn();else loggedOut();
})();
