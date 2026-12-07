import * as THREE from 'three';
import {
  FLATIRON_BAYS,flatironSwatchV,flatironV,makeFlatironMaterial,stoneSwatches,
} from '../rendering/flatironFacade.ts';
import {group,shared} from './parts.ts';

// Fifth Avenue is straight on the left. Broadway meets it at the narrow rounded prow (+Z).
type Point = [number,number];
const lot:Point[] = [
  [-8.2,-14.52],[-8.2,12.90],[-7.98,13.52],[-7.47,13.83],[-6.85,13.80],[-6.41,13.39],
  [8.06,-13.90],[8.18,-14.56],[7.94,-15.05],[7.43,-15.30],[-7.40,-15.30],[-7.95,-15.10],
];
const retailLot = lot.map(([x,z],i):Point => [x,z+(i>=1 && i<=5 ? 1.98 : 0)]);
const distance = (a:Point,b:Point) => Math.hypot(b[0]-a[0],b[1]-a[1]);
function outerNormal(a:Point,b:Point):Point {
  const length=distance(a,b);
  return [(a[1]-b[1])/length,(b[0]-a[0])/length];
}

// Offset along the bisectors so the courses retain their width around the rounded corners.
function offsetLot(points:Point[], amount:number):Point[] {
  return points.map((p,i) => {
    const previous = points[(i+points.length-1)%points.length]!, next = points[(i+1)%points.length]!;
    const [ax,az]=outerNormal(previous,p), [bx,bz]=outerNormal(p,next);
    const step=amount/(1+ax*bx+az*bz);
    return [p[0]+(ax+bx)*step,p[1]+(az+bz)*step];
  });
}

// Count complete bays separately on Fifth, Broadway, East 22nd, and each rounded return.
const bayRuns:Point[] = [];
for (const [start,end,bays] of [[0,1,18],[1,5,3],[5,6,18],[6,9,1],[9,10,8],[10,12,1]]) {
  let length=0;
  for (let i=start;i<end;i++) length+=distance(lot[i]!,lot[(i+1)%lot.length]!);
  let along=0;
  for (let i=start;i<end;i++) {
    const startBay=along*bays/length;
    along+=distance(lot[i]!,lot[(i+1)%lot.length]!);
    bayRuns.push([startBay,along*bays/length]);
  }
}

type Tone = number|'modillions';
type Vertex = [number,number,number,number,number];
const vertex = (p:Point,y:number,u:number,v:number):Vertex => [p[0],y,p[1],u,v];
const stoneVertex = (p:Point,y:number,tone:number) => vertex(p,y,stoneSwatches[tone]!,flatironSwatchV);

class Masonry {
  positions:number[]=[];
  uvs:number[]=[];
  indices:number[]=[];

  face(vertices:Vertex[]) {
    const first=this.positions.length/3;
    for (const [x,y,z,u,v] of vertices) {
      this.positions.push(x,y,z);
      this.uvs.push(u,v);
    }
    for (let i=1;i<vertices.length-1;i++) this.indices.push(first,first+i,first+i+1);
  }

  ring(lower:Point[],y0:number,upper:Point[],y1:number,tone?:Tone) {
    for (let i=0;i<lower.length;i++) {
      const j=(i+1)%lower.length;
      const [start,end]=bayRuns[i]!;
      const corners:[Point,number,number][] = [
        [lower[i]!,y0,start],[lower[j]!,y0,end],[upper[j]!,y1,end],[upper[i]!,y1,start],
      ];
      this.face(corners.map(([p,y,bay])=>{
        if (tone==='modillions') return vertex(p,y,bay/FLATIRON_BAYS,1-(y===y0?32:24)/1024);
        if (tone===undefined) return vertex(p,y,bay/FLATIRON_BAYS,flatironV(y));
        return stoneVertex(p,y,tone);
      }));
    }
  }

  geometry() {
    const geometry=new THREE.BufferGeometry();
    geometry.setIndex(this.indices);
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(this.uvs,2));
    geometry.computeVertexNormals();
    return shared(geometry);
  }
}

