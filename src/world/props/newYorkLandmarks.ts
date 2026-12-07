import * as THREE from 'three';
import {newYorkArtwork,newYorkShell} from '../rendering/newYorkAtlas.ts';
import {cityPart,IRON,LIMESTONE} from './newYorkBlocks.ts';
import {group,shared,unitCylinder,unitPyramid} from './parts.ts';

type Vec3=[number,number,number];

function shell(root:THREE.Group,cell:number,w:number,h:number,d:number,at:Vec3) {
  const mesh=newYorkShell(cell,w,h,d);mesh.position.set(...at);root.add(mesh);
}

function art(root:THREE.Group,kind:Parameters<typeof newYorkArtwork>[0],w:number,h:number,at:Vec3,yaw=0) {
  const mesh=newYorkArtwork(kind,w,h);mesh.position.set(...at);mesh.rotation.y=yaw;root.add(mesh);
}

/** SoHo-style loft with continuous window bays and a cast-iron colonnade at street level. */
export function makeCastIronLoft(rng:()=>number) {
  const root=group('pad'),w=16.4+rng()*2,h=12+rng()*5,d=11.3;
  const iron=rng()<.5?0x63887b:0xb6a88c,highlight=0xe1cfaa;
  root.name='nyc-cast-iron-loft';
  shell(root,8,w,h,d,[0,h/2,0]);
  for(const y of [h*.26,h*.51,h*.76,h]) {
    cityPart(root,[w+.28,.19,d+.32],[0,y+.05,0],iron,false);
    cityPart(root,[w+.42,.08,d+.48],[0,y+.18,0],highlight,false);
  }
  for(let bay=0;bay<=4;bay++) {
    const x=(bay/4-.5)*(w-.34);
    cityPart(root,[.35,h*.24,.42],[x,h*.12,d/2+.24],iron);
    cityPart(root,[.55,.49,.61],[x,.245,d/2+.24],iron);
    cityPart(root,[.61,.21,.63],[x,h*.242,d/2+.24],highlight,false);
  }
  cityPart(root,[w+.36,.39,1.1],[0,h*.256,d/2+.21],iron);
  for(let i=0;i<12;i++)cityPart(root,[.32,.42,.5],[(i/11-.5)*(w-.5),h-.13,d/2+.2],iron,false);
  return root;
}

/** A stepped terra-cotta crown, two-sided blade sign, and a lightbox projecting over the doors. */
export function makeCinema() {
  const root=group('pad'),d=11.2,w=17.4,h=13.2,coral=0x9b4540,gilt=0xf4b86e;
  root.name='nyc-metro-cinema';
  shell(root,10,w,h,d,[0,h/2,0]);
  cityPart(root,[w+.35,.36,d+.32],[0,h+.08,0],0xc99b7d);
  let parapet=h+.27;
  for(const [span,height] of [[12,.52],[8.1,.49],[4.3,.46]] as const) {
    cityPart(root,[span,height,.8],[0,parapet+height/2,d/2-.12],0xd5a384);
    parapet+=height;
  }
  const front=d/2;
  for(const x of [-5.65,-1.7,1.7,5.65]) {
    cityPart(root,[.3,h+.26,.56],[x,(h+.26)/2,front+.04],0xe8bc91,false);
  }
  cityPart(root,[13.4,.95,3.15],[0,4.04,front+1.45],coral);
  cityPart(root,[13.63,.13,3.3],[0,4.59,front+1.45],gilt,false);
  cityPart(root,[13.63,.13,3.3],[0,3.49,front+1.45],gilt,false);
  art(root,'marquee',12.94,.87,[0,4.04,front+3.04]);
  for(const side of [-1,1])art(root,'marquee',2.94,.84,[side*6.72,4.04,front+1.45],side*Math.PI/2);
  const signX=-3.55,signZ=front+2.1;
  for(const y of [6.3,11.8])cityPart(root,[.23,.24,2],[signX,y,front+.94],IRON);
  cityPart(root,[.43,9.3,2.1],[signX,9.4,signZ],coral);
  for(const side of [-1,1])art(root,'blade',2.05,9.14,[signX+side*.222,9.4,signZ],side*Math.PI/2);
  cityPart(root,[.19,9.05,.12],[signX,9.4,signZ+1.05],gilt,false);
  return root;
}

const shedRoof=shared((()=>{
  // A sawtooth clerestory, with a steep north-facing glass plane and a broad sloping roof.
  const shape=new THREE.Shape([new THREE.Vector2(-.5,0),new THREE.Vector2(.27,1),new THREE.Vector2(.5,0)]);
  const g=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1,curveSegments:1});
  g.translate(0,0,-.5);return g;
})());

