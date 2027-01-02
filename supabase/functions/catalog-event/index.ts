Deno.serve(async (req:Request)=>{
 if(req.method!=='POST'||req.headers.get('apikey')!=='sb_publishable_TRQL1Jzdx6uXfM4mAMFyuA_t-hXGEyE')return new Response(null,{status:403});
 const raw=await req.text();
 if(raw.length>2048)return new Response(null,{status:413});
 try{
 const input=JSON.parse(raw);
 const {id,visitor_id,kind,path,addon,version,file,device,country,source}=input;
 if(input.action==='presence'){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitor_id)||!/^\/(?:index\.html|src4mp05-site\/[a-z0-9-]+\.html)?$/.test(path))return new Response(null,{status:400});
  const secret=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const headers=new Headers({'Content-Type':'application/json',apikey:secret,Prefer:'resolution=merge-duplicates,return=minimal'});
  if(secret.startsWith('eyJ'))headers.set('Authorization','Bearer '+secret);
  const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/site_analytics_presence?on_conflict=visitor_id',{method:'POST',headers,body:JSON.stringify({visitor_id,path,seen_at:new Date().toISOString()})});
  return new Response(null,{status:r.ok?204:502});
 }
 if(!['pageview','addon_click','download_click'].includes(kind)||!/^\/(?:index\.html|src4mp05-site\/[a-z0-9-]+\.html)?$/.test(path))return new Response(null,{status:400});
 if(kind==='download_click'&&![addon+'-'+version+'.mcaddon',addon+'-'+version+'.mcpack'].includes(file))return new Response(null,{status:400});
 const keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');
 const secret=keys.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 const headers=new Headers({'Content-Type':'application/json',apikey:secret,Prefer:'return=minimal'});
 if(secret.startsWith('eyJ'))headers.set('Authorization','Bearer '+secret);
 const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/site_analytics_events',{method:'POST',headers,body:JSON.stringify({id,visitor_id,kind,path,addon,version,file,device,country,source})});
 return new Response(null,{status:r.ok||r.status===409?204:502});
 }catch{return new Response(null,{status:400});}
});