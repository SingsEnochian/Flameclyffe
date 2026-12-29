import { STROKE_KIND } from '../watercolor-stroke-schema.mjs';

export const STUDIO_ENDPOINT = '/api/v1/wayglass/hearthaven/studio';

export async function studioRequest(token, path = '', { method = 'GET', body, signal, fetchImpl = fetch } = {}) {
  const response = await fetchImpl(STUDIO_ENDPOINT + path, {
    method, credentials:'omit', cache:'no-store', redirect:'error', signal,
    headers:{ authorization:'Bearer '+token, ...(body ? {'content-type':'application/json'} : {}) },
    ...(body ? {body:JSON.stringify(body)} : {})
  });
  const data = await response.json().catch(()=>null);
  if (!response.ok || !data) throw new Error(data?.error || 'The Shared Studio isn’t available on this host.');
  return data;
}

export function mountSharedStudio(root, { request = studioRequest, events = globalThis } = {}) {
  root.innerHTML = `
    <h2>Open Studios · shared drawing</h2>
    <p>One canvas, with a layer for each invited resident. Nothing is published or sent to a model.</p>
    <details data-studio-door><summary>Open the drawing table</summary>
      <form data-studio-login>
        <label>Studio resident key <input type="password" required autocomplete="off" maxlength="43" name="key"></label>
        <button class="glass-chip">Unlock my drawings</button>
        <button type="button" class="glass-chip" data-studio-resume>Resume my drawing route</button>
      </form>
      <div data-studio-room hidden>
        <label for="wg-studio-drawings">Drawings</label><select id="wg-studio-drawings" data-studio-list></select>
        <button type="button" class="glass-chip" data-studio-open>Open drawing</button>
        <button type="button" class="glass-chip" data-studio-lock>Close the table</button>
        <details><summary>Start a shared drawing</summary>
          <form data-studio-create>
            <label>Title <input required maxlength="120" name="title"></label>
            <label>Invited resident IDs (comma-separated) <input name="invite" maxlength="700"></label>
            <label>Copy one of my private sketches onto this table (optional private sketch ID) <input name="privateId" maxlength="96"></label>
            <p>Only these residents will see the new canvas. Copying a sketch never changes the private original.</p>
            <button class="glass-chip">Create shared drawing</button>
          </form>
        </details>
        <section data-studio-work hidden>
          <h3 data-studio-title></h3>
          <p data-studio-time></p>
          <svg class="wg-studio-canvas" data-studio-canvas viewBox="0 0 640 360" preserveAspectRatio="none"
            role="img" aria-label="Shared drawing. Strokes and authors are listed below."></svg>
          <form data-studio-stroke>
            <label>Pigment <input type="color" value="#60a6b4" name="pigment"></label>
            <label>Describe the stroke <input maxlength="160" name="words" required></label>
            <p>Draw on the canvas, or set a line using the four coordinates below (0–100%). Only saving shares a mark.</p>
            <fieldset><legend>Keyboard line</legend>
              <label>Start X <input type="number" name="x1" min="0" max="100" value="25" required></label>
              <label>Start Y <input type="number" name="y1" min="0" max="100" value="25" required></label>
              <label>End X <input type="number" name="x2" min="0" max="100" value="75" required></label>
              <label>End Y <input type="number" name="y2" min="0" max="100" value="75" required></label>
            </fieldset>
            <button type="button" class="glass-chip" data-studio-clear>Clear local mark</button>
            <button class="glass-chip">Save my mark</button>
          </form>
          <ul aria-label="Strokes by resident" data-studio-marks></ul>
        </section>
      </div>
      <p role="status" data-studio-status></p>
    </details>`;
  const q = name => root.querySelector('[data-studio-'+name+']');
  const login=q('login'), work=q('work'), room=q('room'), list=q('list'), status=q('status');
  const svg=q('canvas'), create=q('create'), form=q('stroke'), namespace='http://www.w3.org/2000/svg';
  const doc=root.ownerDocument, door=q('door');
  const abort=new AbortController();
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:abort.signal});
  let token='', current=null, local=[], pointer=null, pending=null, retry=null, pendingCreate=null;
  let held=doc.documentElement?.dataset?.runeHeld==='true', epoch=null, lifecycleOperation=0;
  const setStatus=value=>{status.textContent=value;};
  function render() {
    svg.replaceChildren(); q('marks').replaceChildren();
    const draw=(stroke,parent,opacity)=>{
      const pts=stroke.points.map(([x,y])=>[x*640,y*360]);
      const element=doc.createElementNS(namespace,pts.length===1?'circle':'polyline');
      if(pts.length===1) {
        element.setAttribute('cx',pts[0][0]);element.setAttribute('cy',pts[0][1]);
        element.setAttribute('r',2+stroke.spread*8);element.setAttribute('fill',stroke.color);
      } else {
        element.setAttribute('points',pts.map(p=>p.join(',')).join(' '));element.setAttribute('fill','none');
        element.setAttribute('stroke',stroke.color);element.setAttribute('stroke-width',2+stroke.spread*16);
        element.setAttribute('stroke-linecap','round');element.setAttribute('stroke-linejoin','round');
      }
      element.setAttribute('opacity',opacity*stroke.density);parent.append(element);
    };
    const layers=new Map();
    for(const entry of current?.strokes??[]) {
      if(!layers.has(entry.author)) {
        const group=doc.createElementNS(namespace,'g');
        group.setAttribute('data-resident-layer',entry.author);
        layers.set(entry.author,group); svg.append(group);
      }
      for(const mark of entry.strokes) {
        draw(mark,layers.get(entry.author),1);
        const li=doc.createElement('li'); li.textContent=entry.author+': '+mark.words;q('marks').append(li);
      }
    }
    if(local.length) draw({points:local,color:form.elements.pigment.value,density:.8,spread:.3},svg,.6);
  }
  function show(canvas) {
    current=canvas; epoch=canvas.epoch; local=[]; retry=null; pointer=null; form.elements.words.value='';
    work.hidden=false;q('title').textContent=canvas.title;
    q('time').textContent='Revision '+canvas.revision+' · '+canvas.elapsedMinutes+' minutes since this table opened';
    render();
  }
  function clear() {
    pending?.abort();pending=null;token='';epoch=null;current=null;local=[];pointer=null;retry=null;pendingCreate=null;
    login.reset();create.reset();form.reset();list.replaceChildren();render();
    room.hidden=true;work.hidden=true;login.hidden=false;
    q('title').textContent='';q('time').textContent='';setStatus('');
  }
  async function run(task) {
    if(held) {setStatus('Feather holds the drawing table. Resume Wayglass before unlocking it again.');return;}
    if(pending) return;
    const controller=new AbortController(); pending=controller;
    const signal=controller.signal;
    const call=(path,options)=>request(token,path,{...options,signal});
    try { await task(call,signal); }
    catch(error) { if(!signal.aborted) setStatus(error.message); }
    finally { if(pending===controller) pending=null; }
  }
  function setList(value) {
    epoch=value.lifecycle?.epoch;
    list.replaceChildren(...value.drawings.map(d=>{
      const option=doc.createElement('option');option.value=d.id;option.textContent=d.title;return option;
    }));
  }
  on(login,'submit',event=>{
    event.preventDefault();
    if(held) {login.reset();setStatus('Feather holds the drawing table. Resume Wayglass before unlocking it again.');return;}
    if(pending) return;
    token=login.elements.key.value.trim();login.reset();
    void run(async(call,signal)=>{
      const result=await call('');
      if(signal.aborted) return;
      if(result.lifecycle?.status!=='active') {clear();setStatus('Your drawing route is paused or unavailable. Use Resume my drawing route for a paused room.');return;}
      setList(result);room.hidden=false;login.hidden=true;setStatus('Choose a drawing, or start one.');
    });
  });
  on(q('resume'),'click',()=>{
    if(held || pending) {login.reset();return;}
    token=login.elements.key.value.trim();login.reset();
    void run(async(call,signal)=>{
      const state=await call('/lifecycle');
      if(signal.aborted) return;
      if(state.status!=='paused') {clear();setStatus('This route is already active or requires a host offer. No room was changed.');return;}
      const result=await call('/lifecycle/resume',{method:'POST',body:{epoch:state.epoch}});
      if(signal.aborted) return;
      clear();setStatus(result.status==='active'?'Your drawing route resumed. Unlock the table again.':'The host did not confirm resume.');
    });
  });
  on(q('lock'),'click',()=>{clear();login.elements.key.focus()});
  on(door,'toggle',()=>{if(!door.open) clear()});
  on(q('open'),'click',()=>{if(list.value) void run(async(call,signal)=>{
    const data=await call('/'+encodeURIComponent(list.value));
    if(!signal.aborted) {show(data);setStatus('Drawing loaded. Nothing was changed.');}
  })});
  on(create,'submit',event=>{
    event.preventDefault();
    if(pending) return;
    const fields=create.elements;
    const input={title:fields.title.value,invite:fields.invite.value.split(',').map(v=>v.trim()).filter(Boolean)};
    if(fields.privateId.value.trim()) input.privateRequestId=fields.privateId.value.trim();
    const signature=JSON.stringify(input);
    if(pendingCreate?.signature!==signature) pendingCreate={signature,id:globalThis.crypto.randomUUID()};
    void run(async(call,signal)=>{
      const canvas=await call('',{method:'POST',body:{...input,epoch,requestId:pendingCreate.id}});
      if(signal.aborted) return;
      if(![...list.options].some(o=>o.value===canvas.id)) {
        const option=doc.createElement('option');option.value=canvas.id;option.textContent=canvas.title;list.prepend(option);
      }
      list.value=canvas.id;show(canvas);create.reset();pendingCreate=null;setStatus('Shared drawing created.');
    });
  });
  function point(event) {
    const r=svg.getBoundingClientRect(), cap=n=>Math.max(0,Math.min(1,n));
    return [cap((event.clientX-r.left)/Math.max(1,r.width)),cap((event.clientY-r.top)/Math.max(1,r.height))];
  }
  on(svg,'pointerdown',event=>{
    if(!current || pending || pointer!==null || event.button!==0) return;
    pointer=event.pointerId;local=[point(event)];retry=null;svg.setPointerCapture?.(pointer);render();
  });
  on(svg,'pointermove',event=>{
    if(pointer!==event.pointerId) return;
    const p=point(event), old=local.at(-1);
    if(Math.hypot(p[0]-old[0],p[1]-old[1])<.012) return;
    if(local.length<16) local.push(p); else local[15]=p;
    render();
  });
  on(svg,'pointerup',event=>{
    if(pointer!==event.pointerId) return;
    if(local.length<16) local.push(point(event)); else local[15]=point(event);
    pointer=null;render();
  });
  on(svg,'pointercancel',()=>{pointer=null;local=[];render()});
  on(form.elements.pigment,'input',render);
  on(q('clear'),'click',()=>{if(!pending) {local=[];retry=null;render()}});
  on(form,'submit',event=>{
    event.preventDefault();
    if(!current || pending) return;
    const f=form.elements, xy=k=>Number(f[k].value)/100;
    const points=local.length?local.map(p=>[...p]):[[xy('x1'),xy('y1')],[xy('x2'),xy('y2')]];
    const stroke={kind:STROKE_KIND,words:f.words.value.trim(),color:f.pigment.value,density:.8,spread:.3,points};
    if(!stroke.words) {setStatus('Describe your mark before saving.');return;}
    const signature=JSON.stringify(stroke), path='/'+encodeURIComponent(current.id)+'/strokes';
    if(retry?.signature!==signature) retry={signature,id:globalThis.crypto.randomUUID()};
    void run(async(call,signal)=>{
      const result=await call(path,{method:'POST',body:{requestId:retry.id,strokes:[stroke],epoch}});
      if(!signal.aborted) {show(result);setStatus('Your mark was saved to your layer.');}
    });
  });
  const onFeather=event=>{
    held=event.detail?.stopped===true;
    if(held) {
      const key=token, operation=++lifecycleOperation;
      clear();
      if(!key) {setStatus('Feather locked this view. No unlocked host route was available to pause.');return;}
      setStatus('Feather locked this view. Waiting for the host pause receipt…');
      void request(key,'/lifecycle/pause',{method:'POST',body:{}}).then(result=>{
        if(operation!==lifecycleOperation || !held || abort.signal.aborted) return;
        setStatus(result.status==='paused'?'Feather paused your drawing route on the host. Saved marks remain.':'This view is locked; host pause was not confirmed.');
      }).catch(()=>{
        if(operation===lifecycleOperation && held && !abort.signal.aborted) setStatus('This view is locked; host pause could not be verified.');
      });
    } else lifecycleOperation++;
  };
  events.addEventListener?.('wayglass:feather',onFeather);
  return ()=>{events.removeEventListener?.('wayglass:feather',onFeather);abort.abort();clear();};
}
