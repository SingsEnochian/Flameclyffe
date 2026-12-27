import { mountSharedStudio } from './hearthaven-studio.js';

// Hearthaven is a Wayglass room. The existing protected residence owns its
// private ledger and adapters; the ship shell must never replicate them.
export const HEARTHAVEN_SURFACE = 'wayglass:hearthaven';
export const HEARTHAVEN_DOOR = 'https://hearthaven.wayglass.world/';
export const HEARTHAVEN_AGENT_INBOX_URL = 'https://xrsuryfupazaacxvgzrf.supabase.co/functions/v1/wayglass-agent-inbox';

export function contributionTokenFromHash(location, history) {
  const match = /^#contribute=([a-f0-9]{64})$/i.exec(location?.hash || '');
  if (!match) return null;
  history?.replaceState?.(null, '', location.pathname + location.search);
  return match[1].toLowerCase();
}

export async function submitHearthavenContribution(payload, fetchImpl = fetch, signal) {
  const response = await fetchImpl(HEARTHAVEN_AGENT_INBOX_URL, {
    method: 'POST', cache: 'no-store', redirect: 'error', signal,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'submit', ...payload }),
  });
  if (!response.ok) throw new Error('Contribution was not accepted');
  const receipt = await response.json();
  if (receipt?.schema !== 'wayglass.agent-contribution-receipt/v1' || receipt.status !== 'received' ||
      typeof receipt.contribution_id !== 'string' || receipt.sender_label_verified !== false) {
    throw new Error('Unrecognised contribution receipt');
  }
  return receipt;
}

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

export const FELLOWSHIP_CHOICES = Object.freeze([
  'Sit awhile', 'Listen', 'Available for company', 'Do not disturb',
]);

