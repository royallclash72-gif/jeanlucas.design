const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slug=/^[a-z0-9-]{1,80}$/;
const filename=/^([a-z0-9-]{1,80})-(\d+\.\d+\.\d+)\.mc(?:addon|pack)$/;
const paths=/^\/(?:[a-zA-Z0-9._/-]{0,179})$/;
const response=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function eventRecord(input,headers){
 if(!input||!uuid.test(input.id)||!uuid.test(input.visitor_id)||typeof input.path!=='string'||!paths.test(input.path)||input.path.includes('..'))return null;
 const {kind}=input;if(!['pageview','addon_click','download_click'].includes(kind))return null;
 const record={id:input.id,visitor_id:input.visitor_id,path:input.path,kind,addon:null,version:null,file:null};
 if(kind==='addon_click'){if(!slug.test(input.addon||''))return null;record.addon=input.addon;}
 if(kind==='download_click'){const match=filename.exec(input.file||'');if(!match)return null;record.addon=match[1];record.version=match[2];record.file=input.file;}
 const ua=headers.get('user-agent')||'';
 if(/bot|crawler|spider|headless|preview/i.test(ua))return null;
 record.device=/ipad|tablet|android(?!.*mobile)/i.test(ua)?'tablet':/mobile|iphone|ipod|android/i.test(ua)?'mobile':ua?'desktop':'unknown';
 const country=headers.get('x-vercel-ip-country')||'';
 record.country=/^[A-Z]{2}$/.test(country)?country:'--';
 const source=String(input.source||'direct').toLowerCase();
 record.source=/^[a-z0-9.-]{1,120}$/.test(source)?source:'direct';
 return record;
}
async function handler(request){
 if(request.method!=='POST')return response({error:'Método inválido'},405);
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return response({error:'Origem inválida'},403);
 let input;try{const raw=await request.text();if(raw.length>2048)return response({error:'Requisição muito grande'},413);input=JSON.parse(raw);}catch{return response({error:'Requisição inválida'},400);}
 const url='https://sygbhgyxesqorrqkbwog.supabase.co';
 const publishable='sb_publishable_TRQL1Jzdx6uXfM4mAMFyuA_t-hXGEyE';
 try{
   if(input.action==='presence'){
     if(!uuid.test(input.visitor_id)||typeof input.path!=='string'||!paths.test(input.path)||input.path.includes('..'))return response({error:'Presença inválida'},400);
     if(/bot|crawler|spider|headless|preview/i.test(request.headers.get('user-agent')||''))return response({ok:true});
     const r=await fetch(url+'/functions/v1/catalog-event',{method:'POST',headers:{apikey:publishable,'Content-Type':'application/json'},body:JSON.stringify({action:'presence',visitor_id:input.visitor_id,path:input.path})});
     return r.ok?response({ok:true}):response({error:'Presença indisponível'},502);
   }
   if(input.action==='event'){
     const event=eventRecord(input,request.headers);
     if(!event)return response({error:'Evento inválido'},400);
     const r=await fetch(url+'/functions/v1/catalog-event',{method:'POST',headers:{apikey:publishable,'Content-Type':'application/json'},body:JSON.stringify(event)});
     return (r.ok||r.status===409)?response({ok:true}):response({error:'Não foi possível registrar evento'},502);
   }
   if(input.action==='login'){
     if(typeof input.email!=='string'||typeof input.password!=='string'||input.email.length>254||input.password.length>512)return response({error:'Credenciais inválidas'},400);
     const r=await fetch(url+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:publishable,'Content-Type':'application/json'},body:JSON.stringify({email:input.email,password:input.password})});
     if(!r.ok)return response({error:'Não foi possível entrar. Verifique as credenciais.'},401);
     const session=await r.json();
     const membership=await fetch(url+'/rest/v1/site_analytics_admins?select=user_id&limit=1',{headers:{apikey:publishable,Authorization:'Bearer '+session.access_token}});
     if(!membership.ok||!(await membership.json()).length)return response({error:'Conta sem acesso administrativo'},403);
     return response({token:session.access_token,expires_at:session.expires_at});
   }
   if(input.action==='summary'){
     const token=request.headers.get('Authorization');
     if(!token||!/^Bearer [A-Za-z0-9._-]+$/.test(token))return response({error:'Sessão necessária'},401);
     const days=Number(input.days);if(![1,7,30,90,365].includes(days))return response({error:'Período inválido'},400);
     const r=await fetch(url+'/rest/v1/rpc/site_analytics_insights',{method:'POST',headers:{apikey:publishable,Authorization:token,'Content-Type':'application/json'},body:JSON.stringify({p_days:days})});
     if(!r.ok)return response({error:r.status===401?'Sessão expirada':r.status===403?'Acesso negado':'Não foi possível carregar as estatísticas'},r.status===401||r.status===403?r.status:502);
     return response(await r.json());
   }
   return response({error:'Ação inválida'},400);
 }catch{return response({error:'Serviço temporariamente indisponível'},503);}
}
export default { fetch: handler };

