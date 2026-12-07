import * as THREE from 'three';
import {flatironStreetArt} from '../rendering/flatironStreetArt.ts';
import {cityPart} from './newYorkBlocks.ts';
import {group,shared} from './parts.ts';

type Vec3=[number,number,number];
const gilt=0xc6a466,polished=0xe2c58a,bronze=0x8a704d,iron=0x435453;
const octagon=shared(new THREE.CylinderGeometry(.5,.5,1,8));

function relief(outline:number[][],depth:number) {
  const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
  return shared(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1}).translate(0,0,-depth/2));
}

function label(root:THREE.Group,kind:Parameters<typeof flatironStreetArt>[0],w:number,h:number,at:Vec3,yaw=0) {
  const mesh=flatironStreetArt(kind);mesh.position.set(...at);mesh.scale.set(w,h,1);
  mesh.rotation.y=yaw;root.add(mesh);return mesh;
}

const dialDrum=shared(new THREE.CylinderGeometry(.5,.5,1,32,1,true));
const column=shared(new THREE.LatheGeometry([
  [.245,0],[.245,.06],[.201,.1],[.185,.16],[.166,.2],[.148,1.32],
  [.184,1.345],[.184,1.41],[.245,1.45],[.245,1.5],
].map(([r,y])=>new THREE.Vector2(r,y)),12));
const crest=relief([
  [-.45,0],[-.43,.14],[-.29,.18],[-.32,.27],[-.20,.26],[-.20,.38],[-.1,.35],[0,.46],
  [.1,.35],[.20,.38],[.20,.26],[.32,.27],[.29,.18],[.43,.14],[.45,0],[.23,.035],[0,.15],[-.23,.035],
],.24);
const shield=relief([[-.105,.09],[-.09,.25],[0,.3],[.09,.25],[.105,.09],[0,.025]],.06);

/** Hecla Iron Works' two-faced 1909 clock outside 200 Fifth Avenue. The dials face ±Z. */
export function makeFifthAvenueClock() {
  const root=group();root.name='nyc-fifth-avenue-clock';
  cityPart(root,[.77,.13,.74],[0,.065,0],bronze);
  cityPart(root,[.68,.14,.65],[0,.2,0],gilt);
  cityPart(root,[.57,.81,.55],[0,.675,0],gilt);
  for(const side of [-1,1]) {
    label(root,'panel',.43,.68,[0,.68,side*.282],side===1?0:Math.PI);
    label(root,'panel',.40,.68,[side*.292,.68,0],side*Math.PI/2);
  }
  cityPart(root,[.69,.12,.67],[0,1.13,0],polished);
  cityPart(root,[1,1,1],[0,1.18,0],gilt,true,column);
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5;
    cityPart(root,[.031,1.03,.025],[Math.sin(a)*.16,1.94,Math.cos(a)*.16],polished,false).rotation.y=a;
  }
  cityPart(root,[.60,.14,.43],[0,2.69,0],bronze);
  for(const side of [-1,1]) {
    const scroll=cityPart(root,[.24,.46,.24],[side*.25,2.71,0],polished,false,octagon);
    scroll.rotation.x=Math.PI/2;
  }
  const center=3.52;
  const drum=cityPart(root,[1.61,.39,1.61],[0,center,0],bronze,true,dialDrum);
  drum.rotation.x=Math.PI/2;
  cityPart(root,[1,1,1],[0,4.18,0],gilt,true,crest);
  for(const side of [-1,1]) {
    label(root,'dial',1.61,1.61,[0,center,side*.196],side===1?0:Math.PI);
    cityPart(root,[1,1,1],[0,4.27,side*.15],polished,false,shield);
  }
  return root;
}

function blade(root:THREE.Group,kind:'west23'|'broadway'|'fifth'|'oneWay',at:Vec3,yaw:number,w:number) {
  const arm=group();arm.position.set(...at);arm.rotation.y=yaw;root.add(arm);
  cityPart(arm,[w,.42,.10],[0,0,0],kind==='oneWay'?0x253536:0x235b4c,false);
  label(arm,kind,w-.025,.405,[0,0,.057]);
  if(kind!=='oneWay')label(arm,kind,w-.025,.405,[0,0,-.057],Math.PI);
}

/** Fit the crossroads lettering to the existing signal mast, clear of the signal lenses. */
export function addFlatironSignalBlades(root:THREE.Group,avenue:'broadway'|'fifth') {
  cityPart(root,[.075,.75,.075],[0,4.90,0],iron,false,octagon);
  blade(root,avenue,[0,5.20,0],0,2.26);
  blade(root,'west23',[0,4.74,0],avenue==='broadway'?-.39*Math.PI:.47*Math.PI,2.0);
  cityPart(root,[.52,.08,.085],[.23,4.24,0],iron,false);
  blade(root,'oneWay',[1.05,4.24,0],0,1.56);
}

