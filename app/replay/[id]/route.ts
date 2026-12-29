export async function GET(req:Request) {
 const id=new URL(req.url).pathname.split('/').filter(Boolean).pop()||'';
 if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))return new Response(null,{status:400});
 try{
 const r=await fetch('https://api.sv-ai-arena.dev/api/games/'+id+'/spectate',{redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok){console.warn('Arena status',r.status);return new Response(null,{status:r.status===404?404:502})}
 const data=await r.json() as {gameId:string,replayFrames:unknown[]};
 if(data.gameId.toLowerCase()!==id.toLowerCase()||!Array.isArray(data.replayFrames)||!data.replayFrames.length)return new Response(null,{status:422});
 return Response.json(data,{headers:{'Cache-Control':'private, max-age=30'}});
 }catch(error){console.warn('Arena fetch failed',String(error));return new Response(null,{status:503})}
}
