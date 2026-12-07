import * as THREE from 'three';
import {seededRandom} from '../planning/generation.ts';
import {shared} from '../props/parts.ts';
import {facadeMaterial,surface} from './appearance.ts';

const size=512;
const cells={
  dial:[3,3,248,248],broadway:[261,5,246,52],fifth:[261,65,246,52],
  west23:[261,125,246,52],oneWay:[261,185,246,52],
  map:[4,264,176,242],panel:[188,264,102,166],gravel:[296,264,212,242],
} as const;
type Art=keyof typeof cells;
type Point=[number,number];
type Paint=CanvasRenderingContext2D;

function line(g:Paint,color:string,width:number,x:number,y:number,xx:number,yy:number) {
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
}

function polygon(g:Paint,color:string,points:Point[]) {
  g.fillStyle=color;g.beginPath();g.moveTo(...points[0]!);
  for(const point of points.slice(1))g.lineTo(...point);
  g.fill();
}

function disc(g:Paint,color:string,radius:number) {
  g.fillStyle=color;g.beginPath();g.arc(124,124,radius,0,Math.PI*2);g.fill();
}

// Work in the tangent/radial frame of the dial so the leaves, numerals and hands
// follow the bezel even after the small face has been downsampled by mipmapping.
function dialPoint(angle:number,x:number,y:number):Point {
  return [124+x*Math.cos(angle)+y*Math.sin(angle),124+x*Math.sin(angle)-y*Math.cos(angle)];
}

function clockFace(g:Paint) {
  g.fillStyle='#846039';g.fillRect(0,0,248,248);
  disc(g,'#a47c47',123);disc(g,'#e8c484',121);disc(g,'#aa8045',118);
  for(let i=0;i<40;i++) {
    const a=Math.PI*2*i/40;
    for(const side of [-1,1]) {
      polygon(g,'#815e34',[dialPoint(a,-8,113),dialPoint(a,-1,114+side*4),dialPoint(a,7,115)]);
      polygon(g,'#edce8d',[dialPoint(a,-7,113),dialPoint(a,0,115+side*4),dialPoint(a,6,115)]);
    }
  }
  disc(g,'#735638',109);disc(g,'#e7c785',107);disc(g,'#373630',104);disc(g,'#f4edda',102);
  for(let i=0;i<60;i++) {
    const a=i*Math.PI/30;
    line(g,'#302e29',i%5===0?2.4:1.15,...dialPoint(a,0,99),...dialPoint(a,0,i%5===0?91:95));
  }
  const numerals=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
  numerals.forEach((numeral,i)=>{
    const a=i*Math.PI/6;
    const span=[...numeral].reduce((total,c)=>total+(c==='I'?5.6:11),0);
    let x=-span/2;
    for(const letter of numeral) {
      const width=letter==='I'?5.6:11;
      const stroke=(x1:number,y1:number,x2:number,y2:number,thick:number)=>
        line(g,'#302e29',thick,...dialPoint(a,x+x1,y1),...dialPoint(a,x+x2,y2));
      if(letter==='I') {
        stroke(width/2,69,width/2,87,2.5);
        stroke(.4,69,width-.4,69,1.4);stroke(.4,87,width-.4,87,1.4);
      } else {
        stroke(1,87,letter==='V'?width/2:width-2,69,2.7);
        if(letter==='V')stroke(width/2,69,width-.5,87,1.45);
        else stroke(1,69,width-1,87,1.45);
      }
      x+=width;
    }
  });
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#38342d';g.font='bold 10px Georgia, serif';
  g.fillText('FIFTH AVENUE',124,101);g.fillText('BUILDING',124,147);
  for(const [angle,length] of [[-Math.PI/3,49],[Math.PI/3,77]]) {
    const hand:Point[]=[[-1.6,-13],[-2.1,12],[-4.3,length*.53],[-2.2,length*.64],[0,length],
      [2.2,length*.64],[4.3,length*.53],[2.1,12],[1.6,-13]];
    polygon(g,'#242826',hand.map(([x,y])=>dialPoint(angle,x,y)));
  }
  disc(g,'#584631',4.4);disc(g,'#c5a166',2.2);
}

// The recessed pedestal carries a raised garland, an oval patera and a fluted lower panel.
function pedestal(g:Paint) {
  g.fillStyle='#957746';g.fillRect(0,0,102,166);
  for(const [inset,color] of [[2,'#e2c184'],[4,'#9a7a4b'],[7,'#bd9c64']] as const) {
    g.fillStyle=color;g.fillRect(inset,inset,102-2*inset,166-2*inset);
  }
  for(const side of [-1,1])for(let i=0;i<6;i++) {
    const x=51+side*(33-i*5.1),y=24+Math.sin(i/6*Math.PI*.55)*23;
    polygon(g,'#987649',[[x,y-2],[x+side*1.6,y+8],[x-side*5,y+4],[x-side*5.6,y+1]]);
    polygon(g,'#dbb97a',[[x,y-2.7],[x+side,y+4.2],[x-side*5.8,y]]);
  }
  for(const [r,c] of [[16,'#947145'],[14,'#e0bf82'],[12,'#a47f4c'],[9,'#caa973']] as const) {
    g.fillStyle=c;g.beginPath();g.arc(51,61,r,0,Math.PI*2);g.fill();
  }
  for(let i=-3;i<=3;i++) {
    const x=51+i*8,y=90+Math.abs(i)*2.5;
    line(g,'#ac8c57',2.5,x,y,x,142);line(g,'#cfad74',1.3,x+2.4,y,x+2.4,142);
  }
}

