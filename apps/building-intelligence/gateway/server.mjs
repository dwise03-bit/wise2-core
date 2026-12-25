import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist');const snapshot=process.env.WISE2_TELEMETRY_SNAPSHOT;const port=Number(process.env.PORT||5200);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.wasm':'application/wasm','.json':'application/json'};
createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
 try{const url=new URL(req.url||'/','http://127.0.0.1');
 if(url.pathname==='/api/building/telemetry'){
 if(!snapshot){res.writeHead(503,{'Content-Type':'application/json'});return res.end('{"error":"No authorized snapshot configured"}');}
 const size=(await stat(snapshot)).size;if(size>300000)throw Error('Snapshot too large');const data=await readFile(snapshot);
 res.writeHead(200,{'Content-Type':'application/json'});return res.end(req.method==='HEAD'?undefined:data);
 }
 const file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
 const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(404);res.end('Not available');}
}).listen(port,'127.0.0.1',()=>console.log('WISE² read-only local gateway at http://127.0.0.1:'+port));
