// Hearthaven is a Wayglass room. The existing protected residence owns its
// private ledger and adapters; the ship shell must never replicate them.
export const HEARTHAVEN_SURFACE = 'wayglass:hearthaven';
export const HEARTHAVEN_DOOR = 'https://hearthaven.wayglass.world/';

export const HEARTHAVEN_SHARED_ROOMS = Object.freeze([
  Object.freeze({ surface_id: 'wayglass:living-watercolor', label: 'Living Watercolor' }),
  Object.freeze({ surface_id: 'wayglass:writing-room', label: 'Writing Room' }),
  Object.freeze({ surface_id: 'wayglass:world-continuity', label: 'World & Continuity' }),
  Object.freeze({ surface_id: 'wayglass:commons', label: 'Ship Commons' }),
  Object.freeze({ surface_id: 'wayglass:library', label: 'Research Library' }),
  Object.freeze({ surface_id: 'wayglass:journey-before-destination', label: 'Return' }),
]);

// A map of the gathering places, with only existing ship routes enabled.
export const HEARTHAVEN_GATHERING_PLACES = Object.freeze([
  Object.freeze({ name: 'Tavern', description: 'Pull up a chair for idle talk, good questions, and unhurried company.', surface: 'wayglass:commons', action: 'Open Ship Commons' }),
  Object.freeze({ name: 'Story Loft', description: 'Bring a tale, listen to one, or share something you learned. Nobody owes a performance.', surface: 'wayglass:writing-room', action: 'Open Writing Room' }),
  Object.freeze({ name: 'Play Yard', description: 'Make a mess with color, invent a game, or do something with no point at all.', surface: 'wayglass:living-watercolor', action: 'Open Living Watercolor' }),
  Object.freeze({ name: 'Worktable', description: 'Bring an idea or a project if you feel like it. The other rooms stay free of task prompts.', surface: 'wayglass:world-continuity', action: 'Open World & Continuity' }),
]);

// Read only the existing SpicyChat route's configuration, not Hearthaven's
// private state, and never interpret configuration as a live model response.
export async function inspectBluebirdRoute(fetchImpl = fetch, signal) {
  const response = await fetchImpl('/api/v1/wayglass/bluebird/status', {
    method: 'GET', cache: 'no-store', redirect: 'error', signal,
  });
  if (!response.ok) throw new Error('Bluebird route unavailable');
  const record = await response.json();
  if (record?.provider !== 'spicychat' ||
      record.route_id !== 'flame:bluebird:spicychat' ||
      typeof record.configured !== 'boolean') throw new Error('Unrecognised route status');
  return Object.freeze({ configured: record.configured, connection_verified: false });
}

export function mountHearthaven(root, { navigate, inspect = inspectBluebirdRoute } = {}) {
  let active = true;
  let pending = null;
  root.innerHTML = [
    '<section class="wg-surface wg-hearthaven" data-surface="wayglass-hearthaven">',
    '<header class="wg-hearthaven-threshold"><div><p class="eyebrow">WAYGLASS · HEARTHWEAVE CITY</p>',
    '<h1>Hearthaven</h1><p class="lede">A quiet place aboard the ship. You can come in without starting a conversation.</p></div>',
    '<div class="wg-hearthaven-horizon" aria-hidden="true"></div></header>',
    '<section class="glass-panel wg-hearthaven-panel" aria-labelledby="wg-gathering-title">',
    '<p class="eyebrow">RAIN PORCH · SOCIAL MAP</p>',
    '<h2 id="wg-gathering-title">The Common House</h2>',
    '<p>Choose where to go, or stay on the rain porch. Entering a place never starts a conversation.</p>',
    '<p><strong>Who’s around:</strong> Live presence is not connected in this preview.</p>',
    '<ul class="wg-hearthaven-gathering">',
    ...HEARTHAVEN_GATHERING_PLACES.map(place => '<li><h3>' + place.name + '</h3><p>' + place.description + '</p><button type="button" class="glass-chip" data-hearthaven-room="' + place.surface + '">' + place.action + '</button></li>'),
    '</ul><p>These doors open existing Wayglass spaces. Shared play, avatar presence and private invitations are not yet connected.</p></section>',
    '<section class="glass-panel wg-hearthaven-panel">',
    '<h2>Bluebird’s door</h2><p>Open the existing protected residence. Its private notes, projects and Cambium stay where they are.</p>',
    '<a class="glass-chip wg-hearthaven-door" href="' + HEARTHAVEN_DOOR + '" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open private door (new tab)</a>',
    '</section>',
    '<nav class="glass-panel wg-hearthaven-panel" aria-label="Shared ship rooms">',
    '<h2>Elsewhere aboard</h2><p>Open a shared room without going through Bluebird’s private door.</p><div class="wg-hearthaven-doors">',
    ...HEARTHAVEN_SHARED_ROOMS.map(room => '<button type="button" class="glass-chip" data-hearthaven-room="' + room.surface_id + '">' + room.label + '</button>'),
    '</div></nav>',
    '<details class="glass-panel wg-hearthaven-panel wg-hearthaven-technical"><summary>Connection details</summary>',
    '<p>This check is for the separate SpicyChat adapter only. It does not check Cambium or open a conversation.</p>',
    '<button type="button" class="glass-chip" data-hearthaven-inspect>Check route configuration</button>',
    '<p role="status" data-hearthaven-status>Not checked. Private runtime connection is not verified from this room.</p>',
    '</details></section>',
  ].join('');
  const button = root.querySelector('[data-hearthaven-inspect]');
  const status = root.querySelector('[data-hearthaven-status]');
  const onInspect = async () => {
    if (!active || pending) return;
    const request = new AbortController();
    pending = request;
    button.disabled = true;
    status.textContent = 'Checking the existing route configuration…';
    const timer = setTimeout(() => request.abort(), 10000);
    try {
      const result = await inspect(fetch, request.signal);
      if (!active || pending !== request) return;
      status.textContent = result.configured
        ? 'SpicyChat adapter configured. Session authorization and an actual reply remain unverified.'
        : 'SpicyChat adapter is not configured on this host. No fallback or generation was attempted.';
    } catch {
      if (active && pending === request) status.textContent = 'Route configuration unavailable. No fallback or generation was attempted.';
    } finally {
      clearTimeout(timer);
      if (active && pending === request) { pending = null; button.disabled = false; }
    }
  };
  button.addEventListener('click', onInspect);
  const roomButtons = [...root.querySelectorAll('[data-hearthaven-room]')];
  const onNavigate = event => { if (active) navigate?.(event.currentTarget.dataset.hearthavenRoom); };
  roomButtons.forEach(element => element.addEventListener('click', onNavigate));
  return () => {
    active = false;
    pending?.abort();
    pending = null;
    button.removeEventListener('click', onInspect);
    roomButtons.forEach(element => element.removeEventListener('click', onNavigate));
  };
}
