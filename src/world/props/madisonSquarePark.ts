import * as THREE from 'three';
import {cityPart} from './newYorkBlocks.ts';
import {group,shared} from './parts.ts';

const stone=0x977f77, granite=0xb09b8e, bronze=0x536457, recess=0x34483e, iron=0x394d42;
const oval=shared(new THREE.IcosahedronGeometry(.5,0));
const limb=shared(new THREE.CylinderGeometry(.38,.5,1,6,1,true));
type Point=[number,number,number];

function segment(root:THREE.Group,from:Point,to:Point,width:number,color:number,depth=width) {
  const start=new THREE.Vector3(...from),end=new THREE.Vector3(...to);
  const direction=end.clone().sub(start);
  const center=start.lerp(end,.5).toArray() as Point;
  cityPart(root,[width,direction.length(),depth],center,color,false,limb)
    .quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
}

// Rogers's seated Seward looks across the intersection from the Broadway park entrance.
export function makeSewardMonument() {
  const root=group('pad');root.name='seward-monument';
  const course=(width:number,height:number,depth:number,y:number,color:number)=>
    cityPart(root,[width,height,depth],[0,y,0],color);
  course(2.12,.16,2.04,.08,granite);
  course(1.86,.26,1.8,.29,stone);
  course(1.54,1.38,1.48,1.11,stone);
  course(1.78,.18,1.68,1.89,granite);
  course(1.4,.11,1.38,2.03,recess);
  // Deep armchair, books under the seat and the parchment across his knee.
  cityPart(root,[.87,.94,.14],[0,2.94,-.28],recess,false).rotation.x=-.10;
  cityPart(root,[.96,.16,.65],[0,2.54,.03],recess,false);
  for(const side of [-1,1]) {
    cityPart(root,[.13,.52,.14],[side*.38,2.29,-.19],recess,false);
    cityPart(root,[.12,.38,.12],[side*.42,2.74,.18],recess,false);
    cityPart(root,[.16,.1,.65],[side*.43,2.94,.02],bronze,false);
  }
  for(let i=0;i<3;i++)
    cityPart(root,[.43,.095,.36],[-.33,2.13+.10*i,.17],i===1?bronze:recess,false).rotation.y=.12-i*.11;
  cityPart(root,[.86,.91,.60],[-.01,2.96,.03],bronze,false,oval);
  cityPart(root,[.24,.19,.22],[0,3.42,.05],recess,false,limb);
  cityPart(root,[.39,.48,.37],[.015,3.67,.055],bronze,false,oval);
  cityPart(root,[.40,.23,.38],[.005,3.8,.024],recess,false,oval);
  cityPart(root,[.12,.15,.17],[.02,3.68,.216],bronze,false,oval);
  segment(root,[-.32,3.19,-.01],[-.43,2.98,.20],.24,bronze);
  segment(root,[-.43,2.98,.20],[-.33,2.96,.42],.16,bronze);
  segment(root,[.31,3.18,-.01],[.44,2.98,.12],.24,bronze);
  segment(root,[.44,2.98,.12],[.16,2.84,.46],.16,bronze);
  segment(root,[.20,2.64,.12],[.21,2.63,.50],.37,recess);
  segment(root,[.21,2.63,.50],[.20,2.18,.51],.23,recess);
  segment(root,[-.21,2.66,.09],[.20,2.75,.46],.36,bronze);
  segment(root,[.20,2.75,.46],[-.21,2.36,.62],.23,bronze);
  cityPart(root,[.23,.16,.36],[.20,2.15,.60],recess,false,oval);
  cityPart(root,[.22,.18,.39],[-.22,2.35,.70],recess,false,oval).rotation.z=-.2;
  cityPart(root,[.36,.045,.28],[.04,2.86,.43],0x748372,false).rotation.z=-.12;
  return root;
}

export function makeMadisonSquarePark() {
  const park=group('slope');park.name='madison-square-park';park.userData.shadow='none';
  cityPart(park,[18,.12,11],[0,.06,0],0xc4b4a0);
  // The open gravel walk between the lawn panels leads directly to the monument.
  for(const side of [-1,1]) {
    const x=side*5.95;
    cityPart(park,[5.9,.15,10.6],[x,.16,0],0x799160);
    for(const z of [-4.35,-1.45,1.45,4.35])
      cityPart(park,[3.8,.70,2.6],[side*7.12,.38,z],z<0?0x506c52:0x607b52,false,oval);
    cityPart(park,[5.95,.19,.28],[x,.22,5.23],granite);
    for(const y of [.49,.98])
      cityPart(park,[5.93,.085,.085],[x,y,5.25],iron,false);
    for(let i=0;i<=10;i++) {
      const post=side*(3+i*.59),end=i===0||i===10;
      const h=end?1.14:.88;
      cityPart(park,[end ? .15 : .065,h,end ? .15 : .065],[post,.3+h/2,5.25],iron,end);
    }
  }
  // A forked canopy frames the statue without obscuring the view from the street.
  for(const [x,z,h] of [[-6.6,-2.9,4.7],[6.2,-2.6,5.6]] as const) {
    cityPart(park,[.49,h,.50],[x,.20+h/2,z],0x685d4b,true,limb);
    for(const side of [-1,1]){
      segment(park,[x,h*.60,z],[x+side*1.37,h+.30,z+.38*side],.30,0x685d4b);
      cityPart(park,[4.9,3.7,4.35],[x+side*1.14,h+.53,z+.46*side],side<0?0x668258:0x80945d,true,oval);
    }
  }
  return park;
}
