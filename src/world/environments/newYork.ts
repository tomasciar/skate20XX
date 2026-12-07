import * as THREE from 'three';
import {createLayoutContext,facing} from './layout.ts';
import type {DistrictContext} from './layout.ts';
import {makeCityTower,makeTenement} from '../props/newYorkBlocks.ts';
import {makeFoodCart,makeSignal,makeTaxi} from '../props/newYorkTransit.ts';
import {makeCar} from '../props/vehicles.ts';
import {makeCityHydrant} from '../props/city.ts';
import {makeBench,makeLamp} from '../props/furniture.ts';
import type {Encounter} from '../planning/generation.ts';

const mod=(n:number,m:number)=>((n%m)+m)%m;

function plazaSide(index:number) { return mod(Math.floor(index/2),2)===0?-1:1; }

/** Two blocks share a plaza, linking a brick wall bank to a low granite grind. */
export function cityEncounters(index:number,road:Encounter[]):Encounter[] {
  const side=plazaSide(index);
  return [...road,index%2===0
    ? {kind:'bank',x:side*20,along:24,width:7,length:18,height:2.5}
    : {kind:'ledge',x:side*19,along:29,width:1.1,length:21,height:.49}];
}

export function* populateNewYork(context:DistrictContext) {
  const {index,rng}=context;
  const layout=createLayoutContext(context);
  for(const side of [-1,1]) {
    // Alternating streetwall, mid-block lofts, and a staggered skyline frame the downhill view.
    // Each row has its own setback so reserved skate lines can pass between them.
    for(let lot=0;lot<3;lot++) {
      const along=10+lot*22+(rng()-.5)*2;
      const cell=mod(index+lot+(side<0?1:3),4);
      const office=index>1 && mod(index+side,5)===0 && lot!==1;
      const setback=(side===plazaSide(index)?33:23)+(office?3:0)+rng()*2;
      layout.place(()=>office?makeCityTower(rng,cell+4,lot===0):makeTenement(rng,cell,true),
        side*setback,along,facing(side),office?14:10.8);
    }
    for(const along of [17,52]) {
      const nearTower=mod(index+(side>0?1:0),3)===1;
      const cell=mod(index+side+(along>20?2:0),4);
      layout.place(()=>nearTower?makeCityTower(rng,4+cell,false):makeTenement(rng,cell,false),
        side*(55+rng()*8),along,facing(side),14.5);
    }
    for(const along of [13,50]) {
      const spire=mod(index+side+(along>20?2:0),5)===1;
      const cell=4+mod(index+(spire?0:1)+side+(along>20?2:0),4);
      layout.place(()=>makeCityTower(rng,cell,spire),side*(88+rng()*15),along,facing(side),15);
    }
    layout.place(()=>makeCityTower(rng,4+mod(index+side,4),mod(index+side,3)===0),
      side*(138+rng()*12),36,facing(side),16);
    for(const along of [12,59])layout.place(()=>makeLamp(side,rng),side*9,along,0,.6);
    layout.place(mod(index+side,3)!==0?makeTaxi:()=>makeCar(rng),side*13.5,side>0?26:16,side>0?0:Math.PI,2.5);
    layout.place(makeSignal,side*12.1,64,side>0?Math.PI:0,.8);
    layout.place(makeCityHydrant,side*12.1,7,0,.5);
    const vendor=mod(index+side,4)===1;
    layout.place(vendor?makeFoodCart:makeBench,side*14.3,44,facing(side),1.8);
    layout.place(layout.tree('broadleaf',.85),side*15.8,53,0,1.5);
  }
  yield* layout.build();
}


/** Manhattan-style ladder crosswalk laid directly over the existing road collider. */
export function* crosswalk(material:THREE.Material) {
  for(let x=-6.75;x<=6.75;x+=1.5) {
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(.68,.004,3.2,1,1,2),material);
    stripe.position.set(x,.507,-68);stripe.name='nyc-crosswalk';stripe.userData.collision=false;yield stripe;
  }
}
