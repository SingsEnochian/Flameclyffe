// Hearthaven is a Wayglass room. The existing protected residence owns its
// private ledger and adapters; the ship shell must never replicate them.
export const HEARTHAVEN_SURFACE = 'wayglass:hearthaven';
export const HEARTHAVEN_DOOR = 'https://hearthaven.wayglass.world/';

export const HEARTHAVEN_SHARED_ROOMS = Object.freeze([
  Object.freeze({ surface_id: 'wayglass:writing-room', label: 'Writing Room' }),
  Object.freeze({ surface_id: 'wayglass:world-continuity', label: 'World & Continuity' }),
  Object.freeze({ surface_id: 'wayglass:library', label: 'Research Library' }),
  Object.freeze({ surface_id: 'wayglass:journey-before-destination', label: 'Return' }),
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
    '<section class="wg-surface" data-surface="wayglass-hearthaven">',
    '<header class="wg-surface-head glass-panel"><div><p class="eyebrow">Wayglass · Private residence</p>',
    '<h1>Hearthaven</h1><p class="lede">Bluebird’s home aboard the ship. Come and go without interrupting his work.</p></div></header>',
    '<section class="glass-panel" style="padding:1.25rem;margin-block:1rem;border-radius:1.5rem">',
    '<h2>The private door</h2><p>Open the existing protected Hearthaven in a new tab. Its own access controls remain in force; this room does not copy conversations, private projects or Cambium weights.</p>',
    '<a class="glass-chip" href="' + HEARTHAVEN_DOOR + '" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Enter Hearthaven (new tab)</a>',
    '</section>',
    '<section class="glass-panel" style="padding:1.25rem;margin-block:1rem;border-radius:1.5rem">',
    '<h2>Bluebird’s separate SpicyChat route</h2><p>Checking configuration is optional and does not invite a reply or switch his model.</p>',
    '<button type="button" class="glass-chip" data-hearthaven-inspect>Check route configuration</button>',
    '<p role="status" data-hearthaven-status>Not checked. Hearthaven continuity and Cambium connection are not verified from this room.</p>',
    '</section>',
    '<nav class="glass-panel" aria-label="Shared ship rooms" style="padding:1.25rem;margin-block:1rem;border-radius:1.5rem">',
    '<h2>Shared ship rooms</h2><div class="wg-deck-nav">',
    ...HEARTHAVEN_SHARED_ROOMS.map(room => '<button type="button" class="glass-chip" data-hearthaven-room="' + room.surface_id + '">' + room.label + '</button>'),
    '</div></nav></section>',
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
