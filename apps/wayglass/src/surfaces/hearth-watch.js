// Rowan-side Hearthaven experiment. One deterministic reducer for view, storage and replay.
export const key = 'wayglass.hearth-watch.v1';
export const start = () => ({
  tick:0, lamps:[74,32,56,85], shutter:false, wind:false,
  keepers:[{x:0,goal:null,tended:0},{x:3,goal:null,tended:0}]
});

// A central screen occludes paths across the middle of the room.
export function sense(s,x) {
  return s.lamps.map((v,i)=>s.shutter && (x<1.5)!==(i<1.5) ? 0 : v/(1+(i-x)**2));
}
// Both policies use local readings. There is no other-keeper input.
const profiles=[
  {floor:0.5,limit:46,travel:0,recall:3},
  {floor:4,limit:42,travel:4,recall:1}
];
function sample(s,x,profile){
  return sense(s,x).map(v=>profile && v<profile.floor ? 0 : v);
}
export function witness(s,distinct=false) {
  const [a,b]=s.keepers.map((k,i)=>sample(s,k.x,distinct && profiles[i]));
  const energy=a.concat(b).reduce((n,v)=>n+v*v,0);
  return {a,b,agreement:energy ? 1-a.reduce((n,v,i)=>n+(v-b[i])**2/2,0)/(energy+1e-12) : null};
}

// Policy gets its own memory and light samples only. Dark is ambiguous.
export function choose(k,reading,profile=null) {
  let goal=k.goal;
  let missed=0;
  if(profile && goal!==null && !reading[goal]){
    missed=(k.missed??0)+1;
    if(missed>profile.recall){goal=null;missed=0}
  }
  if(profile) k={...k,goal,missed};
  if(goal===null){
    const level=reading.map((v,i)=>v*(1+(i-k.x)**2));
    const candidates=level.map((v,i)=>({v,i})).filter(o=>o.v>0 && o.v<(profile?.limit??44));
    const score=o=>o.v+(profile?.travel??0)*Math.abs(o.i-k.x);
    candidates.sort((a,b)=>score(a)-score(b) || Math.abs(a.i-k.x)-Math.abs(b.i-k.x));
    goal=candidates[0]?.i ?? null;
  }
  if(goal===null) return {...k};
  if(k.x===goal) return {...k,goal:null,tended:k.tended+1};
  return {...k,x:k.x+Math.sign(goal-k.x),goal};
}

export function step(s,action) { return advance(s,action,false) }
function advance(s,action,distinct) {
  if(action==='wind'||action==='shutter') return {...s,[action]:!s[action]};
  if(Number.isInteger(action)&&action>=0&&action<4)
    return {...s,lamps:s.lamps.map((v,i)=>i===action?(v?0:95):v)};
  if(action!=='tick') throw Error('Unknown room input');
  const lamps=s.lamps.map((v,i)=>Math.max(0,v-2-(s.wind&&(!s.shutter||i<2)?6:0)));
  const scene={...s,lamps};
  const keepers=s.keepers.map((k,i)=>{
    const profile=distinct?profiles[i]:null;
    return choose(k,sample(scene,k.x,profile),profile);
  });
  // Both decide from the same instant. Only then change the light.
  keepers.forEach((k,i)=>{if(k.tended>s.keepers[i].tended) lamps[k.x]=100});
  return {...scene,tick:s.tick+1,keepers};
}
export function replay(log) { return log.reduce(step,start()); }

// A shared journey counts only when BOTH keepers moved on this tick.
export function track(previous,action,distinct){
  const {state,moves,shared,alongside}=previous;
  const next=advance(state,action,distinct);
  const [a,b]=next.keepers;
  const moving=a.x!==state.keepers[0].x && b.x!==state.keepers[1].x;
  const paired=moving && a.goal===b.goal;
  const together=paired && a.x===b.x && state.keepers[0].x===state.keepers[1].x;
  return {state:next,moves:moves+Number(moving),shared:shared+Number(paired),
    alongside:alongside+Number(together),paired,together};
}
export function trial(log,distinct){
  return log.reduce((prev,action)=>track(prev,action,distinct),
    {state:start(),moves:0,shared:0,alongside:0,paired:false,together:false});
}