export function makeProduceMarket() {
  const root=group('pad'),w=17,d=10.4,h=6.7,green=0x32655b;
  root.name='nyc-produce-market';
  shell(root,9,w,h,d,[0,h/2,0]);
  for(let i=0;i<3;i++) {
    cityPart(root,[w/3,1.65,d],[(i-1)*w/3,h,0],0x879b8c,true,shedRoof);
    const glass=cityPart(root,[.22,1.92,d-.38],[(i-1)*w/3+w/3*.378,h+.83,0],0x547471,false);
    glass.rotation.z=.66;
  }
  const stripes=17;
  for(let i=0;i<stripes;i++) {
    const x=(i-(stripes-1)/2)*w/stripes,shade=i%2===0?green:0xe0cea6;
    cityPart(root,[w/stripes,.16,2.12],[x,3,d/2+.92],shade).rotation.x=.15;
    cityPart(root,[w/stripes,.29,.09],[x,2.71,d/2+1.95],shade,false);
  }
  for(const x of [-6.5,-3.9,3.9,6.5]) {
    cityPart(root,[2.1,.85,1.18],[x,.46,d/2+.78],0xa37a51);
    const fruit=x<0?(x<-5?0xc8833c:0xb74e3d):(x>5?0xccaa4d:0x6f8856);
    cityPart(root,[1.86,.2,.94],[x,.93,d/2+.78],fruit,false);
    for(const y of [.23,.61])cityPart(root,[2,.07,.05],[x,y,d/2+1.39],0x73563f,false);
  }
  return root;
}

export function makeHandballCourt() {
  const root=group('pad'),w=16.8,d=11.4,h=6.3,blue=0x5e8588,white=0xf4dfb8;
  root.name='nyc-handball-court';
  cityPart(root,[w,.15,d],[0,.075,0],blue);
  cityPart(root,[w,h,.5],[0,h/2+.15,-d/2+.25],0xaeaea0);
  art(root,'mural',w-.4,h-.32,[0,h/2+.18,-d/2+.51]);
  cityPart(root,[w+.14,.18,.64],[0,h+.17,-d/2+.25],0xa1a496);
  for(const x of [-w/2+.8,w/2-.8])cityPart(root,[.1,.01,d-1.1],[x,.156,.04],white,false);
  for(const z of [-.55,3.67])cityPart(root,[w-1.52,.01,.1],[0,.157,z],white,false);
  cityPart(root,[.1,.01,4.26],[0,.156,1.56],white,false);
  return root;
}

/** A tall four-sided civic clock visible through the low market and theater roofs. */
export function makeClockTower() {
  const root=group('pad'),copper=0x587e76,stone=0xc6ac8a;
  root.name='nyc-clock-tower';
  shell(root,4,12.2,31,11.6,[0,15.5,0]);
  cityPart(root,[12.6,.47,12],[0,31,0],LIMESTONE);
  shell(root,6,8.3,9,8.3,[0,35.6,0]);
  cityPart(root,[9,.47,9],[0,40.16,0],stone);
  cityPart(root,[7.4,6.9,7.4],[0,43.63,0],copper);
  for(let i=0;i<4;i++) {
    const yaw=i*Math.PI/2;
    art(root,'clock',5.6,5.6,[Math.sin(yaw)*3.71,43.7,Math.cos(yaw)*3.71],yaw);
  }
  cityPart(root,[8.3,.49,8.3],[0,47.1,0],stone);
  cityPart(root,[8.2,5.4,8.2],[0,50,0],copper,true,unitPyramid);
  cityPart(root,[.32,2.1,.32],[0,53.5,0],stone,true,unitCylinder);
  return root;
}

export function makeNewsstand() {
  const root=group('pad'),green=0x456b61;
  root.name='nyc-newsstand';
  cityPart(root,[3.65,2.5,1.67],[0,1.25,0],green);
  art(root,'news',3.38,1.5,[0,1.57,.844]);
  cityPart(root,[3.99,.2,2],[0,2.53,.08],0xc5c2a9);
  cityPart(root,[3.75,.13,.59],[0,.86,.98],0xd3cbb1);
  for(const x of [-1.5,-.54,.42])cityPart(root,[.67,.09,.37],[x,.98,1.02],0xe9d7b4,false);
  for(let i=0;i<6;i++)cityPart(root,[.08,.58,.08],[-1.56+i*.64,.41,.853],0x354a44,false);
  return root;
}
