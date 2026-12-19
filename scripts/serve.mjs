import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../public/',import.meta.url));
const args=process.argv.slice(2);
const portIndex=args.indexOf('--port');
const port=Number(portIndex>=0?args[portIndex+1]:(process.env.PORT||4173));
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid port');
const allowed=new Map([['index.html','text/html; charset=utf-8'],['app.js','text/javascript; charset=utf-8'],['core.js','text/javascript; charset=utf-8']]);
http.createServer(async(req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end('Bad request');return}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return}
  const file=pathname==='/'?'index.html':pathname.replace(/^\//,'');
  if(!allowed.has(file)){res.writeHead(404);res.end('Not found');return}
  try{
    const body=await readFile(root+file);
    res.writeHead(200,{'Content-Type':allowed.get(file),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(500);res.end('Cannot read preview asset')}
}).listen(port,'127.0.0.1',()=>console.log('White Transfer preview: http://127.0.0.1:'+port));