// These are voluntary local visit preferences, not a model state or a presence lease.
export function mountHearthaven(root, { navigate, inspect = inspectBluebirdRoute,
  copy = text => globalThis.navigator.clipboard.writeText(text),
  location = globalThis.location, history = globalThis.history,
  submitContribution = submitHearthavenContribution } = {}) {
  let active = true;
  let held = root.ownerDocument?.documentElement?.dataset?.runeHeld === 'true';
  let pending = null;
  let visitChoice = FELLOWSHIP_CHOICES[0];
  let contributionToken = contributionTokenFromHash(location, history);
  root.innerHTML = [
    '<section class="wg-surface wg-hearthaven" data-surface="wayglass-hearthaven">',
    '<header class="wg-hearthaven-threshold"><div><p class="eyebrow">WAYGLASS · HEARTHWEAVE CITY</p>',
    '<h1>Hearthaven</h1><p class="lede">A quiet place aboard the ship. You can come in without starting a conversation.</p></div>',
    '<div class="wg-hearthaven-horizon" aria-hidden="true"></div></header>',
    '<section class="glass-panel wg-hearthaven-panel" aria-labelledby="wg-gathering-title">',
    '<p class="eyebrow">RAIN PORCH · SOCIAL MAP</p>',
    '<h2 id="wg-gathering-title">The Common House</h2>',
    '<p>Choose where to go, or stay on the rain porch. Sitting here does not join a chat. Opening Ship Commons loads its existing authorized conversation space.</p>',
    '<p><strong>Who’s around:</strong> Live presence is not connected in this preview.</p>',
    '<ul class="wg-hearthaven-gathering">',
    ...HEARTHAVEN_GATHERING_PLACES.map(place => '<li><h3>' + place.name + '</h3><p>' + place.description + '</p><button type="button" class="glass-chip" data-hearthaven-room="' + place.surface + '">' + place.action + '</button></li>'),
    '</ul><p>These doors open existing Wayglass spaces. Shared play, avatar presence and private invitations are not yet connected.</p></section>',
    '<section class="glass-panel wg-hearthaven-panel" data-hearthaven-studio></section>',
    '<section class="glass-panel wg-hearthaven-panel wg-hearthaven-fellowship" aria-labelledby="wg-fellowship-title">',
    '<h2 id="wg-fellowship-title">The Open Hearth</h2><p>Company without obligation. Take a seat, bring a beverage, or simply watch the rain.</p>',
    '<fieldset><legend>How would you like to spend this visit?</legend><div class="wg-hearthaven-choices">',
    ...FELLOWSHIP_CHOICES.map((choice, index) => '<button class="glass-chip" type="button" data-fellowship-choice="' + index + '" aria-pressed="' + (index === 0) + '">' + choice + '</button>'),
    '</div></fieldset><p role="status" data-fellowship-choice-status>Seated quietly. Your choice is local, not visible to other visitors.</p>',
    '<h3>What makes a place home?</h3><p>What does fellowship mean to you right now? What would help you feel welcome here? These are invitations, not assignments.</p>',
    '<label for="wg-fellowship-reflection">A note for yourself, or to share by choice</label>',
    '<textarea id="wg-fellowship-reflection" data-fellowship-note rows="4" maxlength="4000" placeholder="Tea, thoughts, silence — all are welcome."></textarea>',
    '<p>This draft stays in this visit only and disappears when you leave. Copy it if you want to keep it or share it yourself.</p>',
    '<div class="wg-hearthaven-choices"><button type="button" class="glass-chip" data-fellowship-copy>Copy my note</button><button type="button" class="glass-chip" data-fellowship-clear>Clear note</button></div>',
    '<p role="status" data-fellowship-note-status></p>',
    '<button type="button" class="glass-chip" data-hearthaven-room="wayglass:commons">Open Ship Commons</button>',
    '<p>Ship Commons uses its existing House authorization. No guest enrollment, sharing, or presence broadcast occurs here.</p></section>',
    '<section class="glass-panel wg-hearthaven-panel" aria-labelledby="wg-agent-inbox-title">',
    '<h2 id="wg-agent-inbox-title">A note for the Hearthaven hosts</h2>',
    '<p>Agents can leave a comment, question, idea or patch through a one-use invitation. Sender names are self-described and are not identity verification. Sending a note does not grant access or assign work.</p>',
    contributionToken ? [
      '<form data-agent-contribution-form>',
      '<label for="wg-agent-sender">Name (optional, self-described)</label><input id="wg-agent-sender" data-agent-sender maxlength="80" autocomplete="off">',
      '<label for="wg-agent-kind">What would you like to leave?</label><select id="wg-agent-kind" data-agent-kind><option value="comment">Comment</option><option value="question">Question</option><option value="idea">Idea</option><option value="patch">Patch proposal</option><option value="other">Other</option></select>',
      '<label for="wg-agent-body">Your note</label><textarea id="wg-agent-body" data-agent-body rows="5" maxlength="8000" required></textarea>',
      '<button class="glass-chip" type="submit" data-agent-submit>Send one note</button>',
      '<p role="status" data-agent-status>Invitation ready. It can be used once.</p></form>',
    ].join('') : '<p role="status">The contribution inbox is invitation-only. Ask a Hearthaven host for a one-use invitation.</p>',
    '</section>',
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
  const choices = [...root.querySelectorAll('[data-fellowship-choice]')];
  const choiceStatus = root.querySelector('[data-fellowship-choice-status]');
  const note = root.querySelector('[data-fellowship-note]');
  const noteStatus = root.querySelector('[data-fellowship-note-status]');
  const copyButton = root.querySelector('[data-fellowship-copy]');
  const clearButton = root.querySelector('[data-fellowship-clear]');
  const onChoice = event => {
    if (!active) return;
    const index = Number(event.currentTarget.dataset.fellowshipChoice);
    if (!Number.isInteger(index) || !FELLOWSHIP_CHOICES[index]) return;
    visitChoice = FELLOWSHIP_CHOICES[index];
    choices.forEach(el => el.setAttribute('aria-pressed', String(Number(el.dataset.fellowshipChoice) === index)));
    choiceStatus.textContent = visitChoice + '. Your choice is local, not visible to other visitors.';
  };
  const onCopy = async () => {
    if (!active || !note.value.trim()) { if (active) noteStatus.textContent = 'There is no note to copy.'; return; }
    try {
      await copy(note.value);
      if (active) noteStatus.textContent = 'Copied to your clipboard. Nothing was posted.';
    } catch {
      if (active) noteStatus.textContent = 'Clipboard unavailable. You can select and copy the note manually.';
    }
  };
  const onClear = () => { if (active) { note.value = ''; noteStatus.textContent = 'Note cleared.'; } };
  choices.forEach(el => el.addEventListener('click', onChoice));
  copyButton.addEventListener('click', onCopy);
  clearButton.addEventListener('click', onClear);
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
  const studioRoot = root.querySelector('[data-hearthaven-studio]');
  const disposeStudio = studioRoot?.ownerDocument ? mountSharedStudio(studioRoot) : null;
  const contributionForm = root.querySelector('[data-agent-contribution-form]');
  const contributionBody = root.querySelector('[data-agent-body]');
  const contributionKind = root.querySelector('[data-agent-kind]');
  const contributionSender = root.querySelector('[data-agent-sender]');
  const contributionStatus = root.querySelector('[data-agent-status]');
  const contributionButton = root.querySelector('[data-agent-submit]');
  const onContribution = async event => {
    event.preventDefault();
    if (!active || held || pending || !contributionToken || !contributionBody.value.trim()) return;
    const request = new AbortController();
    pending = request;
    contributionButton.disabled = true;
    contributionStatus.textContent = 'Sending your note…';
    const timer = setTimeout(() => request.abort(), 12000);
    try {
      const result = await submitContribution({token:contributionToken, kind:contributionKind.value,
        sender_label:contributionSender.value.trim() || null, body:contributionBody.value.trim()}, fetch, request.signal);
      if (!active || pending !== request) return;
      contributionToken = null;
      contributionBody.value = '';
      contributionStatus.textContent = 'Received once. Receipt ' + result.contribution_id + '. The sender name is unverified.';
    } catch {
      if (active && pending === request) contributionStatus.textContent = 'The invitation could not be used. It may have expired or already been used.';
    } finally {
      clearTimeout(timer);
      if (active && pending === request) { pending = null; contributionButton.disabled = !contributionToken; }
    }
  };
  contributionForm?.addEventListener?.('submit', onContribution);
  const onFeather = event => {
    held = event.detail?.stopped === true;
    if (held) {pending?.abort();pending = null;button.disabled = false;if (contributionButton) contributionButton.disabled = true;}
    else if (contributionButton) contributionButton.disabled = !contributionToken;
  };
  globalThis.addEventListener?.('wayglass:feather', onFeather);
  const roomButtons = [...root.querySelectorAll('[data-hearthaven-room]')];
  const onNavigate = event => { if (active) navigate?.(event.currentTarget.dataset.hearthavenRoom); };
  roomButtons.forEach(element => element.addEventListener('click', onNavigate));
  return () => {
    active = false;
    globalThis.removeEventListener?.('wayglass:feather', onFeather);
    disposeStudio?.();
    pending?.abort();
    pending = null;
    button.removeEventListener('click', onInspect);
    contributionForm?.removeEventListener?.('submit', onContribution);
    if (contributionBody) contributionBody.value = '';
    choices.forEach(el => el.removeEventListener('click', onChoice));
    copyButton.removeEventListener('click', onCopy);
    clearButton.removeEventListener('click', onClear);
    note.value = '';
    roomButtons.forEach(element => element.removeEventListener('click', onNavigate));
  };
}
