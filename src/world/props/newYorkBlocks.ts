import * as THREE from 'three';
import {newYorkShell} from '../rendering/newYorkAtlas.ts';
import {group,shared,unitBox,unitCylinder} from './parts.ts';
import {sceneryMaterial} from './variety.ts';

const paint=sceneryMaterial(0xffffff,0.08,0.79);
const tankCap=shared(new THREE.ConeGeometry(.5,1,12));
export const IRON=0x344748, LIMESTONE=0xd6be98;
type Vec3=[number,number,number];

/** Paint colours become compact vertex colours in the static chunk batch. */
export function cityPart(root:THREE.Object3D,size:Vec3,position:Vec3,color:number,solid=true,geometry:THREE.BufferGeometry=unitBox) {
  const mesh=new THREE.Mesh(geometry,paint);
  mesh.scale.set(...size);mesh.position.set(...position);mesh.userData.sceneryTint=color;
  if(!solid)mesh.userData.collision=false;
  root.add(mesh);return mesh;
}

function waterTank(root:THREE.Group,x:number,y:number,z:number) {
  for(const dx of [-1,1])for(const dz of [-1,1])cityPart(root,[.19,1.75,.19],[x+dx,y+.87,z+dz],IRON);
  cityPart(root,[3.3,3.8,3.3],[x,y+3.5,z],0x967457,true,unitCylinder);
  for(const dy of [2,3.5,5])cityPart(root,[3.38,.11,3.38],[x,y+dy,z],IRON,false,unitCylinder);
  cityPart(root,[3.7,.92,3.7],[x,y+5.86,z],0x586767,true,tankCap);
}

function escape(root:THREE.Group,width:number,height:number,depth:number) {
  const cx=width*.17,front=depth/2+.54,step=height*.15;
  for(let tier=0;tier<4;tier++) {
    const y=height*(.29+tier*.15);
    cityPart(root,[3.65,.14,1.14],[cx,y,front],IRON);
    cityPart(root,[3.68,.09,.09],[cx,y+.88,front+.52],IRON,false);
    for(const dx of [-1.74,-.9,0,.9,1.74])cityPart(root,[.07,.88,.07],[cx+dx,y+.44,front+.52],IRON,false);
    if(tier===3)continue;
    // Each ladder switches direction at its landing.
    const tilt=(tier%2===0?1:-1)*Math.atan2(2.2,step);
    for(const dz of [-.17,.17])cityPart(root,[.1,Math.hypot(step,2.2),.1],[cx,y+step/2,front+dz],IRON,false).rotation.z=tilt;
    for(let rung=1;rung<6;rung++)cityPart(root,[.11,.09,.44],[cx+(tier%2===0?1:-1)*(1.1-2.2*rung/6),y+step*rung/6,front],IRON,false);
  }
}

export function makeTenement(rng:()=>number,cell:number,detail:boolean,rooftopSign?:THREE.Group) {
  const root=group('pad'),width=15+rng()*3.5,depth=10+rng()*3,height=14+rng()*7;
  root.name='nyc-tenement';
  const face=newYorkShell(cell,width,height,depth);face.position.y=height/2;root.add(face);
  cityPart(root,[width+.65,.42,depth+.7],[0,height+.2,0],LIMESTONE);
  cityPart(root,[width-.28,.07,depth-.28],[0,height+.44,0],0x4a4b4a);
  cityPart(root,[width+.25,.23,depth+.32],[0,height-.39,0],0x5a5149,false);
  const awning=[0x8f423c,0x3c6e5c,0x415d67,0xba713d][cell]!;
  const roof=cityPart(root,[width*.9,.13,1.55],[0,height*.153,depth/2+.66],awning,true);
  roof.rotation.x=.16;
  cityPart(root,[width*.9,.25,.1],[0,height*.153-.19,depth/2+1.37],awning,false);
  if(detail)escape(root,width,height,depth);
  const hasTank=rng()<.64;
  if(rooftopSign) {
    rooftopSign.position.y=height+.48;root.add(rooftopSign);
  }else if(hasTank)waterTank(root,-width*.24,height+.4,-depth*.18);
  else cityPart(root,[2.8,1.7,2.5],[width*.22,height+1.25,0],0x88847a);
  return root;
}

export function makeCityTower(rng:()=>number,cell:number,spire:boolean) {
  const root=group('pad'),width=14+rng()*8,depth=13+rng()*7;
  const height=spire?48+rng()*10:24+rng()*26;
  root.name=spire?'nyc-setback-tower':'nyc-office-block';
  let y=0;
  const tiers=spire?[[1,.67],[.79,.21],[.58,.12]]:[[1,1]];
  for(const [scale,portion] of tiers) {
    const h=height*portion;
    const shell=newYorkShell(cell,width*scale,h,depth*scale);shell.position.y=y+h/2;root.add(shell);
    y+=h;
    cityPart(root,[width*scale+.25,.29,depth*scale+.25],[0,y+.09,0],cell%2===0?LIMESTONE:0x60757b);
  }
  if(spire) {
    cityPart(root,[width*.32,3.5,depth*.32],[0,y+1.75,0],LIMESTONE);
    cityPart(root,[2.2,5,2.2],[0,y+5.9,0],0xb9c4bd,true,tankCap);
    cityPart(root,[.19,5.4,.19],[0,y+10.2,0],0x8b9999);
  }else{
    cityPart(root,[width*.33,2.1,depth*.27],[0,y+1.1,0],0x6e7674);
  }
  return root;
}
