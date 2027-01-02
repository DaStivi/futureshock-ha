/** Reads a saved Sweet Home 3D file (.sh3d): a zip with Home.xml beside the models and textures. Lengths are cm. */
import {unzipSync,strFromU8} from 'fflate';

export interface Level {id:string;name:string;elevation:number;floor:number}
export interface Wall {id:string;level:string;x1:number;y1:number;x2:number;y2:number;thickness:number;h1:number;h2:number;atStart?:string;atEnd?:string;color?:string;left?:Tex;right?:Tex}
export interface Tex {image:string;width:number;height:number}
export interface Room {level:string;name:string;points:[number,number][];color?:string;texture?:Tex;visible:boolean}
export interface Material {name:string;color?:string;texture?:Tex}
export interface Piece {
  tag:string;name:string;level:string;x:number;y:number;elevation:number;width:number;depth:number;height:number;angle:number;
  model:string;mirrored:boolean;moved?:{name:string;matrix:number[]}[];rotation?:number[];color?:string;texture?:Tex;materials:Material[];
  /** Doors and windows: where the frame sits inside the piece's depth and width, as fractions. */
  cut?:{thickness:number;distance:number;width:number;left:number};
}
export interface Home {levels:Level[];walls:Wall[];rooms:Room[];pieces:Piece[];files:Record<string,Uint8Array>}

/** "FFAABBCC" (alpha first) → "#aabbcc". */
export const hexColor=(v:string|null)=>v&&/^[0-9a-f]{6,8}$/i.test(v)?'#'+v.slice(-6).toLowerCase():undefined;

export function parseHome(bytes:Uint8Array):Home{
  const files=unzipSync(bytes);
  if(!files['Home.xml'])throw new Error('no-xml');
  const doc=new DOMParser().parseFromString(strFromU8(files['Home.xml']),'application/xml');
  const all=(tag:string)=>[...doc.getElementsByTagName(tag)];
  const num=(e:Element,a:string,d=0)=>{const v=Number(e.getAttribute(a));return e.hasAttribute(a)&&Number.isFinite(v)?v:d;};
  const str=(e:Element,a:string)=>e.getAttribute(a)||'';
  const children=(e:Element,tag:string)=>[...e.children].filter(c=>c.tagName===tag);
  const tex=(e:Element|undefined):Tex|undefined=>e&&e.getAttribute('image')?{image:str(e,'image'),width:num(e,'width',100),height:num(e,'height',100)}:undefined;
  const slot=(e:Element,attribute:string)=>tex(children(e,'texture').find(t=>t.getAttribute('attribute')===attribute));

  const levels=all('level').map(e=>({id:str(e,'id'),name:str(e,'name'),elevation:num(e,'elevation'),floor:num(e,'floorThickness',12)})).sort((a,b)=>a.elevation-b.elevation);
  const wallHeight=num(doc.documentElement,'wallHeight',250);
  const walls=all('wall').map(e=>{const h1=num(e,'height',wallHeight);return {id:str(e,'id'),level:str(e,'level'),x1:num(e,'xStart'),y1:num(e,'yStart'),x2:num(e,'xEnd'),y2:num(e,'yEnd'),thickness:num(e,'thickness',10),h1,h2:num(e,'heightAtEnd',h1),atStart:str(e,'wallAtStart')||undefined,atEnd:str(e,'wallAtEnd')||undefined,color:hexColor(e.getAttribute('leftSideColor'))??hexColor(e.getAttribute('rightSideColor')),left:slot(e,'leftSideTexture'),right:slot(e,'rightSideTexture')};});
  const rooms=all('room').map(e=>({level:str(e,'level'),name:str(e,'name'),points:children(e,'point').map(p=>[num(p,'x'),num(p,'y')] as [number,number]),color:hexColor(e.getAttribute('floorColor')),texture:slot(e,'floorTexture'),visible:e.getAttribute('floorVisible')!=='false'}));
  const pieces:Piece[]=[];
  for(const e of [...doc.documentElement.getElementsByTagName('*')]){
    const model=e.getAttribute('model');
    if(!model||e.getAttribute('visible')==='false'||!['pieceOfFurniture','doorOrWindow','light','shelfUnit'].includes(e.tagName))continue;
    const rotation=e.getAttribute('modelRotation')?.split(' ').map(Number);
    pieces.push({tag:e.tagName,name:str(e,'name'),level:str(e,'level')||str(e.parentElement!,'level'),x:num(e,'x'),y:num(e,'y'),elevation:num(e,'elevation'),width:num(e,'width',1),depth:num(e,'depth',1),height:num(e,'height',1),angle:num(e,'angle'),model,mirrored:e.getAttribute('modelMirrored')==='true',rotation:rotation?.length===9?rotation:undefined,color:hexColor(e.getAttribute('color')),texture:tex(children(e,'texture')[0]),
      moved:children(e,'transformation').map(t=>({name:str(t,'name'),matrix:str(t,'matrix').split(' ').map(Number)})).filter(t=>t.matrix.length===12&&t.matrix.every(Number.isFinite)),
      materials:children(e,'material').map(m=>({name:str(m,'name'),color:hexColor(m.getAttribute('color')),texture:tex(children(m,'texture')[0])})),
      cut:e.tagName==='doorOrWindow'?{thickness:num(e,'wallThickness',1),distance:num(e,'wallDistance'),width:num(e,'wallWidth',1),left:num(e,'wallLeft')}:undefined});
  }
  return {levels:levels.length?levels:[{id:'',name:'',elevation:0,floor:12}],walls,rooms,pieces,files};
}