function streetBlade(g:Paint,kind:'broadway'|'fifth'|'west23'|'oneWay') {
  g.fillStyle=kind==='oneWay'?'#192524':'#1c5647';g.fillRect(0,0,246,52);
  g.strokeStyle=kind==='oneWay'?'#f2eddb':'#c3d0b6';g.lineWidth=1.6;g.strokeRect(3,3,240,46);
  g.textAlign='center';g.textBaseline='middle';
  if(kind==='oneWay') {
    polygon(g,'#f1efe5',[[13,11],[194,11],[194,6],[233,26],[194,46],[194,41],[13,41]]);
    g.fillStyle='#202825';g.font='bold 27px Arial, sans-serif';g.fillText('ONE WAY',108,27);
  } else {
    g.font='bold 40px Arial, sans-serif';g.fillStyle='#f6f3e3';
    g.fillText({broadway:'Broadway',fifth:'5 Av',west23:'W 23 St'}[kind],123,27);
  }
}

function walkingMap(g:Paint) {
  g.fillStyle='#1e373c';g.fillRect(0,0,176,242);
  g.fillStyle='#e6c55d';g.fillRect(0,0,176,7);
  g.textAlign='left';g.textBaseline='middle';g.font='bold 28px Arial, sans-serif';g.fillStyle='#f9f2db';
  g.fillText('Flatiron',11,29);g.font='bold 11px Arial, sans-serif';g.fillText('BROADWAY  /  23 ST',12,52);
  g.fillStyle='#dcd9bd';g.fillRect(9,66,158,147);
  for(let x=11;x<163;x+=34)for(let y=69;y<208;y+=16) {
    g.fillStyle=(x+y)%3?'#c5b9a2':'#ccc5b1';g.fillRect(x,y,28,11);
  }
  g.fillStyle='#85a486';g.fillRect(79,86,62,55);
  line(g,'#f2ebd6',3,81,137,135,93);line(g,'#f2ebd6',3,95,88,135,133);
  line(g,'#f8f1dd',8,45,69,101,211);line(g,'#f7f0dc',5,76,67,76,212);
  line(g,'#f8f1df',7,9,145,166,145);
  g.fillStyle='#355a50';g.font='bold 8px Arial, sans-serif';g.textAlign='center';
  g.fillText('MADISON SQ',111,105);g.fillText('PARK',110,115);
  polygon(g,'#a14d39',[[72,150],[78,150],[75,158]]);
  g.fillStyle='#a3452e';g.beginPath();g.arc(75,145,4.6,0,Math.PI*2);g.fill();
  g.font='bold 9px Arial, sans-serif';g.fillStyle='#e7c66a';g.textAlign='left';g.fillText('YOU ARE HERE',11,229);
  polygon(g,'#f7efdd',[[150,233],[154,221],[158,233],[154,230]]);
}

function buildAtlas() {
  const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
  const g=canvas.getContext('2d')!;
  for(const key of Object.keys(cells) as Art[]) {
    const [x,y,w,h]=cells[key];
    g.save();g.translate(x,y);
    if(key==='dial')clockFace(g);
    else if(key==='map')walkingMap(g);
    else if(key==='panel')pedestal(g);
    else if(key==='gravel') {
      const rng=seededRandom(2123);
      g.fillStyle='#c8b291';g.fillRect(0,0,w,h);
      for(let i=0;i<1950;i++) {
        g.fillStyle=i%2?'#bba586':'#d4bfa2';g.fillRect(rng()*w,rng()*h,1+rng()*1.7,.6+rng()*1.1);
      }
    } else streetBlade(g,key);
    g.restore();
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return facadeMaterial(surface(new THREE.MeshStandardMaterial({map,roughness:.89}),'scenery'));
}

let atlas:THREE.MeshStandardMaterial|undefined;
const geometries=new Map<Art,THREE.BufferGeometry>();

export function flatironStreetArt(kind:Art) {
  let geometry=geometries.get(kind);
  if(!geometry) {
    geometry=kind==='dial'?new THREE.CircleGeometry(.5,32):new THREE.PlaneGeometry();
    if(kind==='gravel') {
      const pos=geometry.getAttribute('position');
      for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setX(i,pos.getX(i)*.64-.18);
    }
    const uv=geometry.getAttribute('uv'),[x,y,w,h]=cells[kind];
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+1+uv.getX(i)*(w-2))/size,1-(y+1+(1-uv.getY(i))*(h-2))/size);
    geometries.set(kind,shared(geometry));
  }
  const mesh=new THREE.Mesh(geometry,atlas??=buildAtlas());
  mesh.userData.collision=false;return mesh;
}
