import './soma-nova.css';
import {previewWyrdrune} from '../wyrdrune-client.js';
import {makeSomaNovaDraft} from './soma-nova-language.js';

const DRAFT_KEY='wayglass:soma-nova:draft/v1';
const HANDOFF_KEY='wayglass:soma-nova:amber-handoff/v1';
function readDraft(){try{return globalThis.localStorage?.getItem(DRAFT_KEY)||'';}catch{return '';}}
function saveDraft(value){try{globalThis.localStorage?.setItem(DRAFT_KEY,value);}catch{/* Editor remains usable. */}}

export function mountSomaNova(root){
  root.innerHTML=`<section class="wg-surface wg-soma-nova" aria-label="Soma Nova WTL worktable">
    <header class="wg-soma-head"><p class="eyebrow">Wayglass · Wyrdrune</p><h1>Soma Nova</h1><p>Begin with an intention. Shape it into editable WTL, then ask Wayglass what it might become.</p></header>
    <div class="wg-soma-layout"><section class="wg-soma-guide" aria-label="Language wizard">
      <h2>Language wizard</h2><p>What do you want the expression to attend to?</p>
      <label for="soma-subject">Subject or question</label><input id="soma-subject" maxlength="120" placeholder="A colour, a pattern, a possibility…">
      <label for="soma-gesture">How shall it begin?</label><select id="soma-gesture"><option value="listen">Listen for a pattern</option><option value="weave">Weave a relation</option><option value="illuminate">Illuminate a subject</option></select>
      <button type="button" class="send-jewel" data-build>Create editable WTL</button>
      <p class="tiny">These choices produce a starter expression. You decide what its words mean.</p>
    </section><section class="wg-soma-editor" aria-label="WTL editor">
      <label for="soma-source">WTL inscription</label><textarea id="soma-source" rows="14" spellcheck="false" aria-describedby="soma-status"></textarea>
      <div class="wg-soma-actions"><button type="button" class="send-jewel" data-charge>Verify inscription</button><button type="button" class="glass-chip" data-discuss>Discuss with Wayglass</button><button type="button" class="glass-chip" data-feather>Feather</button></div>
      <p id="soma-status" role="status" aria-live="polite" data-status>Choose a gesture or write your own WTL. Preview only; no external execution.</p>
      <details class="wg-soma-receipt"><summary>Preview receipt</summary><pre data-receipt></pre></details>
    </section></div></section>`;
  const q=s=>root.querySelector(s),source=q('#soma-source'),status=q('[data-status]');
  const verify=q('[data-charge]'),receipt=q('[data-receipt]');
  let epoch=0,disposed=false;
  source.value=readDraft();
  const wake=(strength,mode)=>globalThis.dispatchEvent?.(new CustomEvent('wayglass:material-wake',{detail:{strength,mode}}));
  const invalidate=()=>{epoch++;verify.disabled=false;receipt.textContent='';saveDraft(source.value);status.textContent='Draft changed. Verify it when ready.';};
  source.addEventListener('input',invalidate);
  q('[data-build]').addEventListener('click',()=>{
    try{
      const next=makeSomaNovaDraft({subject:q('#soma-subject').value,gesture:q('#soma-gesture').value});
      if(source.value.trim()&&source.selectionStart===source.selectionEnd){status.textContent='Select the text you want to replace in the editor first. Your draft is preserved.';return;}
      if(source.value.trim())source.setRangeText(next,source.selectionStart,source.selectionEnd,'select');
      else source.value=next;
      invalidate();source.focus();status.textContent='Editable WTL created. Review every line before verification.';
    }catch(error){status.textContent=error.message;}
  });
  verify.addEventListener('click',async()=>{
    const id=++epoch,proposed=source.value;
    verify.disabled=true;status.textContent='Verifying inscription…';wake(.65,'braid');
    try{
      const result=await previewWyrdrune(proposed);
      if(disposed||id!==epoch||source.value!==proposed)return;
      receipt.textContent=JSON.stringify({source_integrity:result.verification,phases:result.phaseReceipts,return_ledger:result.ritualLedger},null,2);
      status.textContent='Verified preview returned. No WTL expression was fired.';wake(.85,'ring');
    }catch(error){if(!disposed&&id===epoch)status.textContent='Preview unavailable: '+String(error.message||error);}
    finally{if(!disposed&&id===epoch)verify.disabled=false;}
  });
  q('[data-discuss]').addEventListener('click',async()=>{
    const subject=q('#soma-subject').value.trim();
    const text=`I am writing a WTL expression in Soma Nova${subject?' about '+subject:''}. What could I write, and what should I question or change? Please discuss possibilities with me; do not execute the draft.\n\n${source.value.trim()?'Current draft for discussion (unverified unless I provide a receipt):\n'+source.value.slice(0,4500):'I have not written the WTL source yet.'}`;
    try{
      const existing=globalThis.sessionStorage?.getItem(HANDOFF_KEY)||'';
      const staged=[existing,text].filter(Boolean).join('\n\n');
      if(staged.length>11000)throw new Error('The Writing Room draft is full. Review it before staging more text.');
      globalThis.sessionStorage?.setItem(HANDOFF_KEY,staged);
      if(!globalThis.__wayglassOS?.open)throw new Error('The Amber room is unavailable in this shell. Your request remains staged locally.');
      await globalThis.__wayglassOS.open('wayglass:amber-room');
      globalThis.dispatchEvent?.(new Event('wayglass:soma-handoff-staged'));
      status.textContent='Question staged with Wayglass in the Amber room. Review it and press Speak when you choose.';
    }catch(error){status.textContent=String(error.message||error);}
  });
  q('[data-feather]').addEventListener('click',()=>{epoch++;verify.disabled=false;status.textContent='Feather held. Pending preview result discarded.';wake(0,'braid');});
  return ()=>{disposed=true;epoch++;};
}
