/** `custom:futureshock-3d-card`: the home from a Sweet Home 3D file, turnable, with its entities on it. */
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {build,dispose,type Built} from './scene';
import {parseHome,entityOf,inPolygon,type Home} from './sh3d';

export interface House3dConfig {type?:string;file:string;height?:string;/** Name of a piece in Sweet Home 3D → entity ID, for pieces not named by their entity. */entities?:Record<string,string>;
  /** Height of the walls in cm while they are lowered. */wall_cut?:number;
  /** Any CSS background behind the model; without it the dashboard shows through. */background?:string}
type Hass={states:Record<string,{state:string;attributes:Record<string,any>}>;locale?:{language?:string};callService:(d:string,s:string,data:Record<string,unknown>)=>Promise<unknown>};
const TEXT={en:{all:'All',low:'Low walls',reset:'Reset view',top:'Top view',loading:'Loading the 3D plan…',failed:'The 3D plan could not be loaded. Check `file`.',nogl:'This device cannot show 3D (WebGL is off).'},
  de:{all:'Alle',low:'Wände niedrig',reset:'Ansicht zurücksetzen',top:'Von oben',loading:'3D-Plan wird geladen …',failed:'Der 3D-Plan konnte nicht geladen werden. Prüfe `file`.',nogl:'Dieses Gerät kann kein 3D anzeigen (WebGL ist aus).'}};
const ICONS:Record<string,string>={light:'mdi:lightbulb',switch:'mdi:toggle-switch',input_boolean:'mdi:toggle-switch',fan:'mdi:fan',cover:'mdi:window-shutter',climate:'mdi:thermostat',media_player:'mdi:speaker',lock:'mdi:lock',camera:'mdi:cctv',vacuum:'mdi:robot-vacuum',binary_sensor:'mdi:motion-sensor',sensor:'mdi:gauge'};
const TOGGLE=['light','switch','input_boolean','fan'];
const ON=['on','open','unlocked','playing','cleaning','heat','cool','heat_cool','auto'];
const CSS=`:host{display:block}.box{position:relative;overflow:hidden;border-radius:var(--ha-card-border-radius,22px);background:var(--fs3d-background,transparent);min-height:360px}
canvas{display:block;width:100%;height:100%;touch-action:none;outline:none}
.bar{position:absolute;left:12px;top:12px;display:flex;flex-wrap:wrap;gap:8px;max-width:calc(100% - 24px)}
.bar button{min-height:44px;padding:0 16px;border:0;border-radius:999px;background:rgba(20,20,26,.72);color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer}
.bar button[aria-pressed="true"]{background:#fff;color:#16171d}
.tags{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.tag{position:absolute;transform:translate(-50%,-100%);/* Gestures go to the model: a tap on a label is worked out there, so dragging and pinching may start anywhere. */pointer-events:none;display:flex;align-items:center;gap:6px;min-width:40px;height:40px;padding:0 8px;justify-content:center;border:2px solid rgba(255,255,255,.35);border-radius:999px;background:rgba(20,20,26,.78);color:#fff;font:600 13px system-ui,sans-serif;}
.tag ha-icon{--mdc-icon-size:20px}
.tag.on{background:#ffb648;border-color:#fff;color:#2b1a02}.tag.off-line{opacity:.45}
.status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;color:var(--fg,var(--primary-text-color,#fff));font:600 16px system-ui,sans-serif;pointer-events:none}
/* Phones: one slim row of buttons that scrolls sideways, and small labels. */
@media (max-width:760px){
.bar{left:6px;right:6px;top:6px;max-width:none;flex-wrap:nowrap;gap:5px;overflow-x:auto;scrollbar-width:none}
.bar::-webkit-scrollbar{display:none}
.bar button{flex:none;min-height:32px;padding:0 10px;font-size:11px}
.tag{min-width:26px;height:26px;padding:0 5px;gap:3px;border-width:1px;font-size:10px;font-weight:600}
.tag ha-icon{--mdc-icon-size:15px}
}`;

interface Device {entity:string;tag:HTMLButtonElement;text:HTMLSpanElement;anchor:THREE.Vector3;level:string;lamps:THREE.PointLight[];glow:THREE.MeshLambertMaterial[];floors:THREE.MeshLambertMaterial[];stamp:string}

