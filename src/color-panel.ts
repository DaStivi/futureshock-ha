/** Local: picks the own colour, with second colours suggested for the transition. */
import {el} from './types';
import {t} from './i18n';
import {suggestions} from './palette';
export function colorPanel(color:string,second:string,change:(color:string,second:string)=>void,close:()=>void):HTMLElement{
  const box=el('aside','fw-arrange fw-color');
  const render=()=>{
    const head=el('div','fw-arrange-head');const done=el('button','',t('Done'));done.type='button';done.addEventListener('click',close);head.append(el('h2','',t('Own colour')),done);
    const pick=(label:string,value:string,set:(v:string)=>void)=>{const row=el('label','fw-color-row');const input=el('input');input.type='color';input.value=value;input.setAttribute('aria-label',t(label));
      /* `input` recolours the page while dragging; the suggestions follow once the picker is closed. */
      input.addEventListener('input',()=>set(input.value));input.addEventListener('change',render);row.append(el('span','',t(label)),input);return row;};
    const chips=el('div','fw-color-chips');
    for(const [i,c] of suggestions(color).entries()){const chip=el('button','fw-color-chip');chip.type='button';chip.style.background=`linear-gradient(135deg,${color} 45%,${c} 55%)`;chip.title=`${t('Suggestion')} ${i+1}`;chip.setAttribute('aria-label',`${t('Suggestion')} ${i+1}`);chip.setAttribute('aria-pressed',String(c===second));chip.addEventListener('click',()=>{second=c;change(color,second);render();});chips.append(chip);}
    box.replaceChildren(head,pick('Primary colour',color,v=>{color=v;change(color,second);}),el('span','fw-arrange-name',t('Suggestions')),chips,pick('Second colour',second,v=>{second=v;change(color,second);}));
  };
  render();return box;
}
