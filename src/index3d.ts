import {Futureshock3dCard} from './house3d/card';
if(!customElements.get('futureshock-3d-card'))customElements.define('futureshock-3d-card',Futureshock3dCard);
const registry=(window as any).customCards||((window as any).customCards=[]);
if(!registry.some((c:any)=>c.type==='futureshock-3d-card'))registry.push({type:'futureshock-3d-card',name:'Futureshock 3D',description:'Your home from a Sweet Home 3D file, with its lights and sensors.',preview:false});
