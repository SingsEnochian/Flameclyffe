import {createServer} from 'node:http';
import {openWorld} from './world.mjs';
const world=openWorld(process.argv[2]||'worldseed-state.json');
createServer(async(req,res)=>{
 const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
 try{
 if(req.method==='GET'&&req.url==='/world')return send(200,world.snapshot());
 if(req.method==='POST'&&req.url==='/move'){
 let body='';for await(const chunk of req){body+=chunk;if(body.length>4096)return send(413,{error:'too large'})}
 const {position,revision}=JSON.parse(body);return send(200,world.move('local-renderer',position,revision));
 }
 send(404,{error:'not found'});
 }catch{send(400,{error:'invalid or stale action'})}
}).listen(8765,'127.0.0.1');