// Each avenue has three eight-story trapezoidal oriels, carried by corbelled aprons.
function oriels(trim:Masonry,side:number) {
  const a=lot[side]!, b=lot[side+1]!, [nx,nz]=outerNormal(a,b);
  function onWall(bay:number,depth:number):Point {
    const t=bay/FLATIRON_BAYS;
    return [a[0]+(b[0]-a[0])*t+nx*depth,a[1]+(b[1]-a[1])*t+nz*depth];
  }
  const low=13.86, high=30.02;
  for (const center of [3,9,15]) {
    const stations = [-1.20,-.76,.76,1.20];
    const bayFace = stations.map((s,i)=>onWall(center+s,i===0 || i===3 ? .008 : .46));
    const apron = stations.map(s=>onWall(center+s*.89,.008));
    for (let i=0;i<3;i++) {
      const u0=(center-1.5+i)/FLATIRON_BAYS, u1=u0+1/FLATIRON_BAYS;
      trim.face([
        stoneVertex(apron[i]!,low-.5,2),stoneVertex(apron[i+1]!,low-.5,2),
        stoneVertex(bayFace[i+1]!,low,1),stoneVertex(bayFace[i]!,low,1),
      ]);
      trim.face([
        vertex(bayFace[i]!,low,u0,flatironV(low)),vertex(bayFace[i+1]!,low,u1,flatironV(low)),
        vertex(bayFace[i+1]!,high,u1,flatironV(high)),vertex(bayFace[i]!,high,u0,flatironV(high)),
      ]);
      trim.face([
        stoneVertex(bayFace[i]!,high,0),stoneVertex(bayFace[i+1]!,high,0),
        stoneVertex(apron[i+1]!,high+.17,0),stoneVertex(apron[i]!,high+.17,0),
      ]);
    }
  }
}

function buildFlatiron() {
  const shell=new Masonry(), trim=new Masonry();
  const attic=offsetLot(lot,-.63);

  // The glass-fronted ground-floor extension projects beyond the tower toward 23rd Street.
  shell.ring(retailLot,0,retailLot,3.60);
  shell.ring(retailLot,3.60,lot,3.78,1);
  shell.ring(lot,3.78,lot,42.24);
  shell.ring(lot,42.24,attic,42.88,1);
  shell.ring(attic,42.88,attic,45);
  shell.face(attic.map(p=>stoneVertex(p,45,4)));
  shell.face(retailLot.slice().reverse().map(p=>stoneVertex(p,0,2)));

  function course(points:Point[],base:number,profile:readonly [number,number,Tone][]) {
    let previous=points, y=base;
    for (const [dy,width,tone] of profile) {
      const next=offsetLot(points,width);
      trim.ring(previous,y,next,base+dy,tone);
      previous=next; y=base+dy;
    }
  }
  course(retailLot,3.41,[[.08,.15,2],[.19,.15,0],[.25,0,1]]);
  course(lot,7.70,[[.08,.28,2],[.22,.28,0],[.30,0,1]]);
  course(lot,29.98,[[.05,.14,2],[.16,.14,0],[.19,0,1]]);
  course(lot,33.95,[[.08,.24,2],[.23,.24,0],[.28,0,1]]);
  course(lot,42.11,[[.16,.26,2],[.41,.36,'modillions'],[.54,.67,2],[.70,.67,0],[.78,-.64,1]]);
  course(attic,44.79,[[.08,.13,1],[.18,.13,0],[.21,0,1]]);
  oriels(trim,0);
  oriels(trim,5);
  // A tight wedge curb leaves the open side of Broadway's diagonal available for the plaza.
  const curb=offsetLot(retailLot,.23), foundation=new Masonry();
  foundation.ring(curb,-.5,curb,.5,1);
  foundation.face(curb.map(p=>stoneVertex(p,.5,1)));
  foundation.face(curb.slice().reverse().map(p=>stoneVertex(p,-.5,1)));
  return {shell:shell.geometry(),trim:trim.geometry(),pad:foundation.geometry(),material:makeFlatironMaterial()};
}

let asset:ReturnType<typeof buildFlatiron>|undefined;

/** Burnham's 175 Fifth Avenue, with its limestone base, oriels and projecting terra-cotta cornice. */
export function makeFlatironBuilding() {
  asset ??= buildFlatiron();
  const root=group('pad');
  root.name='nyc-flatiron-building';
  root.userData.padGeometry=asset.pad;
  const shell=new THREE.Mesh(asset.shell,asset.material), trim=new THREE.Mesh(asset.trim,asset.material);
  shell.name='flatiron-wedge';
  trim.name='flatiron-courses-and-oriels';
  trim.userData.collision=false;
  root.add(shell,trim);
  return root;
}
