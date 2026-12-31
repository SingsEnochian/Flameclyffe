'use strict';
const express = require('express');
const { isAbsolute } = require('node:path');
const { openHearthavenServerRooms } = require('./hearthaven-server-rooms');
const { studioIdentities, identifyStudio } = require('./hearthaven-studio');

function createStudioRouter({ env=process.env, open=openHearthavenServerRooms }={}) {
  const router=express.Router();
  let rooms, residents;
  const filename=env.WAYGLASS_HEARTHAVEN_ROOMS_DB;
  try { residents=studioIdentities(env.WAYGLASS_STUDIO_RESIDENT_DIGESTS); } catch { residents=new Map(); }
  const enabled=filename && isAbsolute(filename) && residents.size>0;
  router.use((req,res,next)=>{
    res.set('Cache-Control','no-store');
    if(!enabled) return res.status(503).json({error:'Shared Studio is not enabled on this host.'});
    const resident=identifyStudio(req.get('authorization'),residents);
    if(!resident) return res.status(401).json({error:'A Studio resident key is required.'});
    req.studioResident=resident;
    next();
  });
  const action = callback => (req,res)=>{
    try {
      rooms ||= open(filename);
      res.json(callback(rooms.studio,req.studioResident,req));
    } catch (error) {
      const status=[400,404,409].includes(error.status)?error.status:error instanceof TypeError?400:500;
      res.status(status).json({error:status===500?'Shared Studio could not save or load this drawing.':error.message});
    }
  };
  router.get('/',action((store,who)=>store.list(who)));
  router.post('/',action((store,who,req)=>store.create(who,req.body,id=>residents.has(id))));
  router.get('/:id',action((store,who,req)=>store.read(who,req.params.id)));
  router.post('/:id/strokes',action((store,who,req)=>store.add(who,req.params.id,req.body)));
  router.delete('/:id/members/:resident',action((store,who,req)=>store.revoke(who,req.params.id,req.params.resident)));
  return router;
}
module.exports={createStudioRouter};
