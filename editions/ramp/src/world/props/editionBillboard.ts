import * as THREE from 'three';
import {box, dark, metal, shared} from './parts.ts';
import {campaignPosters} from './campaignPosters.ts';

const panel=shared(new THREE.PlaneGeometry(11.2,4.9));
const posters=new Map<number,THREE.MeshBasicMaterial>();

function poster(index:number) {
  const cached=posters.get(index);
  if(cached)return cached;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=448;
  campaignPosters[index](canvas.getContext('2d')!);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const material=new THREE.MeshBasicMaterial({map,toneMapped:false});
  material.userData.surface='obstacle';
  posters.set(index,material);
  return material;
}

export function rooftopBillboard(index:number) {
  const root=new THREE.Group();
  root.name='rooftop-billboard';root.userData.collision=false;
  for(const x of [-4,0,4]) {
    box(root,[.14,5.9,.18],[x,2.95,-.12],metal);
    const brace=box(root,[.12,Math.hypot(4,2),.12],[x,2,-1.12],metal);
    brace.rotation.x=Math.atan2(2,4);
  }
  box(root,[11.44,5.13,.22],[0,3.87,0],dark);
  box(root,[11.65,.12,.70],[0,1.32,.16],metal);
  const face=new THREE.Mesh(panel,poster(index%campaignPosters.length));
  face.position.set(0,3.87,.125);root.add(face);
  return root;
}
