/** Local: a to-do list card: add, tick off and bring back items of a todo.* entity. */
import {el,icon,type Hass} from './types';
import {t} from './i18n';
/** The lists shown without `todos` in the config: every to-do entity that is not hidden or excluded. */
export function findTodoLists(hass:{states:Record<string,any>;entities?:Record<string,any>},exclude:string[]=[]):{entity:string;name:string}[]{
  return Object.keys(hass.states).filter(id=>id.startsWith('todo.')&&!exclude.includes(id)&&!hass.entities?.[id]?.hidden&&!hass.entities?.[id]?.entity_category)
    .sort().map(entity=>({entity,name:String(hass.states[entity]?.attributes?.friendly_name||entity.slice(5))}));
}
import {validState} from './lamarzocco/state';
interface Item {uid:string;summary:string;status:'needs_action'|'completed'}
export class TodoList {
  readonly element=el('article','media-card todo-card');
  private list=el('ul','todo-items');private done=el('details','todo-done');private doneList=el('ul','todo-items');private doneTitle=el('summary');
  private error=el('p','todo-error');private count=el('span','todo-count');
  private hass?:Hass;private stamp='';private seq=0;private retryAt=0;
  constructor(readonly entity:string,name:string){
    this.element.dataset.card='todo:'+name;
    const head=el('div','todo-head');head.append(el('h2','',name),this.count);
    const form=el('form','todo-form');const input=el('input');input.type='text';input.placeholder=t('New item …');input.enterKeyHint='done';input.setAttribute('aria-label',`${t('New item')}: ${name}`);
    const add=el('button');add.type='submit';add.setAttribute('aria-label',t('Add'));add.append(icon('mdi:plus'));form.append(input,add);
    input.addEventListener('keydown',e=>e.stopPropagation());
    form.addEventListener('submit',e=>{e.preventDefault();const item=input.value.trim();if(!item)return;input.value='';void this.call('add_item',{item},()=>{input.value=item;});});
    this.done.append(this.doneTitle,this.doneList);this.error.hidden=true;this.error.setAttribute('role','alert');
    this.element.append(head,form,this.error,this.list,this.done);
  }
  /** Refetches only when Home Assistant reports a change of the list. */
  update(hass:Hass){
    this.hass=hass;const e=hass.states[this.entity] as (Hass['states'][string]&{last_updated?:string})|undefined;
    const stamp=`${e?.state}|${e?.last_updated}`;if(stamp===this.stamp||Date.now()<this.retryAt)return;this.stamp=stamp;
    if(!validState(e?.state)){this.fail(t('This list is not available.'));return;}
    void this.load();
  }
  private fail(text:string){this.error.textContent=text;this.error.hidden=false;}
  private async load(){
    const seq=++this.seq;
    try{const r=await this.hass!.callWS!({type:'todo/item/list',entity_id:this.entity});if(seq!==this.seq)return;this.error.hidden=true;this.render(r?.items||[]);}
    catch{this.stamp='';this.retryAt=Date.now()+30000;this.fail(t('The list could not be loaded.'));}
  }
  private async call(service:string,data:Record<string,unknown>,undo?:()=>void){
    try{await this.hass!.callService('todo',service,data,{entity_id:this.entity});await this.load();}
    catch{undo?.();this.fail(t('That did not work.'));}
  }
  private row(item:Item){
    const li=el('li');const done=item.status==='completed';const b=el('button','todo-item');b.type='button';
    b.setAttribute('role','checkbox');b.setAttribute('aria-checked',String(done));
    b.append(icon(done?'mdi:checkbox-marked':'mdi:checkbox-blank-outline'),el('span','',item.summary));
    b.addEventListener('click',()=>{b.disabled=true;void this.call('update_item',{item:item.uid,status:done?'needs_action':'completed'},()=>{b.disabled=false;});});
    li.append(b);return li;
  }
  private render(items:Item[]){
    const open=items.filter(i=>i.status!=='completed');const done=items.filter(i=>i.status==='completed');
    this.count.textContent=open.length?`${open.length} ${t('open')}`:t('All done');
    this.list.replaceChildren(...open.map(i=>this.row(i)));
    this.done.hidden=!done.length;this.doneTitle.textContent=`${t('Completed')} (${done.length})`;this.doneList.replaceChildren(...done.slice(-15).reverse().map(i=>this.row(i)));
  }
}
