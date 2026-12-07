import * as THREE from 'three';
import {addFlatironSignalBlades} from './flatironStreet.ts';
import {cityPart,IRON} from './newYorkBlocks.ts';
import {group,shared,unitCylinder} from './parts.ts';
import {makeCar} from './vehicles.ts';
import {surface,createWorldAppearance} from '../rendering/appearance.ts';
import {batchChunk} from '../rendering/batching.ts';
import {newYorkArtwork} from '../rendering/newYorkAtlas.ts';

let stationMaterial:THREE.MeshStandardMaterial|undefined;
function stationBoard() {
  if(!stationMaterial) {
    const c=document.createElement('canvas');c.width=1024;c.height=128;
    const g=c.getContext('2d')!;
    g.fillStyle='#172d30';g.fillRect(0,0,1024,128);
    g.fillStyle='#e4b969';g.fillRect(0,0,1024,6);
    g.fillStyle='#e36f38';g.beginPath();g.arc(68,66,41,0,Math.PI*2);g.fill();
    g.fillStyle='#fff5d9';g.font='bold 54px sans-serif';g.textAlign='center';g.fillText('F',68,85);
    g.textAlign='left';g.font='bold 56px sans-serif';g.fillText('SMITH–9 STS',139,85);
    g.fillStyle='#a9bdad';g.font='bold 25px sans-serif';g.fillText('DOWNTOWN',775,77);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
    stationMaterial=surface(new THREE.MeshStandardMaterial({map,roughness:.83}),'scenery');
  }
  return stationMaterial;
}

export function makeTaxi() {
  // Fixed sedan body. Geometry stays shared with the normal vehicles.
  const car=makeCar(()=>.6);car.name='nyc-yellow-cab';delete car.userData.assetFamily;
  car.traverse(o=>{
    if(o instanceof THREE.Mesh && o.material.userData.paletteRole==='paint')o.userData.sceneryTint=0xefad29;
  });
  cityPart(car,[.85,.32,.46],[0,1.83,-.15],0xffdd8a);
  for(const side of [-1,1])for(let i=0;i<5;i++)cityPart(car,[.035,.11,.13],[side*.933,.83,-.63+i*.26],0x252b2c,false);
  return car;
}

const umbrellaPanels=Array.from({length:8},(_,i)=>shared(new THREE.ConeGeometry(.5,1,3,1,true,i*Math.PI/4,Math.PI/4)));

/** The stainless cart and alternating fabric panels share the same city paint batch. */
export function makeFoodCart() {
  const cart=group('pad');cart.name='nyc-food-cart';
  cityPart(cart,[1.95,.79,.94],[0,.76,0],0xa2adaa);
  cityPart(cart,[2.04,.09,1],[0,1.2,0],0xd1d4bf);
  for(const x of [-.73,.73])for(const z of [-.5,.5]) {
    const wheel=cityPart(cart,[.42,.1,.42],[x,.27,z],0x374143,true,unitCylinder);wheel.rotation.x=Math.PI/2;
  }
  cityPart(cart,[.08,1.76,.08],[-.45,1.98,0],0x8a9692,true,unitCylinder);
  for(let i=0;i<8;i++)cityPart(cart,[2.8,.75,2.8],[-.45,2.57,0],i%2===0?0xe8ba51:0x447493,false,umbrellaPanels[i]);
  cityPart(cart,[.75,.23,.55],[.43,1.36,0],0xaeb1a1,true);
  for(let i=0;i<3;i++)cityPart(cart,[.12,.24,.12],[.86,1.36,-.25+i*.23],i%2===0?0xd1953b:0xbb503a,false,unitCylinder);
  return cart;
}

export function makeSignal(block:number,avenue?:'fifth'|'broadway') {
  const root=group();root.name='nyc-signal';
  const mastHeight=avenue?4.53:5.26;
  cityPart(root,[.19,mastHeight,.19],[0,mastHeight/2,0],0x6e7975,true,unitCylinder);
  cityPart(root,[.57,1.4,.48],[0,3.77,.19],0xd49a38);
  for(let i=0;i<3;i++) {
    const lens=cityPart(root,[.32,.1,.32],[0,4.22-i*.45,.463],i===2?0x9cd49c:0x3e3b31,false,unitCylinder);
    lens.rotation.x=Math.PI/2;
    cityPart(root,[.47,.08,.29],[0,4.43-i*.45,.45],0x504e3c,false);
  }
  if(avenue) {addFlatironSignalBlades(root,avenue);return root;}
  const streetSigns=['mercer','canal','orchard'] as const;
  for(let i=0;i<2;i++) {
    const yaw=i*Math.PI/2,y=4.71+i*.39;
    const name=streetSigns[(block+i)%streetSigns.length]!;
    cityPart(root,[1.78,.36,.08],[0,y,0],0x32694f,false).rotation.y=yaw;
    for(const face of [yaw,yaw+Math.PI]) {
      const label=newYorkArtwork(name,1.75,.34);label.rotation.y=face;
      label.position.set(Math.sin(face)*.043,y,Math.cos(face)*.043);root.add(label);
    }
  }
  return root;
}

const stationFace=new THREE.PlaneGeometry();stationFace.userData.shared=true;

