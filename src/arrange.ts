/** Local: arrange the cards of a page (order, own row, width). Saved in the HA user's data, so all devices share it. */
import {el,type Hass} from './types';
import {t} from './i18n';
interface PageLayout {order?:string[];rows?:string[];width?:Record<string,number>}
type Layout=Record<string,PageLayout>;
const KEY='flatwhite_layout';
const NAMES:Record<string,string>={weather:'Weather',rooms:'Rooms',media:'Listening',coffee:'Coffee',lights:'Lights',climate:'Climate',tv:'TV',tesla:'Car',vacuum:'Robot vacuum',camera:'Camera','flatwhite-camera-card':'Camera',calendar:'Calendar',energy:'Electricity'};
const WIDTHS:[number,string][]=[[0,'Default width'],[4,'Narrow (⅓)'],[6,'Half (½)'],[8,'Wide (⅔)'],[12,'Full row']];
const keyOf=(n:HTMLElement)=>n.dataset.card||(n.classList.contains('panel-card')?'panel:'+(n.querySelector('h2')?.textContent||''):n.tagName.startsWith('FLATWHITE')?n.tagName.toLowerCase():n.className.split(' ')[0]!);
export class Arranger {
  private layout:Layout=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}})();
  private loaded=false;
  editing=false;
  constructor(private hass:()=>Hass|undefined){}
  private async load(done:()=>void){
    const hass=this.hass();if(this.loaded||!hass?.callWS)return;this.loaded=true;
    try{const r=await hass.callWS({type:'frontend/get_user_data',key:KEY});if(r?.value){this.layout=r.value;done();}}catch{/* keep what this browser has */}
  }
  private save(){
    try{localStorage.setItem(KEY,JSON.stringify(this.layout))}catch{}
    void this.hass()?.callWS?.({type:'frontend/set_user_data',key:KEY,value:this.layout})?.catch(()=>{});
  }
  private cards(bento:HTMLElement){
    const list=([...bento.children] as HTMLElement[]).filter(n=>!n.classList.contains('fw-break')&&!n.classList.contains('service-error'));
    return list.map((node,i)=>({node,key:keyOf(node),i}));
  }
  /** The page's cards in the saved order; cards not seen before keep their place at the end. */
  private sorted(bento:HTMLElement,page:PageLayout){
    const cards=this.cards(bento);const at=(k:string)=>{const i=page.order?.indexOf(k)??-1;return i<0?999:i;};
    /* Without a saved order, go by what is on screen. */
    if(!page.order)return cards.sort((a,b)=>(Number(getComputedStyle(a.node).order)||0)-(Number(getComputedStyle(b.node).order)||0)||a.i-b.i);
    return cards.sort((a,b)=>at(a.key)-at(b.key)||a.i-b.i);
  }
  apply(bento:HTMLElement,room:string){
    void this.load(()=>{if(bento.isConnected)this.apply(bento,room);});
    const page=this.layout[room];
    for(const b of [...bento.querySelectorAll(':scope>.fw-break')])b.remove();
    if(!page)return;
    bento.dataset.arranged='';
    this.sorted(bento,page).forEach(({node,key},i)=>{
      node.style.order=String(i*2+2);
      const w=page.width?.[key];if(w)node.dataset.w=String(w);else delete node.dataset.w;
      if(page.rows?.includes(key)){const br=el('div','fw-break');br.style.order=String(i*2+1);bento.append(br);}
    });
  }
  /** The list that moves cards; the page behind it shows the result at once. */
  panel(bento:HTMLElement,room:string,close:()=>void):HTMLElement{
    const box=el('aside','fw-arrange');
    const render=()=>{
      const page=this.layout[room]||{};const cards=this.sorted(bento,page);const keys=cards.map(c=>c.key);
      const change=(next:PageLayout)=>{this.layout[room]={order:keys,rows:page.rows,width:page.width,...next};this.save();this.apply(bento,room);render();};
      const btn=(text:string,run:()=>void,label:string)=>{const b=el('button','',text);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.addEventListener('click',run);return b;};
      const head=el('div','fw-arrange-head');head.append(el('h2','',t('Arrange cards')),btn(t('Done'),close,t('Done')));
      const list=el('div','fw-arrange-list');
      cards.forEach(({key},i)=>{
        const name=/^(panel|todo):/.test(key)?key.slice(key.indexOf(':')+1):(NAMES[key]?t(NAMES[key]!):key);
        const row=el('div','fw-arrange-row');
        const move=(d:number)=>{const o=[...keys];const j=i+d;if(j<0||j>=o.length)return;[o[i],o[j]]=[o[j]!,o[i]!];change({order:o});};
        const own=!!page.rows?.includes(key);
        const nl=btn(`↵ ${t('New row')}`,()=>change({rows:own?page.rows!.filter(k=>k!==key):[...(page.rows||[]),key]}),`${t('New row')}: ${name}`);nl.setAttribute('aria-pressed',String(own));
        const select=el('select');select.setAttribute('aria-label',`${t('Width')}: ${name}`);for(const [v,text] of WIDTHS){const o=el('option','',t(text));o.value=String(v);o.selected=(page.width?.[key]||0)===v;select.append(o);}
        select.addEventListener('change',()=>{const width={...(page.width||{})};const v=Number(select.value);if(v)width[key]=v;else delete width[key];change({width});});
        row.append(el('span','fw-arrange-name',name),btn('▲',()=>move(-1),`${t('Move earlier')}: ${name}`),btn('▼',()=>move(1),`${t('Move later')}: ${name}`),nl,select);
        list.append(row);
      });
      const scroll=box.querySelector('.fw-arrange-list')?.scrollTop??0;
      box.replaceChildren(head,list,btn(t('Reset'),()=>{delete this.layout[room];this.save();close();},t('Reset the layout of this page')));
      list.scrollTop=scroll;
    };
    render();return box;
  }
}
