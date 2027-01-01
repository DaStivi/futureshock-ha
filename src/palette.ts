/** Local: colours for the "Racing green" and "Own colour" backdrops, derived from one or two picked colours. */
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export const isColor=(v:unknown):v is string=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
export function toHsl(hex:string):[number,number,number]{
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255) as [number,number,number];
  const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,d=max-min;
  if(!d)return [0,0,l*100];
  const h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4;
  return [h*60,d/(1-Math.abs(2*l-1))*100,l*100];
}
export function toHex(h:number,s:number,l:number):string{
  const a=s/100*Math.min(l/100,1-l/100);
  return '#'+[0,8,4].map(n=>{const k=(n+((h%360+360)%360)/30)%12;return Math.round(255*(l/100-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');}).join('');
}
/** Second colours that go well with the primary one: neighbours, triad and opposite. */
export function suggestions(primary:string):string[]{
  const [h,s,l]=toHsl(primary);return [-35,35,120,180].map(d=>toHex(h+d,s,l));
}
export const DEFAULT_COLOR='#2f6df2';
export const RACING_GREEN:[string,string]=['#004225','#0f6b4a'];
/**
 * The five backdrop colours (four glows, then the base). The hour shifts them a little, and the
 * lightness is held in a range where the page's text stays readable in light and in dark mode.
 */
export function backdropColors(primary:string,second:string,hour:number,dark:boolean):string[]{
  const [shift,light]=hour>=21||hour<5?[-12,-9]:hour<8?[14,4]:hour<17?[0,7]:[-6,-2];
  const tone=(hex:string,base:number)=>{const [h,s]=toHsl(hex);return toHex(h+shift,clamp(s,0,85),dark?clamp(base+light/2,8,36):clamp(base+light,56,88));};
  return dark
    ?[tone(primary,24),tone(second,28),tone(primary,18),tone(second,20),tone(primary,13)]
    :[tone(primary,68),tone(second,78),tone(primary,74),tone(second,64),tone(primary,72)];
}
