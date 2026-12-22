// Phone alerts, available in the online copy only.
const online=document.querySelector('meta[name=pd-online]')?.content,API=online?.replace(/jobs$/,'push');
export const canAlert=()=>!!online&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
export const isOnline=()=>!!online;
const sub=async()=>(await navigator.serviceWorker.ready).pushManager.getSubscription();
export const alertsOn=async()=>canAlert()&&Notification.permission==='granted'&&!!(await sub());
export async function seen(d){if(!canAlert()||document.hidden)return;const c=await caches.open('pd-seen');await c.put('seen',new Response(JSON.stringify([...d.jobs.map(j=>j.id),...d.health.filter(h=>h.page).map(h=>h.key+'|'+h.page.mark)])))}
const tell=async(endpoint,on)=>{const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint,on})});if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'Alerts could not be changed.')};
export async function turnOn(){if(await Notification.requestPermission()!=='granted')throw new Error('Alerts are blocked. Allow notifications for this site in your browser settings, then try again.');
  const r=await fetch(API);if(!r.ok)throw new Error('Alerts could not be reached. Try again later.');const k=(await r.json()).key,raw=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const s=await sub()||await(await navigator.serviceWorker.ready).pushManager.subscribe({userVisibleOnly:true,applicationServerKey:raw});await tell(s.endpoint,true)}
export async function turnOff(){const s=await sub();if(s){await tell(s.endpoint,false).catch(()=>{});await s.unsubscribe()}}