/** How long a hidden plan stays ready, so switching pages or views is instant. */
const KEEP_MS=5*60_000;
/** Unpacked plan files, kept while the page is open: a rebuilt dashboard does not have to fetch and unzip again. */
const HOMES=new Map<string,{stamp:string;home:Home}>();
const stampOf=(r:Response)=>`${r.headers.get('etag')??''}|${r.headers.get('last-modified')??''}`;

export class Futureshock3dCard extends HTMLElement {
  private release?:ReturnType<typeof setTimeout>;
  private root=this.attachShadow({mode:'open'});
  private config?:House3dConfig;private data?:Hass;
  private home?:Home;private built?:Built;private loading=0;
  private renderer?:THREE.WebGLRenderer;private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera(40,1,.1,500);
  private controls?:OrbitControls;private observer?:ResizeObserver;private frame=0;
  private devices:Device[]=[];private level='';private low=true;private box?:HTMLDivElement;private tags?:HTMLDivElement;

  static getStubConfig(){return {file:'/local/futureshock-ha/plan.sh3d'};}
  getCardSize(){return 10;}
  setConfig(config:House3dConfig){
    if(!config?.file||typeof config.file!=='string')throw new Error('file: path of the .sh3d file, e.g. /local/plan.sh3d');
    this.config=config;this.teardown();if(this.isConnected)void this.start();
  }
  set hass(value:Hass){this.data=value;this.states();}
  connectedCallback(){
    clearTimeout(this.release);
    if(!this.config)return;
    if(!this.renderer){void this.start();return;}
    if(this.built){this.resize();void this.refresh();}
  }
  disconnectedCallback(){/* Moving between pages removes the card only for a while: keep the scene, free it later. */clearTimeout(this.release);this.release=setTimeout(()=>{if(!this.isConnected)this.teardown();},KEEP_MS);}
  /** Loads the plan again if the file on the server is no longer the one shown. */
  private async refresh(){
    const file=this.config!.file;const cached=HOMES.get(file);if(!cached)return;
    try{const r=await fetch(file,{method:'HEAD',cache:'no-cache'});if(!r.ok||stampOf(r)===cached.stamp||HOMES.get(file)!==cached)return;}catch{return;}
    HOMES.delete(file);this.teardown();if(this.isConnected)void this.start();
  }

  private text(){return (this.data?.locale?.language??navigator.language).startsWith('de')?TEXT.de:TEXT.en;}
  private teardown(){
    this.loading++;cancelAnimationFrame(this.frame);this.frame=0;this.observer?.disconnect();this.controls?.dispose();
    if(this.built){dispose(this.built);this.scene.remove(this.built.root);}
    for(const d of this.devices)for(const l of d.lamps)this.scene.remove(l);
    this.renderer?.dispose();this.renderer?.forceContextLoss();
    this.built=undefined;this.home=undefined;this.renderer=undefined;this.controls=undefined;this.devices=[];this.root.replaceChildren();
  }

