/** Builds the three.js objects of a parsed home. One scene unit is a metre; plan y is scene z. */
import * as THREE from 'three';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {strFromU8} from 'fflate';
import {NAMED} from './materials';
import {blocks,openings,type Home,type Piece,type Tex,type Room,type Level,movement} from './sh3d';
import {projectTexture,triangulate} from './obj';

const M=.01;
export interface Built {root:THREE.Group;levels:{level:Level;group:THREE.Group;clip:THREE.Plane}[];
  pieces:{piece:Piece;object:THREE.Object3D}[];floors:{room:Room;material:THREE.MeshLambertMaterial}[];urls:string[]}

function mtl(text:string){
  const out:Record<string,{rgb?:number[];opacity?:number;map?:string}>={};let cur:{rgb?:number[];opacity?:number;map?:string}|undefined;
  for(const line of text.split(/\r?\n/)){const [k,...v]=line.trim().split(/\s+/);if(k==='newmtl')cur=out[v.join(' ')]={};else if(!cur)continue;else if(k==='Kd')cur.rgb=v.slice(0,3).map(n=>Number(n)*255);else if(k==='d')cur.opacity=Number(v[0]);else if(k==='map_Kd')cur.map=v[v.length-1];}
  return out;
}

export function build(home:Home,changed:()=>void):Built{
  const urls:string[]=[];const files=new Map<string,string>();
  /** A texture of a file in the plan, repeated rx × ry times. Each repeat is its own texture; the file is decoded once by the browser. */
  const tiled=(name:string,rx=1,ry=1):THREE.Texture|null=>{
    const data=home.files[name];if(!data)return null;
    let url=files.get(name);if(!url){url=URL.createObjectURL(new Blob([data as BlobPart]));files.set(name,url);urls.push(url);}
    const t=new THREE.TextureLoader().load(url,changed);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;
  };
  const lambert=(color:THREE.ColorRepresentation,extra:THREE.MeshLambertMaterialParameters={})=>new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide,...extra});

  const root=new THREE.Group();
  const levels=home.levels.map(level=>{const group=new THREE.Group();root.add(group);return {level,group,clip:new THREE.Plane(new THREE.Vector3(0,-1,0),1e4)};});
  const of=(id:string)=>levels.find(l=>l.level.id===id)??levels[0]!;

  // Floors: a slab per room.
  const floors:Built['floors']=[];
  for(const room of home.rooms){
    if(room.points.length<3||!room.visible)continue;const {level,group}=of(room.level);
    const shape=new THREE.Shape(room.points.map(([x,y])=>new THREE.Vector2(x*M,y*M)));
    const top=lambert(room.texture?'#ffffff':room.color??'#b9aa98',{map:room.texture?tiled(room.texture.image,1/(room.texture.width*M),1/(room.texture.height*M)):null});
    const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),top);mesh.rotation.x=Math.PI/2;mesh.position.y=level.elevation*M+.004;group.add(mesh);floors.push({room,material:top});
    const slab=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:Math.max(1,level.floor)*M,bevelEnabled:false}),lambert('#6f665e'));slab.rotation.x=Math.PI/2;slab.position.y=level.elevation*M;group.add(slab);
  }

  // Walls, with the holes of their doors and windows.
  const byId=new Map(home.walls.map(w=>[w.id,w]));
  for(const wall of home.walls){
    const {level,group,clip}=of(wall.level);const dx=wall.x2-wall.x1,dy=wall.y2-wall.y1,length=Math.hypot(dx,dy);if(!length)continue;
    const start=-(byId.get(wall.atStart??'')?.thickness??0)/2,end=length+(byId.get(wall.atEnd??'')?.thickness??0)/2;
    const plain=lambert(wall.color??'#ece8e2',{clippingPlanes:[clip]}),cap=lambert('#8d857d',{clippingPlanes:[clip]});
    const face=(t?:Tex)=>t?lambert('#ffffff',{clippingPlanes:[clip],map:tiled(t.image)}):plain;
    const holder=new THREE.Group();holder.position.set(wall.x1*M,level.elevation*M,wall.y1*M);holder.rotation.y=-Math.atan2(dy,dx);group.add(holder);
    for(const b of blocks(start,end,Math.max(wall.h1,wall.h2),openings(wall,home.pieces))){
      const geometry=new THREE.BoxGeometry((b.to-b.from)*M,(b.top-b.bottom)*M,wall.thickness*M);
      geometry.translate((b.from+b.to)/2*M,(b.bottom+b.top)/2*M,0);
      const pos=geometry.attributes.position!,uv=geometry.attributes.uv!;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i)/M,y=pos.getY(i)/M;
        if(wall.h1!==wall.h2&&y>=b.top-.1&&b.top>=Math.max(wall.h1,wall.h2)-.1)pos.setY(i,(wall.h1+(wall.h2-wall.h1)*Math.min(1,Math.max(0,x/length)))*M);
        /* Wall textures repeat in real size on both faces. */
        const tex=i>=16&&i<20?wall.right:wall.left;if(i>=16&&tex)uv.setXY(i,x/tex.width,y/tex.height);
      }
      geometry.computeVertexNormals();
      holder.add(new THREE.Mesh(geometry,[cap,cap,cap,cap,face(wall.right),face(wall.left)]));
    }
  }

  // Furniture, doors, windows and lamps: each model is stretched to the size it has in the plan.
  const loader=new OBJLoader();const models=new Map<string,{object:THREE.Group;lib:ReturnType<typeof mtl>;dir:string}|undefined>();
  const model=(name:string)=>{
    if(!models.has(name)){
      const data=home.files[name];let entry:{object:THREE.Group;lib:ReturnType<typeof mtl>;dir:string}|undefined;
      if(data){
        const text=strFromU8(data),dir=name.includes('/')?name.slice(0,name.lastIndexOf('/')+1):'';
        const file=text.match(/^mtllib\s+(.+?)\s*$/m)?.[1];const lib=file&&home.files[dir+file]?mtl(strFromU8(home.files[dir+file]!)):{};
        try{entry={object:loader.parse(triangulate(text)),lib,dir};}catch{/* an unreadable model is left out */}
      }
      models.set(name,entry);
    }
    return models.get(name);
  };
  const pieces:Built['pieces']=[];
  for(const piece of home.pieces){
    const source=model(piece.model);if(!source)continue;const {level,group,clip}=of(piece.level);
    const object=source.object.clone(true);
    const clipping=piece.tag==='doorOrWindow'?[clip]:null;
    const material=(name:string,part='')=>{
      const own=piece.materials.find(m=>m.name===name),file=source.lib[name],named=NAMED[name];
      const tex=own?.texture??(own?.color?undefined:piece.texture);let color=own?.color??piece.color;if(color&&parseInt(color.slice(1),16)<0x101010)color='#262626';/* pure black would swallow every edge */
      const rgb=file?.rgb??named;const opacity=file?.opacity??named?.[3]??1;
      let map:THREE.Texture|null=null;
      if(tex)map=tiled(tex.image,Math.max(piece.width,piece.depth)/tex.width,Math.max(piece.height,piece.depth)/tex.height);
      else if(!color&&file?.map)map=tiled(source.dir+file.map);
      const out=lambert(tex||map?'#ffffff':color??(rgb?new THREE.Color().setRGB(rgb[0]!/255,rgb[1]!/255,rgb[2]!/255,THREE.SRGBColorSpace):'#b8b2aa'),{map,clippingPlanes:clipping});
      if(/glass/i.test(name)||opacity<1||(piece.tag==='doorOrWindow'&&/flblue|bluetint/i.test(name))){out.transparent=true;out.opacity=Math.min(opacity,.35);out.depthWrite=false;}
      /* The models paint their panes an opaque grey; the part's name says it is glass. */
      if(part.startsWith('sweethome3d_window_pane')){if(!own){out.color.set('#bfe0f5');out.map=null;}out.transparent=true;out.opacity=.25;out.depthWrite=false;}
      return out;
    };
    const bounds=new THREE.Box3().setFromObject(source.object);
    object.traverse(o=>{const mesh=o as THREE.Mesh;if(!mesh.isMesh)return;
      mesh.geometry=mesh.geometry.clone();if(!mesh.geometry.attributes.normal)mesh.geometry.computeVertexNormals();
      if(!mesh.geometry.attributes.uv)projectTexture(mesh.geometry,bounds);
      const m=movement(mesh.name,piece.moved);
      if(m)mesh.geometry.applyMatrix4(new THREE.Matrix4().set(m[0]!,m[1]!,m[2]!,m[3]!,m[4]!,m[5]!,m[6]!,m[7]!,m[8]!,m[9]!,m[10]!,m[11]!,0,0,0,1));
      mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>material(m.name,mesh.name)):material(mesh.material.name,mesh.name);});
    const turned=new THREE.Group();turned.add(object);
    if(piece.rotation){const r=piece.rotation;object.applyMatrix4(new THREE.Matrix4().set(r[0]!,r[1]!,r[2]!,0,r[3]!,r[4]!,r[5]!,0,r[6]!,r[7]!,r[8]!,0,0,0,0,1));}
    const box=new THREE.Box3().setFromObject(turned),size=box.getSize(new THREE.Vector3()),centre=box.getCenter(new THREE.Vector3());
    turned.position.sub(centre);
    const sized=new THREE.Group();sized.add(turned);
    sized.scale.set((piece.mirrored?-1:1)*piece.width*M/(size.x||1),piece.height*M/(size.y||1),piece.depth*M/(size.z||1));
    const placed=new THREE.Group();placed.add(sized);
    placed.position.set(piece.x*M,(level.elevation+piece.elevation+piece.height/2)*M,piece.y*M);placed.rotation.y=-piece.angle;
    group.add(placed);pieces.push({piece,object:placed});
  }
  return {root,levels,pieces,floors,urls};
}

export function dispose(built:Built){
  built.root.traverse(o=>{const mesh=o as THREE.Mesh;if(!mesh.isMesh)return;mesh.geometry.dispose();for(const m of ([] as THREE.Material[]).concat(mesh.material)){(m as THREE.MeshLambertMaterial).map?.dispose();m.dispose();}});
  for(const url of built.urls)URL.revokeObjectURL(url);
}
