import * as THREE from 'three';
import {box, metal, shared} from './parts.ts';
import {facadeMaterial} from '../rendering/appearance.ts';
import {campaignPosters} from './campaignPosters.ts';

// Print directly on the front of the steel panel. Its sides and back sample the dark border.
const panel=shared(new THREE.BoxGeometry(11.44,5.13,.22));
const normals=panel.getAttribute('normal'),uv=panel.getAttribute('uv');
for(let i=0;i<normals.count;i++)if(normals.getZ(i)!==1)uv.setXY(i,0,0);
const posters=new Map<number,THREE.MeshBasicMaterial>();

function poster(index:number) {
  const cached=posters.get(index);
  if(cached)return cached;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=448;
  const g=canvas.getContext('2d')!;
  campaignPosters[index](g);
  g.fillStyle='#26302f';
  g.fillRect(0,0,canvas.width,10);g.fillRect(0,canvas.height-10,canvas.width,10);
  g.fillRect(0,0,10,canvas.height);g.fillRect(canvas.width-10,0,10,canvas.height);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const material=facadeMaterial(new THREE.MeshBasicMaterial({map,toneMapped:false}));
  material.userData.surface='obstacle';
  posters.set(index,material);
  return material;
}

export function rooftopBillboard(index:number) {
  const root=new THREE.Group();
  root.name='rooftop-billboard';root.userData.collision=false;
  for(const x of [-4,0,4]) {
    box(root,[.14,1.32,.18],[x,.66,-.12],metal);
    const brace=box(root,[.12,Math.hypot(4,2),.12],[x,2,-1.12],metal);
    brace.rotation.x=Math.atan2(2,4);
  }
  box(root,[11.65,.12,.70],[0,1.24,.16],metal);
  const sign=new THREE.Mesh(panel,poster(index%campaignPosters.length));
  sign.position.y=3.87;root.add(sign);
  return root;
}
