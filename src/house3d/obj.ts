import {Box3,BufferAttribute,BufferGeometry,ShapeUtils,Vector2,Vector3} from 'three';

/** Cuts every face with more than three corners into triangles before the model is loaded.
    OBJLoader fans them from the first corner, which paints over the opening of a U-shaped
    door or window frame. */
export function triangulate(text:string):string{
  const vertices:number[][]=[];
  return text.split('\n').map(line=>{
    if(line.startsWith('v ')){vertices.push(line.trim().split(/\s+/).slice(1,4).map(Number));return line;}
    if(!line.startsWith('f '))return line;
    const corners=line.trim().split(/\s+/).slice(1);if(corners.length<4)return line;
    const points=corners.map(c=>{const i=parseInt(c,10);return vertices[i<0?vertices.length+i:i-1];});
    if(points.some(p=>!p))return line;
    /* Flatten along the axis the face looks down most (Newell's normal). */
    const normal=[0,0,0];
    points.forEach((p,i)=>{const q=points[(i+1)%points.length]!;for(let k=0;k<3;k++){const a=(k+1)%3,b=(k+2)%3;normal[k]!+=(p![a]!-q[a]!)*(p![b]!+q[b]!);}});
    const size=normal.map(Math.abs),axis=size.indexOf(Math.max(...size)),a=(axis+1)%3,b=(axis+2)%3;
    const flat=points.map(p=>new Vector2(p![a]!,p![b]!));
    const triangles=ShapeUtils.triangulateShape([...flat],[]);if(!triangles.length)return line;
    const turn=Math.sign(ShapeUtils.area(flat));
    return triangles.map(t=>{const order=Math.sign(ShapeUtils.area(t.map(i=>flat[i]!)))===-turn?[t[0]!,t[2]!,t[1]!]:t;return 'f '+order.map(i=>corners[i!]!).join(' ');}).join('\n');
  }).join('\n');
}

/** Texture coordinates for a model that brings none: the picture is laid flat onto each
    face, from the side that face looks to, across the whole size of the model. */
export function projectTexture(geometry:BufferGeometry,box:Box3){
  const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
  const size=box.getSize(new Vector3()),min=box.min,uv=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    const x=(position.getX(i)-min.x)/(size.x||1),y=(position.getY(i)-min.y)/(size.y||1),z=(position.getZ(i)-min.z)/(size.z||1);
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i),ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
    const [u,v]=az>=ax&&az>=ay?[nz<0?1-x:x,y]:ax>=ay?[nx<0?z:1-z,y]:[x,ny<0?z:1-z];
    uv[i*2]=u!;uv[i*2+1]=v!;
  }
  geometry.setAttribute('uv',new BufferAttribute(uv,2));
}
