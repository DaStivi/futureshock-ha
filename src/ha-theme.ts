/** Local: gives the rest of Home Assistant (header, sidebar, dialogs, other dashboards) the Flatwhite look. */
import {loadPrefs} from './types';
import {DEFAULT_COLOR,isColor} from './palette';
const rgb=(h:string)=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/** `p` percent of colour a, the rest colour b. */
const mix=(a:string,b:string,p:number)=>{const y=rgb(b);return '#'+rgb(a).map((v,i)=>Math.round(v*p/100+y[i]!*(1-p/100)).toString(16).padStart(2,'0')).join('');};
/** One colour per backdrop; "Time of day" follows the hour: night, dawn, day, dusk. */
export const tintFor=(backdrop:string,h:number,own?:string)=>backdrop==='green'?'#12704a':backdrop==='custom'?(isColor(own)?own:DEFAULT_COLOR):backdrop==='coffee'?'#a0622c':backdrop!=='sky'?'#7d756c':h>=21||h<5?'#4b47c8':h<8?'#e0705c':h<17?'#1f84e0':'#8b46d8';
export function themeCss(dark:boolean,backdrop:string,hour:number,own?:string):string{
  const tint=tintFor(backdrop,hour,own);
  const solid=dark?mix(tint,'#131114',24):mix(tint,'#ffffff',22);
  const side=dark?mix(tint,'#131114',32):mix(tint,'#ffffff',30);
  const surface=dark?mix(tint,'#262226',18):mix(tint,'#ffffff',7);
  const card=`rgba(${rgb(surface).join(',')},.8)`;
  const bg=`linear-gradient(165deg,${dark?mix(tint,'#17141a',38):mix(tint,'#ffffff',14)},${dark?mix(tint,'#0e0c10',14):mix(tint,'#ffffff',48)})`;
  const primary=dark?mix(tint,'#ffffff',55):mix(tint,'#000000',82);
  const fg=dark?'#f7f3f0':'#12161d';const muted=dark?'#c6bfbb':'#50545c';const line=dark?'rgba(255,255,255,.12)':'rgba(30,25,30,.12)';
  const vars:Record<string,string>={
    'primary-background-color':solid,'secondary-background-color':side,'lovelace-background':`${bg} fixed`,
    'card-background-color':surface,'ha-card-background':card,'ha-card-border-radius':'22px','ha-card-border-width':'0px','ha-card-box-shadow':dark?'0 10px 28px rgba(0,0,0,.4)':'0 10px 28px rgba(40,30,50,.16)',
    'primary-text-color':fg,'secondary-text-color':muted,'text-primary-color':dark?'#17131a':'#ffffff','divider-color':line,
    'primary-color':primary,'rgb-primary-color':rgb(primary).join(','),'accent-color':primary,'rgb-accent-color':rgb(primary).join(','),'mdc-theme-primary':primary,
    'app-header-background-color':side,'app-header-text-color':fg,'app-header-border-bottom':'none',
    'sidebar-background-color':side,'sidebar-text-color':fg,'sidebar-icon-color':muted,'sidebar-selected-icon-color':primary,'sidebar-selected-text-color':fg,
    'ha-dialog-surface-background':surface,'mdc-theme-surface':surface,'ha-dialog-border-radius':'28px','clear-background-color':surface,
    'ha-color-surface-default':surface,'ha-color-surface-low':solid,
  };
  /* Newer Home Assistant buttons and controls take their colour from this scale. */
  for(const step of [5,10,20,30,40,50,60,70,80,90,95])vars[`ha-color-primary-${String(step).padStart(2,'0')}`]=step<50?mix(tint,'#000000',20+step*1.6):mix(tint,'#ffffff',Math.max(8,(100-step)*1.9));
  return `html{${Object.entries(vars).map(([k,v])=>`--${k}:${v}!important;`).join('')}color-scheme:${dark?'dark':'light'}}`;
}
const FLAG='futureshock-ha-theme';
const wanted=()=>{try{return localStorage.getItem(FLAG)==='1'}catch{return false}};
/** The card's `ha_theme` option. Remembered, so the colours are there before the dashboard is opened. */
export function setHaTheme(on:boolean):void{
  try{if(on)localStorage.setItem(FLAG,'1');else localStorage.removeItem(FLAG);}catch{}
  if(on)applyHaTheme();else if(typeof document!=='undefined')document.getElementById('flatwhite-ha-theme')?.remove();
}
export function applyHaTheme():void{
  if(typeof document==='undefined'||!document.head||!document.querySelector('home-assistant')||!wanted())return;
  const prefs=loadPrefs('flatwhite-home');
  const ha=(document.querySelector('home-assistant') as any)?.hass;
  const dark=prefs.appearance==='dark'||prefs.appearance!=='light'&&(ha?.themes?.darkMode??matchMedia('(prefers-color-scheme:dark)').matches);
  const css=themeCss(dark,prefs.backdrop||'stone',new Date().getHours(),prefs.color);
  let style=document.getElementById('flatwhite-ha-theme');
  if(!style){style=document.createElement('style');style.id='flatwhite-ha-theme';document.head.append(style);}
  if(style.textContent!==css)style.textContent=css;
}
export function installHaTheme():void{
  if(typeof window==='undefined'||typeof matchMedia!=='function')return;
  applyHaTheme();setInterval(applyHaTheme,15000);matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',applyHaTheme);
}