const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const left=i=>145+i*170;
export function picture(s) {
  return `<svg viewBox="0 0 800 430" role="img" aria-label="Hearthaven at moonrise, with four hanging lamps and two small keepers" xmlns="http://www.w3.org/2000/svg">
  <defs>
  <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#071730"/><stop offset=".6" stop-color="#475780"/><stop offset="1" stop-color="#feaf81"/></linearGradient>
  <linearGradient id="water" x2="0" y2="1"><stop stop-color="#468598"/><stop offset="1" stop-color="#11203e"/></linearGradient>
  <radialGradient id="lit"><stop stop-color="#fffcd4"/><stop offset=".22" stop-color="#ffc56c" stop-opacity=".84"/><stop offset="1" stop-color="#f0852b" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="224" fill="url(#dusk)"/>
  ${repeat(90,i=>`<circle cx="${i*293%800}" cy="${i*i*71%163}" r="${i%3*.45+.5}" fill="#f4edcf" opacity=".8"/>`)}
  <circle cx="520" cy="107" r="91" fill="url(#lit)" opacity=".34"/>
  <circle cx="520" cy="107" r="37" fill="#fff2cf"/>
  <path fill="#284355" d="M0 154L146 186 215 168 276 197 392 215 595 188 650 154 800 100V227H0Z"/>
  <path fill="#12293d" d="M0 146L110 179 176 191 267 206 330 225H0ZM800 181L734 178 611 205 567 222H800Z"/>
  <rect y="220" width="800" height="103" fill="url(#water)"/>
  ${repeat(48,i=>`<path d="M${(i*103+s.tick*(s.wind?9:2))%800} ${222+i*37%93}h${10+i%8*6}" stroke="#a3ece0" opacity=".36"/><path d="M${492+i*17%45} ${221+i*2}h${7+i%9*4}" stroke="#ffe8bb" opacity=".52"/>`)}
  <path fill="#101523" fill-rule="evenodd" d="M0 0H800V430H0Z M62 315V144Q400 -105 738 144V315Z"/>
  ${repeat(3,i=>`<path d="M${60-9*i} 315V144Q400 ${-110-16*i} ${740+9*i} 144V315" fill="none" stroke="${['#c79056','#5b4440','#986544'][i]}" stroke-width="${3+i}"/>`)}
  <path d="M0 315H800V430H0Z" fill="#392937"/>
  ${repeat(19,i=>`<path stroke="#201825" stroke-width="3" d="M${40*i} 315L${55*i-140} 430"/>`)}
  <path stroke="#937058" stroke-width="5" d="M0 316H800"/>
  ${s.shutter?'<path d="M368 50H432V357H368Z" fill="#193a3f" stroke="#d1a875" stroke-width="4"/><path d="M400 75L422 175 400 280 378 175Z" fill="none" stroke="#75cabc"/>':''}
  ${s.lamps.map((v,i)=>`<g transform="translate(${left(i)} 179)">
    <path stroke="#ceb887" stroke-width="3" d="M0 -180V-25"/>
    <circle r="114" fill="url(#lit)" opacity="${v/100}"/>
    <ellipse cy="165" rx="102" ry="32" fill="url(#lit)" opacity="${v/155}"/>
    <path d="M0 -37L22 -15 15 22 0 32 -15 22 -22 -15Z" fill="#1b2330" stroke="#d5a370" stroke-width="3"/>
    <path d="M0 -25L15 -10 10 17 0 22 -10 17 -15 -10Z" fill="#ffda89" opacity="${v/100}"/>
    <path d="M0 -17L5 0 0 13 -5 0Z" fill="${v?'#fffbe5':'#273444'}"/>
  </g>`).join('')}
  ${s.keepers.map((k,i)=>`<g transform="translate(${left(k.x)+(i?25:-25)} ${i?354:343})">
    <ellipse rx="31" ry="8" fill="#120e21" opacity=".7"/>
    <path d="M-23 0Q-17 -57 0 -48Q21 -44 23 0Q0 9 -23 0" fill="${i?'#b27041':'#288b88'}" stroke="#192133" stroke-width="3"/>
    <path d="M-23 -32Q-29 -65 0 -77Q27 -66 22 -32Q0 -21 -23 -32" fill="${i?'#e99b60':'#70c7bb'}"/>
    <ellipse cy="-47" rx="17" ry="13" fill="#101928"/><path d="M-6 -50v6M6 -50v6" stroke="#fff1be" stroke-width="4"/>
    <path d="M-4 -17L0 -24 4 -17 0 -10Z" fill="#ffedba"/>
  </g>`).join('')}
  <ellipse cx="400" cy="430" rx="215" ry="42" fill="#6b4640" stroke="#b98460" stroke-width="4"/>
  ${repeat(4,i=>`<g transform="translate(${294+70*i} ${i===0||i===3?409:402})"><circle cx="12" cy="5" r="6" stroke="#ebce98" stroke-width="3" fill="none"/><path d="M-13 0Q-12 23 0 20Q12 23 13 0" fill="#eddcb5"/><ellipse rx="13" ry="4" fill="#502f26" stroke="#fce2ad" stroke-width="2"/></g>`)}
  </svg>`;
}

