async function sendLocation(options = {}) {
  const serverUrl = options.serverUrl || "http://127.0.0.1:5000/send-location";
  const attempts = options.attempts || 6;
  const desiredAccuracy = options.desiredAccuracy || 30;
  const perAttemptTimeout = options.perAttemptTimeout || 8000;
  const overallTimeout = options.overallTimeout || 30000;

  document.dispatchEvent(new CustomEvent('sendlocation:start'));

  if (!navigator.geolocation) {
    const e = new Error("Geolocation not supported");
    document.dispatchEvent(new CustomEvent('sendlocation:error',{detail:e}));
    throw e;
  }

  function getSample(timeoutMs) {
    return new Promise((resolve,reject)=>{
      navigator.geolocation.getCurrentPosition(resolve,reject,{
        enableHighAccuracy:true,
        timeout:timeoutMs,
        maximumAge:0
      });
    });
  }

  const samples=[];
  const startT=Date.now();

  for (let i=0;i<attempts;i++){
    const timeLeft=Math.max(0,overallTimeout-(Date.now()-startT));
    if (timeLeft<=0) break;

    try{
      const pos=await Promise.race([
        getSample(Math.min(perAttemptTimeout,timeLeft)),
        new Promise((_,rej)=>setTimeout(()=>rej(new Error("sample timeout")),Math.min(perAttemptTimeout,timeLeft)))
      ]);
      const sm={
        lat:pos.coords.latitude,
        lon:pos.coords.longitude,
        accuracy:pos.coords.accuracy,
        timestamp:pos.timestamp
      };
      samples.push(sm);
      document.dispatchEvent(new CustomEvent('sendlocation:sample',{detail:sm}));

      if (typeof sm.accuracy==="number" && sm.accuracy<=desiredAccuracy) break;

      await new Promise(res=>setTimeout(res,350));

    }catch(err){
      document.dispatchEvent(new CustomEvent('sendlocation:samplerror',{detail:err}));
      await new Promise(res=>setTimeout(res,300));
    }
  }

  if (samples.length===0){
    const err=new Error("No geolocation samples obtained.");
    document.dispatchEvent(new CustomEvent('sendlocation:error',{detail:err}));
    throw err;
  }

  const best=samples.reduce((a,b)=>{
    if(!a)return b;
    if(!b)return a;
    const aa=(typeof a.accuracy==="number"?a.accuracy:Infinity);
    const bb=(typeof b.accuracy==="number"?b.accuracy:Infinity);
    return (bb<aa)?b:a;
  },null);

  if(best.accuracy>200){
    document.dispatchEvent(new CustomEvent('sendlocation:warn',{detail:{message:`Low accuracy (${Math.round(best.accuracy)}m)`}}));
  }

  const body={lat:best.lat,lon:best.lon,accuracy:best.accuracy};
  document.dispatchEvent(new CustomEvent('sendlocation:aboutToSend',{detail:body}));

  let resp;
  try{
    resp=await fetch(serverUrl,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({lat:best.lat,lon:best.lon})
    });
  }catch(networkErr){
    document.dispatchEvent(new CustomEvent('sendlocation:error',{detail:networkErr}));
    throw networkErr;
  }

  let json=null;
  try{json=await resp.json().catch(()=>null);}catch(e){}

  if(!resp.ok){
    const err=new Error("Server error: "+resp.status);
    err.status=resp.status;
    err.body=json;
    document.dispatchEvent(new CustomEvent('sendlocation:error',{detail:err}));
    throw err;
  }

  document.dispatchEvent(new CustomEvent('sendlocation:success',{detail:{server:json,sent:body}}));
  return {server:json,sent:body};
}


async function sendLazy(options={}) {
  const serverUrl = options.serverUrl || "http://127.0.0.1:5000/send-lazy";
  document.dispatchEvent(new CustomEvent('sendlocation:lazy:start'));
  let resp;

  try {
    resp = await fetch(serverUrl, {
      method:"POST",
      headers:{ "Content-Type":"application/json" }
    });
  } catch (networkErr) {
    document.dispatchEvent(new CustomEvent('sendlocation:lazy:error',{detail:networkErr}));
    throw networkErr;
  }

  let json=null;
  try { json=await resp.json().catch(()=>null); } catch(e){}

  if(!resp.ok){
    const err=new Error("Server error (lazy): "+resp.status);
    document.dispatchEvent(new CustomEvent('sendlocation:lazy:error',{detail:err}));
    throw err;
  }

  document.dispatchEvent(new CustomEvent('sendlocation:lazy:success',{detail:json}));
  return json;
}

window.sendLocation=sendLocation;
window.sendLazy=sendLazy;

