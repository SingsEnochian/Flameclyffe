import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const env=(name:string)=>(Deno.env.get(name)||"").trim();
const json=(status:number,body:unknown,headers:Record<string,string>={})=>new Response(JSON.stringify(body),{status,headers:{
  "content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff",...headers}});
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const digest=async(value:string)=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));
const service=()=>createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const kinds=new Set(["comment","idea","question","patch","other"]);
const reviews=new Set(["seen","follow-up","closed"]);
async function readJsonLimited(request:Request,maximum=12000){
  if(!request.body)return null;
  const reader=request.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  while(true){
    const {done,value}=await reader.read();if(done)break;
    size+=value.byteLength;
    if(size>maximum){await reader.cancel();return null;}
    chunks.push(value);
  }
  const merged=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){merged.set(chunk,offset);offset+=chunk.byteLength;}
  try{return JSON.parse(new TextDecoder().decode(merged));}catch{return undefined;}
}

function cors(request:Request):Record<string,string>|null{
  const origin=request.headers.get("origin");
  if(!origin)return {};
  const allowed=env("WAYGLASS_AGENT_INBOX_ALLOWED_ORIGINS").split(",").map(x=>x.trim()).filter(Boolean);
  if(!allowed.includes(origin))return null;
  return {"access-control-allow-origin":origin,"access-control-allow-methods":"POST,OPTIONS",
    "access-control-allow-headers":"authorization,content-type","vary":"Origin"};
}

async function ownerId(request:Request){
  const bearer=/^Bearer ([^\s]+)$/i.exec(request.headers.get("authorization")||"")?.[1];
  const expected=env("WAYGLASS_OWNER_USER_ID");
  if(!bearer||!expected||!env("SUPABASE_ANON_KEY"))return null;
  const auth=createClient(env("SUPABASE_URL"),env("SUPABASE_ANON_KEY"),{global:{headers:{Authorization:"Bearer "+bearer}},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const {data,error}=await auth.auth.getUser(bearer);
  return !error&&data.user?.id===expected?data.user.id:null;
}

Deno.serve(async(request:Request)=>{
  const headers=cors(request);
  if(headers===null)return json(403,{error:"Origin is not allowed."});
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{...headers,"allow":"POST,OPTIONS"}});
  if(request.method!=="POST")return json(405,{error:"POST required."},{...headers,"allow":"POST,OPTIONS"});
  if(!env("SUPABASE_URL")||!env("SUPABASE_SERVICE_ROLE_KEY"))return json(503,{error:"Inbox storage unavailable."},headers);
  const body=await readJsonLimited(request);
  if(body===null)return json(413,{error:"Request too large."},headers);
  if(body===undefined||typeof body!=="object")return json(400,{error:"Valid JSON required."},headers);
  const db=service();

  if(body.action==="submit"){
    const token=typeof body.token==="string"?body.token:"";
    const kind=typeof body.kind==="string"?body.kind:"";
    const text=typeof body.body==="string"?body.body.trim():"";
    const label=typeof body.sender_label==="string"?body.sender_label.trim():null;
    if(!/^[a-f0-9]{64}$/.test(token)||!kinds.has(kind)||!text||text.length>8000||
      (label!==null&&(label.length<1||label.length>80)))return json(400,{error:"Check the contribution fields and try again."},headers);
    const {data,error}=await db.rpc("wayglass_submit_agent_contribution",{
      p_token_sha256:await digest(token),p_kind:kind,p_sender_label:label,p_body:text});
    if(error)return json(410,{error:"This invitation is expired, used, or unavailable."},headers);
    return json(201,{schema:"wayglass.agent-contribution-receipt/v1",status:"received",
      contribution_id:data,sender_label_verified:false},headers);
  }

  const owner=await ownerId(request);
  if(!owner)return json(401,{error:"Owner authentication required for inbox management."},headers);
  if(body.action==="create_invite"){
    const hours=Number.isInteger(body.expires_hours)?body.expires_hours:24;
    if(hours<1||hours>720)return json(400,{error:"Invitation expiry must be 1 to 720 hours."},headers);
    const label=typeof body.label==="string"?body.label.trim():"Hearthaven contribution";
    if(!label||label.length>120)return json(400,{error:"Invitation label must be 1 to 120 characters."},headers);
    const token=hex(crypto.getRandomValues(new Uint8Array(32)));
    const expires=new Date(Date.now()+hours*3600000).toISOString();
    const {data,error}=await db.from("wayglass_agent_contribution_invites").insert({owner_id:owner,
      token_sha256:await digest(token),label,expires_at:expires}).select("id,expires_at").single();
    if(error||!data)return json(503,{error:"Could not create the invitation."},headers);
    return json(201,{schema:"wayglass.agent-contribution-invite/v1",id:data.id,token,
      expires_at:data.expires_at,uses:1,token_storage:"sha256-only"},headers);
  }
  if(body.action==="list"){
    const {data,error}=await db.from("wayglass_agent_contribution_invites")
      .select("id,label,created_at,expires_at,revoked_at,consumed_at,wayglass_agent_contributions(id,kind,sender_label,sender_label_verified,body,submitted_at,reviewed_at,review_status,review_note)")
      .eq("owner_id",owner).order("created_at",{ascending:false}).limit(100);
    if(error)return json(503,{error:"Inbox unavailable."},headers);
    return json(200,{schema:"wayglass.agent-contribution-inbox/v1",items:data||[]},headers);
  }
  if(body.action==="review"){
    const id=typeof body.contribution_id==="string"?body.contribution_id:"";
    const status=typeof body.review_status==="string"?body.review_status:"";
    const note=typeof body.review_note==="string"?body.review_note.trim():null;
    if(!/^[0-9a-f-]{36}$/i.test(id)||!reviews.has(status)||(note!==null&&note.length>2000))
      return json(400,{error:"Invalid review update."},headers);
    const {data:invite,error:lookupError}=await db.from("wayglass_agent_contributions").select("invite_id").eq("id",id).single();
    if(lookupError||!invite)return json(404,{error:"Contribution not found."},headers);
    const {data:owned,error:ownerError}=await db.from("wayglass_agent_contribution_invites").select("id").eq("id",invite.invite_id).eq("owner_id",owner).single();
    if(ownerError||!owned)return json(404,{error:"Contribution not found."},headers);
    const {error}=await db.from("wayglass_agent_contributions").update({reviewed_at:new Date().toISOString(),review_status:status,review_note:note}).eq("id",id);
    return error?json(503,{error:"Review could not be saved."},headers):json(200,{schema:"wayglass.agent-contribution-review/v1",contribution_id:id,review_status:status},headers);
  }
  return json(400,{error:"Unsupported inbox action."},headers);
});
