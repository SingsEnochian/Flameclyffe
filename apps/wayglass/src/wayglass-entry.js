// The living watercolor body is the entryway into the Wayglass universe.
// Unlike a restored work surface, entry must not require model credentials.
export const WAYGLASS_ENTRY_SURFACE = 'wayglass:living-watercolor';
export const WAYGLASS_ENTRY_SCHEMA = 'wayglass.entryway/v1';
export function resolveWayglassEntry({ available = [], room = null } = {}) {
  if (!Array.isArray(available)) throw new TypeError('Surface catalogue required');
  const ids = available.map(item => typeof item === 'string' ? item : item?.surface_id);
  if (!ids.includes(WAYGLASS_ENTRY_SURFACE)) {
    throw new Error('Living Watercolor entryway is not registered; refuse to silently open another screen');
  }
  const rooms={
    soma:'wayglass:soma-nova',spell:'wayglass:soma-nova',
    deck:'wayglass:world-continuity',worlds:'wayglass:world-continuity',
    nativeDeck:'wayglass:world-deck',cellGarden:'wayglass:cell-garden',legacyDeck:'arcsweep:deck',
    atelier:'wayglass:wtl-interface-atelier',sandbox:'wayglass:runtime-sandbox',
    programs:'wayglass:program-workbench',quad:'wayglass:quad-gestalt',
    watercolor:WAYGLASS_ENTRY_SURFACE,journey:'wayglass:journey-before-destination',
    altered:'wayglass:altered-timeline',writing:'wayglass:writing-room',codex:'wayglass:universal-codex',
    observer:'wayglass:living-observer',library:'wayglass:library',toybox:'wayglass:toybox',
    organs:'wayglass:systems',acoustic:'wayglass:acoustic-room',video:'wayglass:video-atelier',
    commons:'wayglass:commons',mythience:'wayglass:mythience-crossing',
  };
  // Both established short aliases and actual registry IDs are valid links.
  const named=typeof room==='string'?(room.startsWith('wayglass:')?room:'wayglass:'+room):null;
  const requested=typeof room==='string'?((Object.hasOwn(rooms,room)?rooms[room]:null)||(ids.includes(named)?named:null)):null;
  if(requested&&!ids.includes(requested))throw new Error('Requested Wayglass room is not registered: '+room);
  return Object.freeze({
    schema: WAYGLASS_ENTRY_SCHEMA,
    surface_id: requested || WAYGLASS_ENTRY_SURFACE,
    rendering: 'offline-first',
    world_entry_authority: 'none-until-explicit-waygate-crossing',
    model_inference_claimed: false,
    owner_consent_required_for_sound: true,
  });
}