/** The 3×4 matrix that swings or slides a model's part, for doors and windows drawn open.
    The plan names the hinge or rail (sweethome3d_hinge_1); what hangs on it is called
    sweethome3d_opening_on_hinge_1_… in the model. */
export function movement(part:string,moved:Piece['moved']):number[]|undefined{
  return moved?.find(m=>{const joint=m.name.replace(/^sweethome3d_/,'');return new RegExp(`^sweethome3d_(opening|window_pane|mirror)_on_${joint.replace(/[^\w]/g,'')}(_|$)`).test(part);})?.matrix;
}

export interface Opening {from:number;to:number;bottom:number;top:number}
/** The holes doors and windows make in a wall: distances along the wall, heights above its level. */
export function openings(wall:Wall,pieces:Piece[]):Opening[]{
  const dx=wall.x2-wall.x1,dy=wall.y2-wall.y1,length=Math.hypot(dx,dy);if(!length)return [];
  const ux=dx/length,uy=dy/length,out:Opening[]=[];
  for(const p of pieces){
    if(!p.cut||p.level!==wall.level)continue;
    const cos=Math.cos(p.angle),sin=Math.sin(p.angle);
    if(Math.abs(cos*uy-sin*ux)>.25)continue;// not parallel to this wall
    const across=-p.depth/2+(p.cut.distance+p.cut.thickness/2)*p.depth;
    const left=p.mirrored?1-p.cut.left-p.cut.width:p.cut.left;
    const along=-p.width/2+(left+p.cut.width/2)*p.width;
    const cx=p.x+along*cos-across*sin,cy=p.y+along*sin+across*cos;
    const t=(cx-wall.x1)*ux+(cy-wall.y1)*uy,off=Math.abs((cx-wall.x1)*-uy+(cy-wall.y1)*ux);
    const half=p.cut.width*p.width/2;
    if(off>wall.thickness/2+3||t+half<=0||t-half>=length)continue;
    out.push({from:t-half,to:t+half,bottom:p.elevation,top:p.elevation+p.height});
  }
  return out;
}

/** Splits a wall into solid blocks around its openings, between `start` and `end` along it. */
export function blocks(start:number,end:number,height:number,holes:Opening[]):{from:number;to:number;bottom:number;top:number}[]{
  const cuts=[...new Set([start,end,...holes.flatMap(h=>[h.from,h.to]).filter(v=>v>start&&v<end)])].sort((a,b)=>a-b);
  const out:{from:number;to:number;bottom:number;top:number}[]=[];
  for(let i=0;i<cuts.length-1;i++){
    const from=cuts[i]!,to=cuts[i+1]!,mid=(from+to)/2;let y=0;
    for(const h of holes.filter(h=>h.from<mid&&h.to>mid).sort((a,b)=>a.bottom-b.bottom)){if(h.bottom>y+.5)out.push({from,to,bottom:y,top:Math.min(h.bottom,height)});y=Math.max(y,h.top);}
    if(height>y+.5)out.push({from,to,bottom:y,top:height});
  }
  return out;
}

export function inPolygon(x:number,y:number,points:[number,number][]){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i]!,[xj,yj]=points[j]!;if(yi>y!==yj>y&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}
  return inside;
}

const ENTITY=/^(light|switch|sensor|binary_sensor|climate|cover|media_player|fan|lock|camera|vacuum|input_boolean)\.[a-z0-9_]+$/;
/** The entity a piece stands for: the config's `entities` by its name, else the name itself when it is an entity ID. */
export function entityOf(name:string,map:Record<string,string>={}):string|undefined{
  const id=map[name]??name.trim();return ENTITY.test(id)?id:undefined;
}
