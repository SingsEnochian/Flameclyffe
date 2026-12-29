import {createServer} from 'node:http';
import {openWorld} from './world.mjs';
const world=openWorld(process.argv[2]||'worldseed-state.json');
// WORLDSEED_KEYS is JSON such as {"rowan":"a-long-secret"}. With no keys, nobody can move anything.
const residents=new Map(Object.entries(JSON.parse(process.env.WORLDSEED_KEYS||'{}')).filter(([,key])=>typeof key==='string'&&key).map(([name,key])=>[key,name]));
createServer(async(req,res)=>{
 const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
 try{
 if(req.method==='GET'&&req.url==='/world')return send(200,world.snapshot());
 if(req.method==='POST'&&req.url==='/move'){
 const actor=residents.get(req.headers['x-worldseed-key']);
 if(!actor)return send(401,{error:'no key'});
 let body='';for await(const chunk of req){body+=chunk;if(body.length>4096)return send(413,{error:'too large'})}
 const {position,revision}=JSON.parse(body);return send(200,world.move(actor,position,revision));
 }
 send(404,{error:'not found'});
 }catch{send(400,{error:'invalid or stale action'})}
}).listen(8765,'127.0.0.1');