const plazaFootprint=relief([[-5,-4],[5,-4],[1.4,4],[-5,4]],1).rotateX(-Math.PI/2);
const pot=shared(new THREE.CylinderGeometry(.5,.375,1,10));
const folded=shared(new THREE.LatheGeometry([
  [.22,0],[.10,.34],[.22,.64],[.045,1.13],[0,1.17],
].map(([r,y])=>new THREE.Vector2(r,y)),8));
const canopyPanel=shared((()=>{
  const a=Math.PI/4,edge=.5;
  const left=[0,.1,edge],right=[Math.sin(a)*edge,.1,Math.cos(a)*edge];
  const a0=[left[0],0,left[2]],a1=[right[0],0,right[2]];
  const pos=[0,.48,0,...left,...right,...left,...a0,...a1,...left,...a1,...right];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.computeVertexNormals();return g;
})());
const leaves=shared((()=>{
  const pos:number[]=[];
  // Folded, pointed leaves keep the planters recognizable against the lighter paving.
  for(let i=0;i<7;i++) {
    const a=i*2.39996,r=.34+(i%4)*.07,h=.42+(i%3)*.13;
    const radial=(across:number,out:number,y:number)=>[Math.sin(a)*out+Math.cos(a)*across,y,Math.cos(a)*out-Math.sin(a)*across];
    const base=radial(0,.025,0),l=radial(-.13,r*.60,h*.62),rr=radial(.13,r*.60,h*.62);
    const mid=radial(0,r*.57,h*.85),tip=radial(0,r,h);
    const faces=[[base,l,mid],[base,mid,rr],[l,tip,mid],[rr,mid,tip]];
    for(const [a,b,c] of faces)pos.push(...a,...b,...c,...c,...b,...a);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.computeVertexNormals();return g;
})());

function planter(root:THREE.Group,x:number,z:number) {
  cityPart(root,[1.22,.68,1.22],[x,.35,z],0x7f8981,true,pot);
  cityPart(root,[1.27,.075,1.27],[x,.705,z],0xb2b6a8,false,octagon);
  cityPart(root,[1.12,.055,1.12],[x,.754,z],0x615746,false,octagon);
  cityPart(root,[1.22,.84,1.22],[x,.76,z],0x517157,false,leaves);
  cityPart(root,[.83,1.15,.83],[x,.76,z],0x8c985c,false,leaves).rotation.y=1.44;
}

function chair(root:THREE.Group,x:number,z:number,yaw:number) {
  const seat=group();seat.position.set(x,0,z);seat.rotation.y=yaw;root.add(seat);
  const slat=0xac5349;
  cityPart(seat,[.53,.085,.47],[0,.46,0],slat);
  for(const side of [-1,1]) {
    cityPart(seat,[.045,.94,.047],[side*.21,.48,-.03],iron,false).rotation.x=.46;
    cityPart(seat,[.045,.60,.047],[side*.21,.28,-.015],iron,false).rotation.x=-.55;
  }
  for(const y of [.77,.9])cityPart(seat,[.56,.10,.055],[0,y,.15+(y-.77)*.46],slat,false).rotation.x=.30;
}

function table(root:THREE.Group,x:number,z:number,open:boolean) {
  cityPart(root,[.53,.057,.53],[x,.038,z],iron,true,octagon);
  cityPart(root,[.095,.77,.095],[x,.44,z],iron,true,octagon);
  cityPart(root,[1.23,.075,1.23],[x,.84,z],0xaab1a0,true,octagon);
  cityPart(root,[.07,1.76,.07],[x,1.72,z],0x766b56,false,octagon);
  if(open) {
    for(let i=0;i<8;i++) {
      const panel=cityPart(root,[3.32,.99,3.32],[x,2.16,z],i%2?0xd9ab41:0xe6b94c,false,canopyPanel);
      panel.rotation.y=i*Math.PI/4;
    }
    cityPart(root,[.08,.10,.08],[x,2.67,z],iron,false,octagon);
  } else {
    cityPart(root,[1,1,1],[x,1.52,z],0xe1b34c,false,folded);
    cityPart(root,[.26,.065,.26],[x,1.86,z],0x826c44,false,octagon);
  }
}

/** Tan gravel plaza tapering from the 23rd St end (+Z), with a local walking map and movable furniture. */
export function makeFlatironNorthPlaza() {
  const root=group('pad');root.name='nyc-flatiron-north-plaza';root.userData.shadow='none';
  root.userData.padGeometry=plazaFootprint;
  cityPart(root,[1,.10,1],[0,.05,0],0xad9f88,true,plazaFootprint);
  const gravel=flatironStreetArt('gravel');gravel.position.set(-.015,.109,0);
  gravel.rotation.x=-Math.PI/2;gravel.scale.set(9.75,7.76,1);root.add(gravel);
  const deck=group();deck.position.y=.11;root.add(deck);
  const kiosk=group();kiosk.position.set(-3.92,0,-.9);kiosk.rotation.y=.27;deck.add(kiosk);
  cityPart(kiosk,[1.17,.13,.54],[0,.065,0],0x646f65);
  cityPart(kiosk,[1.08,2.10,.32],[0,1.11,0],0x2e4948);
  for(const side of [-1,1])label(kiosk,'map',1.00,1.46,[0,1.39,side*.171],side===1?0:Math.PI);
  table(deck,-1.63,-1.79,true);chair(deck,-2.60,-1.81,-1.41);chair(deck,-.9,-1.18,.86);
  table(deck,1.49,1.43,false);chair(deck,.62,1.68,-1.19);chair(deck,2.37,1.51,1.56);
  planter(deck,-3.91,2.89);planter(deck,.46,-2.91);planter(deck,3.76,2.96);
  return root;
}