/** Transverse rail viaduct, authored in a level frame. Only the piers touch the street. */
export function makeElCrossing(base:number,index=0) {
  const root=new THREE.Group();root.name='nyc-elevated-line';
  const y=12,span=118;
  for(const x of [-53,-29,-9,9,29,53]) {
    for(const z of [-2.5,2.5]) {
      cityPart(root,[.84,y-base,.65],[x,(y+base)/2,z],IRON);
      cityPart(root,[1.02,.42,.92],[x,base+.16,z],0x787b6c);
      for(const side of [-1,1])cityPart(root,[.28,2.1,.32],[x+side*.68,y-.82,z],IRON).rotation.z=-side*.77;
    }
  }
  cityPart(root,[span,.68,5.8],[0,y,0],0x4b5854);
  for(const side of [-1,1]) {
    cityPart(root,[span,.34,.36],[0,y+1.47,side*2.77],IRON);
    for(let x=-56;x<=56;x+=4) {
      cityPart(root,[.14,1.32,.15],[x,y+.83,side*2.77],0x425852,false);
      cityPart(root,[.14,4.1,.15],[x+2,y+.84,side*2.77],0x425852,false).rotation.z=(x%8===0?1:-1)*1.28;
    }
    cityPart(root,[span,.14,.14],[0,y+.39,side*.83],0x909c9e,false);
  }
  for(const sign of [-1,1]) {
    const x=sign*50, inner=sign*40.4;
    // Covered approaches conceal the shortened offstage track from either side of the avenue.
    cityPart(root,[18.8,.28,4.17],[x,y+4.04,0],0x738680);
    for(const side of [-1,1]) {
      cityPart(root,[18.6,3.56,.17],[x,y+2.12,side*1.91],0x435755);
      cityPart(root,[18.88,.16,.21],[x,y+3.48,side*1.99],0x798b80,false);
      for(const dx of [-8.9,-3.1,3.1,8.9])cityPart(root,[.17,3.56,.14],[x+dx,y+2.12,side*2.02],IRON,false);
    }
    cityPart(root,[.18,3.6,3.9],[sign*59.23,y+2.12,0],IRON);
    cityPart(root,[.26,.32,4.25],[inner,y+3.9,0],0x829388);
    const mouth=cityPart(root,[.12,3.56,3.72],[sign*41.7,y+2.12,0],0x1b2527,false);
    mouth.name='el-tunnel-shadow';
  }
  cityPart(root,[13.4,1.54,.12],[0,y-.07,2.98],IRON);
  const sign=new THREE.Mesh(stationFace,stationBoard());sign.scale.set(13.2,1.48,1);
  sign.position.set(0,y-.07,3.05);sign.userData.collision=false;root.add(sign);
  const train=makeElTrain(index);
  root.add(train);
  return Object.assign(root,{train});
}


export const EL_CAR = {length:15.46, bottom:12.72, top:15.665, width:2.78, portal:50, speed:7.8, circuit:151} as const;

/** A three-car consist travels rightward, with a short gap before the next service arrives. */
export function elCarX(time:number,index:number,car:number) {
  const phase=time*EL_CAR.speed+EL_CAR.portal-8.5-car*15.9+(index/8)*37;
  return THREE.MathUtils.euclideanModulo(phase,EL_CAR.circuit)-EL_CAR.portal;
}

let carTemplate:THREE.Mesh|undefined;
function makeElCar() {
  if(!carTemplate) {
    const body=new THREE.Group(), center=(EL_CAR.bottom+EL_CAR.top)/2, y=12-center;
    cityPart(body,[15.35,2.8,2.68],[0,y+2.12,0],0xb9c1bd);
    cityPart(body,[EL_CAR.length,.19,EL_CAR.width],[0,y+3.57,0],0x818e8d);
    for(const side of [-1,1]) {
      cityPart(body,[15.2,.19,.04],[0,y+1.39,side*1.35],0x42616a,false);
      for(let bay=0;bay<8;bay++){
        const bx=-6.54+bay*1.86, door=bay===2 || bay===5;
        if(door)cityPart(body,[1.48,2.4,.045],[bx,y+2.06,side*1.37],0x7c8f91,false);
        cityPart(body,[door?1.07:1.24,.88,.06],[bx,y+2.52,side*1.41],0x344c56,false);
        if(door)cityPart(body,[.06,2.25,.06],[bx,y+2.03,side*1.445],0x49595b,false);
      }
      // The cab windows and marker lights read as the leading car emerges from the portal.
      cityPart(body,[.045,.85,1.78],[side*7.69,y+2.53,0],0x344c56,false);
      for(const z of [-.9,.9])cityPart(body,[.05,.23,.26],[side*7.70,y+1.69,z],side>0?0xffe7a7:0xb95745,false);
    }
    // All of the stainless bodywork uses one vertex-coloured mesh across every crossing.
    for(const _ of batchChunk(body,createWorldAppearance())){void _;}
    carTemplate=body.children[0] as THREE.Mesh;
    shared(carTemplate.geometry);
    carTemplate.name='nyc-el-car';
    carTemplate.position.y=center;
  }
  return carTemplate.clone();
}

function makeElTrain(index:number) {
  const train=new THREE.Group();
  train.name='nyc-el-train';
  train.userData.collision=false;
  train.userData.looseProp=true;
  for(let i=0;i<3;i++) {
    const car=makeElCar(),x=elCarX(0,index,i);
    car.position.x=Math.min(x,EL_CAR.portal);
    car.visible=x<=EL_CAR.portal;
    train.add(car);
  }
  return train;
}
