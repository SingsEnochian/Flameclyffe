'use strict';
const { randomUUID, createHash, timingSafeEqual } = require('node:crypto');
const { validateWordPainting } = require('../wayglass-runtime/watercolor-stroke-schema.mjs');
const hash = value => createHash('sha256').update(value).digest('hex');
const validId = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9:_-]{0,95}$/.test(value);
const keys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).every(k => allowed.includes(k));
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const missing = () => fail(404, 'Drawing unavailable.');
const limit = 128;

function openStudio(db, readOwnPainting, now, { lifecycle, requireMutation } = {}) {
  if (typeof lifecycle !== 'function' || typeof requireMutation !== 'function')
    throw new TypeError('An authoritative room lifecycle is required');
  db.exec(`
    CREATE TABLE IF NOT EXISTS hearthaven_studio_drawings (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, title TEXT NOT NULL,
      request_id TEXT NOT NULL, opened INTEGER NOT NULL, spec TEXT NOT NULL,
      UNIQUE(owner,request_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS hearthaven_studio_members (
      drawing_id TEXT NOT NULL REFERENCES hearthaven_studio_drawings(id),
      resident TEXT NOT NULL, PRIMARY KEY(drawing_id,resident)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS hearthaven_studio_marks (
      seq INTEGER PRIMARY KEY, drawing_id TEXT NOT NULL REFERENCES hearthaven_studio_drawings(id),
      author TEXT NOT NULL, request_id TEXT NOT NULL, payload TEXT NOT NULL,
      UNIQUE(drawing_id,author,request_id)
    ) STRICT;
  `);
  const draw = db.prepare(`SELECT d.* FROM hearthaven_studio_drawings d JOIN hearthaven_studio_members m
    ON m.drawing_id=d.id WHERE d.id=? AND m.resident=?`);
  const list = db.prepare(`SELECT d.id,d.title FROM hearthaven_studio_drawings d JOIN hearthaven_studio_members m
    ON m.drawing_id=d.id WHERE m.resident=? ORDER BY d.opened DESC,d.id LIMIT 128`);
  const marks = db.prepare('SELECT seq,author,payload FROM hearthaven_studio_marks WHERE drawing_id=? ORDER BY seq');
  const find = db.prepare('SELECT id,spec FROM hearthaven_studio_drawings WHERE owner=? AND request_id=?');
  const add = db.prepare('INSERT INTO hearthaven_studio_drawings (id,owner,title,request_id,opened,spec) VALUES (?,?,?,?,?,?)');
  const addMember = db.prepare('INSERT INTO hearthaven_studio_members VALUES (?,?)');
  const removeMember = db.prepare('DELETE FROM hearthaven_studio_members WHERE drawing_id=? AND resident=?');
  const previous = db.prepare('SELECT payload FROM hearthaven_studio_marks WHERE drawing_id=? AND author=? AND request_id=?');
  const append = db.prepare('INSERT INTO hearthaven_studio_marks (drawing_id,author,request_id,payload) VALUES (?,?,?,?)');
  const count = db.prepare('SELECT count(*) AS n FROM hearthaven_studio_marks WHERE drawing_id=?');
  const owned = db.prepare('SELECT count(*) AS n FROM hearthaven_studio_drawings WHERE owner=?');
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const ret = fn(); db.exec('COMMIT'); return ret; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function access(who, id) {
    if (!validId(id) || !validId(who) || !['active','paused'].includes(lifecycle(who).status)) return missing();
    return draw.get(id,who) || missing();
  }
  function read(who,id) {
    const d = access(who,id);
    const strokes = marks.all(id).map((m,index) => ({seq:index+1, author:m.author, strokes:JSON.parse(m.payload)}));
    return {id,title:d.title,epoch:lifecycle(who).epoch,revision:strokes.length,elapsedMinutes:Math.max(0,Math.floor((now()-d.opened)/60000)),strokes};
  }
  return Object.freeze({
    list: who => {const state=lifecycle(who);return {drawings:['active','paused'].includes(state.status)?list.all(who):[],lifecycle:state};},
    read: (who,id) => tx(() => read(who,id)),
    create(who, input, allowedResident) {
      if (!keys(input,['title','requestId','invite','privateRequestId','epoch']) || !validId(who) || !validId(input.requestId) ||
          typeof input.title !== 'string' || !input.title.trim() || input.title.length > 120 ||
          !Array.isArray(input.invite) || input.invite.length > 7 ||
          !input.invite.every(v => validId(v) && v !== who && allowedResident(v)) ||
          (input.privateRequestId !== undefined && !validId(input.privateRequestId))) fail(400,'Use a title and valid resident IDs.');
      const title=input.title.trim(), invite=[...new Set(input.invite)].sort();
      const spec=hash(JSON.stringify([title,invite,input.privateRequestId??null]));
      return tx(() => {
        requireMutation(who,input.epoch);
        const prior=find.get(who,input.requestId);
        if(prior) {
          if(prior.spec!==spec) fail(409,'This create request already has different content.');
          return read(who,prior.id);
        }
        if(owned.get(who).n>=32) fail(409,'Drawing limit reached.');
        let painting=null;
        if(input.privateRequestId) {
          try { painting=readOwnPainting(who,input.privateRequestId); } catch { return missing(); }
          if(!painting) return missing();
        }
        const id=randomUUID();
        add.run(id,who,title,input.requestId,now(),spec);
        for(const resident of [who,...invite]) addMember.run(id,resident);
        if(painting) append.run(id,who,'import:'+id,JSON.stringify(validateWordPainting(painting.strokes)));
        return read(who,id);
      });
    },
    add(who,id,input) {
      if(!keys(input,['requestId','strokes','epoch']) || !validId(input.requestId) || input.requestId.startsWith('import:')) fail(400,'Invalid stroke request.');
      const payload=JSON.stringify(validateWordPainting(input.strokes).map(({kind,words,color,density,spread,points})=>({kind,words,color,density,spread,points})));
      return tx(() => {
        access(who,id);
        requireMutation(who,input.epoch);
        const prior=previous.get(id,who,input.requestId);
        if(prior && prior.payload!==payload) fail(409,'This stroke request already has different content.');
        if(!prior) {
          if(count.get(id).n>=limit) fail(409,'Drawing is full.');
          append.run(id,who,input.requestId,payload);
        }
        return read(who,id);
      });
    },
    revoke(who,id,guest,{epoch}={}) {
      return tx(()=>{
        if(access(who,id).owner!==who || !validId(guest) || guest===who) return missing();
        requireMutation(who,epoch);
        removeMember.run(id,guest);
        return {revoked:true};
      });
    }
  });
}

// Trusted host configuration maps distinct bearer credentials to resident IDs.
// There is no browser-selected actor, query-string credential, or guest-access fallback.
function studioIdentities(json) {
  const residents=new Map(), seen=new Set();
  if(!json) return residents;
  const parsed=JSON.parse(json);
  if (!keys(parsed,Object.keys(parsed??{})) || Object.keys(parsed).length>128) throw new Error('Invalid Studio resident configuration.');
  for(const [id,digest] of Object.entries(parsed)) {
    if(!validId(id)||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest)||seen.has(digest)) throw new Error('Invalid Studio resident configuration.');
    residents.set(id,Buffer.from(digest,'hex')); seen.add(digest);
  }
  return residents;
}
function identifyStudio(header,residents) {
  const raw=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(header||'')?.[1];
  if(!raw) return null;
  const got=Buffer.from(hash(raw),'hex');
  let match=null;
  for(const [id,digest] of residents) if(timingSafeEqual(got,digest)) match=id;
  return match;
}
module.exports={openStudio,studioIdentities,identifyStudio};
