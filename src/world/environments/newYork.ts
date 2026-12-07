import * as THREE from 'three';
import {createLayoutContext,facing} from './layout.ts';
import type {DistrictContext} from './layout.ts';
import {makeCityTower,makeTenement} from '../props/newYorkBlocks.ts';
import {makeCastIronLoft,makeCinema,makeClockTower,makeHandballCourt,makeNewsstand,makeProduceMarket} from '../props/newYorkLandmarks.ts';
import {makeFlatironBuilding} from '../props/flatironBuilding.ts';
import {makeFlatironNorthPlaza,makeFifthAvenueClock} from '../props/flatironStreet.ts';
import {makeMadisonSquarePark,makeSewardMonument} from '../props/madisonSquarePark.ts';
import {rooftopBillboard} from '../props/editionBillboard.ts';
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

/** Block-front buildings replace one another on the same reserved lots. */
function streetFront(index:number,side:number,lot:number,cell:number,rng:()=>number,office:boolean) {
  const block=mod(index,12), plaza=side===plazaSide(index);
  const signLot=index===0?1:0;
  if(index>=0 && index%5===0 && lot===signLot) {
    // The previous block's plaza opens a diagonal sightline past its street wall.
    const approachSide=index===0?1:plazaSide(index-1);
    const sign=side===approachSide?rooftopBillboard(index/5):undefined;
    if(sign)sign.rotation.y=-facing(side)-side*.32;
    // Keep the alternating tenement frontages in both editions.
    if(sign || side===(index%10===0?1:-1))return makeTenement(rng,cell,true,sign);
  }
  if(lot===1) {
    if(block===0 && plaza)return makeCinema();
    if((block===1 || block===6) && !plaza)return makeProduceMarket();
    if((block===2 || block===9) && plaza)return makeHandballCourt();
  }
  if(office)return makeCityTower(rng,cell+4,lot===0);
  // Iron-fronted warehouses cluster for two blocks; scattered corner lofts ease the transition.
  const loftBlocks=block%6===3 || block%6===4;
  if(loftBlocks && cell!==2 || !loftBlocks && cell===1)return makeCastIronLoft(rng);
  return makeTenement(rng,cell,true);
}

export function* populateNewYork(context:DistrictContext) {
  const {index,rng}=context;
  const layout=createLayoutContext(context);
  // The elevated crossing opens onto 23rd Street. Leave the two consecutive
  // west-side frontages together so the building can face uphill along Broadway.
  if(index===0) {
    layout.place(makeMadisonSquarePark,27.4,62.2,-1.88,10);
    layout.place(makeSewardMonument,27.1,62.3,-1.88,1.5);
  }
  if(index===1) {
    layout.place(makeFlatironBuilding,-33.8,24,1.14,18);
    layout.place(makeFlatironNorthPlaza,-23.6,4.5,.34,6.5);
    layout.place(makeFifthAvenueClock,-14.55,8.4,.24,1);
  }
  for(const side of [-1,1]) {
    // Alternating streetwall, mid-block lofts, and a staggered skyline frame the downhill view.
    // Each row has its own setback so reserved skate lines can pass between them.
    for(let lot=0;lot<3;lot++) {
      const along=index===1 && side>0 && lot===0 ? 12.5 : 10+lot*22+(rng()-.5)*2;
      const cell=mod(index+lot+(side<0?1:3),4);
      const office=index>1 && mod(index+side,5)===0 && lot!==1;
      const setback=(side===plazaSide(index)?33:23)+(office?3:0)+rng()*2;
      if(index===1 && side<0 && lot<2)continue;
      layout.place(()=>streetFront(index,side,lot,cell,rng,office),
        side*setback,along,facing(side),office?14:10.8);
    }
    for(const along of [17,52]) {
      const nearTower=mod(index+(side>0?1:0),3)===1;
      const cell=mod(index+side+(along>20?2:0),4);
      const clock=mod(index,12)===1 && side===plazaSide(index) && along===17;
      const middleRow=()=>nearTower?makeCityTower(rng,4+cell,false):makeTenement(rng,cell,false);
      layout.place(clock?makeClockTower:middleRow,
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
    layout.place(()=>{
      const car=mod(index+side,3)!==0?makeTaxi():makeCar(rng);
      car.userData.placement='slope';return car;
    },side*13.5,side>0?26:16,side>0?0:Math.PI,2.5);
    layout.place(()=>makeSignal(mod(index,3),index===0?(side<0?'fifth':'broadway'):undefined),side*12.1,64,side>0?Math.PI:0,.95);
    layout.place(makeCityHydrant,side*12.1,7,0,.5);
    const streetFurniture=[makeBench,makeFoodCart,makeNewsstand,makeBench] as const;
    layout.place(streetFurniture[mod(index+side,4)]!,side*14.3,44,facing(side),2.35);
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