export function mountHearthWatch(root) {
  const host=document.createElement('section');
  host.className='wg-surface';
  root.replaceChildren(host);
  const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML=`<style>
    :host{display:block;overflow:auto;background:#081822;color:#e3efeb;font:16px/1.5 system-ui;height:100%;min-height:0}
    article{max-width:860px;margin:auto;padding:clamp(12px,3vw,30px)}
    h1{font:normal clamp(30px,5vw,47px) Georgia;margin:8px 0}
    small,summary{color:#f4d39f} svg{width:100%;display:block;border-radius:14px}
    button{border:1px solid #527c83;background:#112f3c;border-radius:10px;color:inherit;font:inherit;min-height:46px;padding:9px 13px;cursor:pointer}
    button[aria-pressed=true],#go{background:#a3e5d4;color:#112632}
    :focus-visible{outline:3px solid #ffc56c;outline-offset:3px}
    nav,#lights{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
    #lights button{flex:1 1 70px;padding:6px}
    #compare{border-top:1px solid #527c83}output{color:#a3e5d4}p{margin:10px 0}summary{cursor:pointer}
  </style><article>
  <small>WAYGLASS　 /　 HEARTHAVEN</small>
  <h1>The lantern watch</h1>
  <p>Four cups wait by the sea. Two keepers tend the lamps. Close the screen, darken one side, then let the wind in.</p>
  <nav aria-label="Choose the watch to view"><button id="original">Original pair</button><button id="distinct">Different traits</button><button id="skip">Advance 30 ticks</button></nav>
  <div id="view"></div>
  <nav><button id="dimension">Open 3D</button><label id="angle" hidden>Lean <input id="lean" type="range" min="-100" max="100" value="0"></label></nav>
  <div id="renderNote" role="status"></div><div id="lights">${repeat(4,i=>`<button data-lamp="${i}"></button>`)}</div>
  <nav><button id="go">Run watch</button><button id="tick">One tick</button><button id="wind"></button><button id="shutter"></button></nav>
  <output id="clock" aria-live="off"></output><p id="keepers"></p>
  <p id="status" role="status"></p>
  <div id="compare"></div>
  <details><summary>How their choices differ</summary>
  <p>Both watches start together and receive the same taps and weather. Switch views at any moment. Each watch keeps the consequences of its own decisions. A tap toggles a lamp relative to that watch.</p>
  <p>Teal notices readings from 0.5, seeks the dimmest lamp below 46 and remembers it through three missed readings. Amber needs 4, seeks lamps below 42 and adds four brightness units per step when ranking them, favouring shorter trips. Amber remembers through one missed reading.</p>
  <p>Shared destination counts ticks when both move towards the same lamp. Side by side counts the subset where they also start and finish that step together. Neither can read the other's intentions. The totals cover your whole watch.</p></details>
  <details><summary>DEEP · compare sightlines</summary><p id="signals"></p>
  <p>Each lamp loses two units per tick. Wind costs six more on exposed lamps. A closed screen shelters the right side and blocks sight across the centre. Each keeper sees brightness divided by one plus squared distance in lamp spaces.</p>
  <p>These are rule-driven inhabitants. In the original pair each remembers the dimmest visible lamp below 44, walks one space per tick and refills it on arrival. A remembered target can still be tended in darkness. A keeper with no target waits. Tap a lamp to extinguish or relight it.</p>
  <p>Shared coherence compares the two light readings using Hearthgate v1.8. Two blank readings give no information. The watch starts paused and time stops on leaving. This rehearsal saves its own history in this browser.</p></details>
  <nav><button id="back">Undo last action</button><button id="save">Export watch</button><button id="return">Return to Commons</button></nav>
  </article>`;
  const get=id=>shadow.getElementById(id);
  let log=[],s=start(),timer=null,writable=true;
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'[]');
    if(!Array.isArray(saved)) throw Error();
    s=replay(saved); log=saved;
  }catch{writable=false;get('status').textContent='Storage unavailable or damaged. Original preserved. Export to keep this session.'}
  let original=trial(log,false),different=trial(log,true),distinct=false;
  try{distinct=localStorage.getItem(key+'.view')==='different'}catch{}
  function select(value){
    pause();distinct=value;
    try{localStorage.setItem(key+'.view',value?'different':'original')}catch{}
    paint();
  }
  get('original').onclick=()=>select(false);
  get('distinct').onclick=()=>select(true);
  let live=null,closed=false;
  function fallback(message=''){
    live?.destroy();live=null;
    get('dimension').textContent='Open 3D';get('angle').hidden=true;
    get('renderNote').textContent=message;
    get('view').innerHTML=picture(s);
  }
  get('dimension').onclick=async()=>{
    if(live)return fallback();
    const button=get('dimension');button.disabled=true;
    get('renderNote').textContent='Preparing the room…';
    try{
      const {stage}=await import('./hearth-stage.js');
      const response=await fetch(import.meta.env.BASE_URL+'Hearthaven.glb');
      if(!response.ok)throw Error('Missing asset');
      const bytes=await response.arrayBuffer();
      if(closed)return;
      const next=await stage(get('view'),bytes,()=>fallback('Graphics context lost. The watch continues in 2D.'));
      if(closed){next.destroy();return}
      live=next;button.textContent='Show 2D';get('angle').hidden=false;get('renderNote').textContent='';
      const slider=get('lean');
      slider.oninput=()=>live?.lean(Number(slider.value)/100);
      live.canvas.onpointerdown=e=>live?.canvas.setPointerCapture(e.pointerId);
      live.canvas.onpointermove=e=>{
        if(!live?.canvas.hasPointerCapture(e.pointerId))return;
        const rect=live.canvas.getBoundingClientRect();
        slider.value=Math.round(200*(e.clientX-rect.left)/rect.width-100);slider.oninput();
      };
      live.paint(s);slider.oninput();
    }catch(err){if(!closed)fallback('3D needs WebGL 2 and Hearthaven.glb. Your watch remains available in 2D.')}
    finally{button.disabled=false}
  };
  function paint(){
    const active=distinct?different:original;
    s=active.state;
    get('original').ariaPressed=String(!distinct);
    get('distinct').ariaPressed=String(distinct);
    const summary=(title,r)=>'<p><strong>'+title+'</strong> · Both moved '+r.moves+' times · Shared destination '+r.shared+' · Side by side '+r.alongside+'</p>';
    get('compare').innerHTML=summary('Original',original)+summary('Different traits',different);
    if(live)live.paint(s);else get('view').innerHTML=picture(s);
    shadow.querySelectorAll('[data-lamp]').forEach((b,i)=>{
      b.textContent='Lamp '+(i+1)+' · '+s.lamps[i];
      b.setAttribute('aria-label',(s.lamps[i]?'Extinguish':'Relight')+' lamp '+(i+1)+', level '+s.lamps[i]);
    });
    for(const id of ['wind','shutter'])get(id).setAttribute('aria-pressed',String(s[id]));
    get('wind').textContent=s.wind?'Wind on':'Wind off';
    get('shutter').textContent=s.shutter?'Screen closed':'Screen open';
    get('clock').textContent='Tick '+s.tick+' · '+(timer===null?'Paused':'Watching');
    get('keepers').textContent=s.keepers.map((k,i)=>(i?'Amber':'Teal')+' at '+(k.x+1)+(k.goal===null?' · resting':' → lamp '+(k.goal+1))+' · tended '+k.tended).join('   /   ');
    if(active.paired)get('keepers').textContent+=active.together?' · Walking side by side':' · Same destination';
    const {a,b,agreement}=witness(s,distinct);
    get('signals').textContent='Teal ['+a.map(Math.round).join(', ')+'] · Amber ['+b.map(Math.round).join(', ')+'] · Coherence '+(agreement===null?'unavailable':agreement.toFixed(4));
    get('back').disabled=!log.length;
  }
  function persist(){
    if(writable)try{localStorage.setItem(key,JSON.stringify(log))}
    catch{writable=false;get('status').textContent='Saving stopped. Export to keep this watch.'}
    paint();
  }
  function act(action,count=1){
    for(let i=0;i<count;i++){
      original=track(original,action,false);different=track(different,action,true);log.push(action);
    }
    persist();
  }
  get('skip').onclick=()=>{pause();act('tick',30)};
  function pause(){clearInterval(timer);timer=null;get('go').textContent='Run watch';paint()}
  get('go').onclick=()=>{
    if(timer!==null)return pause();
    timer=setInterval(()=>act('tick'),1200);get('go').textContent='Pause';paint();
  };
  get('tick').onclick=()=>{pause();act('tick')};
  for(const id of ['wind','shutter'])get(id).onclick=()=>act(id);
  shadow.querySelectorAll('[data-lamp]').forEach((b,i)=>b.onclick=()=>act(i));
  get('back').onclick=()=>{pause();log.pop();original=trial(log,false);different=trial(log,true);persist()};
  get('save').onclick=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify({version:key,math_spine:'hearthgate.math-spine/v1.8',log,state:s,witness:witness(s,distinct),view:distinct?"different":"original",trials:{original,different},profiles})],{type:'application/json'}));
    link.download='hearth-watch.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  };
  get('return').onclick=()=>{pause();globalThis.__wayglassOS.mount('wayglass:commons')};
  const hide=()=>{if(document.hidden)pause()};
  document.addEventListener('visibilitychange',hide);
  globalThis.addEventListener('wayglass:feather-request',pause);
  paint();
  return {surface_id:'wayglass:hearth-watch',destroy(){
    closed=true;live?.destroy();clearInterval(timer);
    document.removeEventListener('visibilitychange',hide);
    globalThis.removeEventListener('wayglass:feather-request',pause);
    host.remove();
  }};
}