  private async start(){
    const config=this.config!;const ticket=++this.loading;
    const style=document.createElement('style');style.textContent=CSS;
    const box=document.createElement('div');box.className='box';box.style.height=config.height||'calc(100vh - 200px)';if(config.background)box.style.background=config.background;
    const status=document.createElement('div');status.className='status';status.textContent=this.text().loading;
    box.append(status);this.root.replaceChildren(style,box);this.box=box;
    try{this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{status.textContent=this.text().nogl;return;}
    const cached=HOMES.get(config.file);
    try{
      if(cached)this.home=cached.home;
      else{
        const response=await fetch(config.file,{cache:'no-cache'});if(!response.ok)throw new Error(String(response.status));
        const home=parseHome(new Uint8Array(await response.arrayBuffer()));
        HOMES.set(config.file,{stamp:stampOf(response),home});
        if(ticket!==this.loading)return;
        this.home=home;
      }
    }catch{if(ticket===this.loading)status.textContent=this.text().failed;return;}
    status.remove();
    const renderer=this.renderer!;renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
    const tags=document.createElement('div');tags.className='tags';this.tags=tags;
    box.append(renderer.domElement,tags);
    this.scene=new THREE.Scene();
    const sun=new THREE.DirectionalLight('#ffffff',1.1);sun.position.set(6,14,9);
    this.scene.add(new THREE.HemisphereLight('#ffffff','#5a5048',1.5),sun);
    this.built=build(this.home!,()=>this.draw());this.scene.add(this.built.root);
    this.controls=new OrbitControls(this.camera,renderer.domElement);this.controls.screenSpacePanning=true;this.controls.maxPolarAngle=Math.PI/2-.05;
    this.controls.addEventListener('change',()=>this.draw());this.gestures(renderer.domElement);
    this.connect();this.bar();this.view(false);this.show();
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(box);this.resize();this.states();
    if(cached)void this.refresh();
  }

  private resize(){
    const box=this.box;if(!box||!this.renderer)return;const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
    this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.draw();
  }
  /** Frames the whole home, from the front and above, or straight from the top. */
  private view(top:boolean){
    const box=new THREE.Box3().setFromObject(this.built!.root),size=box.getSize(new THREE.Vector3()),centre=box.getCenter(new THREE.Vector3());
    const aspect=this.box&&this.box.clientHeight?this.box.clientWidth/this.box.clientHeight:1.6;
    const distance=Math.max(size.x/Math.max(.7,aspect),size.z,3)*1.55;
    this.controls!.target.copy(centre);
    this.camera.position.copy(centre).add(top?new THREE.Vector3(0,distance,.01):new THREE.Vector3(0,distance*.78,distance*.63));
    this.controls!.update();this.draw();
  }
  private bar(){
    const bar=document.createElement('div');bar.className='bar';const t=this.text();
    const button=(label:string,run:()=>void,pressed?:()=>boolean)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',()=>{run();bar.querySelectorAll('button').forEach(x=>(x as any).sync?.());});(b as any).sync=pressed?()=>b.setAttribute('aria-pressed',String(pressed())):undefined;(b as any).sync?.();bar.append(b);};
    const levels=this.built!.levels;
    if(levels.length>1){button(t.all,()=>{this.level='';this.show();},()=>this.level==='');for(const l of levels)button(l.level.name,()=>{this.level=l.level.id;this.show();},()=>this.level===l.level.id);}
    button(t.low,()=>{this.low=!this.low;this.show();},()=>this.low);
    button(t.top,()=>this.view(true));button(t.reset,()=>this.view(false));
    this.box!.append(bar);
  }
  private show(){
    for(const {level,group,clip} of this.built!.levels){group.visible=!this.level||level.id===this.level;clip.constant=this.low?(level.elevation+(this.config!.wall_cut??110))*.01:1e4;}
    for(const d of this.devices)for(const l of d.lamps)l.visible=true;
    this.draw();this.states(true);
  }

  /** One label per entity; lights also get a lamp where each of their pieces stands. */
  private connect(){
    const found=new Map<string,Device>();
    for(const {piece,object} of this.built!.pieces){
      const entity=entityOf(piece.name,this.config!.entities);if(!entity)continue;
      const domain=entity.split('.')[0]!;
      let device=found.get(entity);
      if(!device){
        const tag=document.createElement('button');tag.type='button';tag.className='tag';
        const icon=document.createElement('ha-icon') as HTMLElement&{icon?:string};icon.setAttribute('icon',ICONS[domain]??'mdi:circle');icon.icon=ICONS[domain]??'mdi:circle';
        const text=document.createElement('span');tag.append(icon,text);this.tags!.append(tag);
        const anchor=new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
        device={entity,tag,text,anchor,level:piece.level,lamps:[],glow:[],floors:[],stamp:''};found.set(entity,device);
        /* Keyboard only: pointers are handled on the model. */tag.addEventListener('click',()=>this.act(entity));
      }
      if(domain==='light'){
        const at=object.position;
        const lamp=new THREE.PointLight('#ffd9a0',0,4.5,1.6);lamp.position.set(at.x,at.y-piece.height*.006,at.z);this.scene.add(lamp);device.lamps.push(lamp);
        object.traverse(o=>{const m=(o as THREE.Mesh).material;if(m)device!.glow.push(...([] as THREE.Material[]).concat(m) as THREE.MeshLambertMaterial[]);});
        for(const f of this.built!.floors)if(f.room.level===piece.level&&inPolygon(piece.x,piece.y,f.room.points))device.floors.push(f.material);
      }
    }
    this.devices=[...found.values()];
  }
  /** Tap switches what can be switched; a long press, or a tap on anything else, opens its dialog. */
  private info(entity:string){this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:entity}}));}
  private act(entity:string){if(TOGGLE.includes(entity.split('.')[0]!))void this.data?.callService('homeassistant','toggle',{entity_id:entity}).catch(()=>{});else this.info(entity);}
  /** The label under a point, a little generous because labels are small; the nearest one wins. */
  private hit(x:number,y:number){
    let best:Device|undefined,distance=Infinity;
    for(const d of this.devices){
      if(d.tag.style.display==='none')continue;const r=d.tag.getBoundingClientRect();
      if(x<r.left-4||x>r.right+4||y<r.top-4||y>r.bottom+4)continue;
      const away=Math.hypot(x-(r.left+r.right)/2,y-(r.top+r.bottom)/2);if(away<distance){best=d;distance=away;}
    }
    return best;
  }
  /** One finger, held still, on a label is a tap or a long press. Anything that moves or uses two fingers only turns the model. */
  private gestures(canvas:HTMLCanvasElement){
    const down=new Set<number>();let start:{x:number;y:number;device:Device}|undefined;let timer:ReturnType<typeof setTimeout>|undefined;
    const cancel=()=>{start=undefined;clearTimeout(timer);};
    canvas.addEventListener('pointerdown',e=>{
      down.add(e.pointerId);cancel();if(down.size>1||e.button>0)return;
      const device=this.hit(e.clientX,e.clientY);if(!device)return;
      start={x:e.clientX,y:e.clientY,device};timer=setTimeout(()=>{if(start){this.info(start.device.entity);start=undefined;}},500);
    });
    canvas.addEventListener('pointermove',e=>{
      if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)cancel();
      if(e.pointerType==='mouse'&&!e.buttons){const d=this.hit(e.clientX,e.clientY);canvas.style.cursor=d?'pointer':'';canvas.title=d?.tag.title??'';}
    });
    canvas.addEventListener('pointerup',e=>{down.delete(e.pointerId);if(start)this.act(start.device.entity);cancel();});
    canvas.addEventListener('pointercancel',e=>{down.delete(e.pointerId);cancel();});
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
  }

  private states(force=false){
    if(!this.data||!this.built)return;let changed=force;
    /* Floors shared by several lights stay lit while any of them is on. */
    const lit=new Map<THREE.MeshLambertMaterial,THREE.Color>();
    for(const d of this.devices){
      const s=this.data.states[d.entity];const domain=d.entity.split('.')[0]!;
      const on=!!s&&ON.includes(s.state);const level=on?Math.max(.15,Number(s!.attributes.brightness??255)/255):0;
      const rgb=s?.attributes.rgb_color as number[]|undefined;
      const color=rgb?new THREE.Color().setRGB(rgb[0]!/255,rgb[1]!/255,rgb[2]!/255,THREE.SRGBColorSpace):new THREE.Color('#ffd9a0');
      if(on&&domain==='light')for(const f of d.floors){const add=color.clone().multiplyScalar(.16*level);lit.set(f,(lit.get(f)??new THREE.Color(0,0,0)).add(add));}
      const value=domain==='sensor'&&s?`${s.state}${s.attributes.unit_of_measurement?' '+s.attributes.unit_of_measurement:''}`:'';
      const stamp=`${s?.state}|${s?.attributes.brightness}|${rgb}|${value}`;
      if(stamp===d.stamp)continue;d.stamp=stamp;changed=true;
      d.tag.classList.toggle('on',on);d.tag.classList.toggle('off-line',!s||s.state==='unavailable');
      d.text.textContent=value;d.tag.title=String(s?.attributes.friendly_name??d.entity);d.tag.setAttribute('aria-label',`${d.tag.title}: ${s?.state??'–'}`);
      for(const l of d.lamps){l.color.copy(color);l.intensity=level*4;}
      for(const m of d.glow){m.emissive.copy(color);m.emissiveIntensity=level*.8;}
    }
    if(!changed)return;
    for(const f of this.built.floors)f.material.emissive.copy(lit.get(f.material)??new THREE.Color(0,0,0));
    this.draw();
  }

  /** Renders only when something changed, so an open dashboard costs no battery. */
  private draw(){
    if(this.frame||!this.renderer||!this.built)return;
    this.frame=requestAnimationFrame(()=>{
      this.frame=0;if(!this.renderer||!this.box)return;
      this.renderer.render(this.scene,this.camera);
      const w=this.box.clientWidth,h=this.box.clientHeight;const p=new THREE.Vector3();
      for(const d of this.devices){
        p.copy(d.anchor).project(this.camera);
        const shown=p.z<1&&(!this.level||d.level===this.level);d.tag.style.display=shown?'':'none';
        if(shown){d.tag.style.left=`${(p.x+1)/2*w}px`;d.tag.style.top=`${(1-p.y)/2*h}px`;}
      }
    });
  }
}
