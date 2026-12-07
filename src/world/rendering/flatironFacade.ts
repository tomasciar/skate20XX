import * as THREE from 'three';
import {surface} from './appearance.ts';

const WIDTH = 768;
const HEIGHT = 1024;
export const FLATIRON_BAYS = 18;
const BAY = WIDTH / FLATIRON_BAYS;

// The facade has a continuous vertical scale so the projecting oriels pick up the same story lines.
const pixelY = (height:number) => HEIGHT - height * 22;
export const flatironV = (height:number) => 1 - pixelY(height) / HEIGHT;
export const flatironSwatchV = 1 - 10 / HEIGHT;
export const stoneSwatches = [0.1,0.3,0.5,0.7,0.9] as const;
const BASALT = '#333d3b', BRONZE = '#796848', STONE = '#d7bc96';
const INCISED = '#a48a6a', RELIEF = '#efe1c1';
type Brush = CanvasRenderingContext2D;

function rect(g:Brush, color:string, x:number, y:number, w:number, h:number) {
  g.fillStyle = color;
  g.fillRect(x,y,w,h);
}

function polygon(g:Brush, color:string, points:number[][]) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(points[0]![0]!,points[0]![1]!);
  for (const [x,y] of points.slice(1)) g.lineTo(x!,y!);
  g.fill();
}

// Round-headed arches, also used for the voussoirs above the upper-story windows.
function arch(g:Brush, color:string, x:number, top:number, w:number, h:number, rise:number) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x,top+h);
  for (let i=0;i<=12;i++) {
    const angle = Math.PI*i/12;
    g.lineTo(x+w*(1-Math.cos(angle))/2,top+rise*(1-Math.sin(angle)));
  }
  g.lineTo(x+w,top+h);
  g.fill();
}

function sash(g:Brush, x:number, y:number, w:number, h:number, seed:number) {
  const glass = ['#69858b','#839695','#697e83','#84999c','#757b76'][seed%5]!;
  rect(g,'#89765e',x-1.8,y-1.5,w+3.6,h+3);
  rect(g,'#424c4b',x,y,w,h);
  rect(g,glass,x+1.6,y+2,w-3.2,h-4);
  rect(g,'#9eaeaa',x+2,y+2.5,w-4,2);
  if (seed%7<2) rect(g,'#c2b59e',x+2,y+2,w-4,3+seed%9);
  rect(g,'#556262',x+1,y+h*.48,w-2,1.65);
  rect(g,'#81918a',x+1,y+h*.48+1.6,w-2,.8);
  rect(g,RELIEF,x-2.5,y+h,w+5,1.8);
}

function rosette(g:Brush, x:number, y:number, r:number) {
  // Four carved petals around a central boss, with a light-catching lip on the left.
  polygon(g,INCISED,[[x,y-r],[x+r*.42,y-r*.4],[x+r,y],[x+r*.4,y+r*.4],[x,y+r],[x-r*.4,y+r*.4],[x-r,y],[x-r*.4,y-r*.4]]);
  polygon(g,RELIEF,[[x-r*.72,y],[x,y-r*.85],[x-.08*r,y-.18*r],[x+r*.69,y],[x+.12*r,y+.16*r],[x,y+r*.70],[x-.14*r,y+.08*r]]);
}

function paintShaft(g:Brush) {
  for (let floor=0;floor<13;floor++) {
    const top = pixelY(7.8+(floor+1)*2.02), h=2.02*22;
    rect(g,floor%3===2?'#d8bf9e':'#dbc4a5',0,top,WIDTH,h);
    for (let bay=0;bay<FLATIRON_BAYS;bay++) {
      const x=bay*BAY, y=top+4;
      const paired=bay%2===0;
      rect(g,paired?'#bca687':'#cdb697',x,top,paired?2.7:1,h);
      rect(g,'#e6d3b6',x+2.7,top,1.6,h);
      for (let joint=1;joint<=3;joint++) rect(g,'#c1ab8e',x+.5,top+h*joint/4,BAY-1,.8);
      sash(g,x+7.1,y,BAY-13.7,h-14.1,floor*17+bay*7+Math.floor(bay/2));
      rect(g,INCISED,x+5.5,y+h-10.9,BAY-10.8,1.6);
      rect(g,RELIEF,x+7,y+h-9.3,BAY-14,1);
      if (floor<3 || floor>10) {
        // Carved spandrel panels frame each bay above the base and under the order of arches.
        rect(g,'#bba17f',x+8.7,y+h-7.6,BAY-17.4,5);
        rect(g,'#d7bd95',x+9.7,y+h-6.4,BAY-19.4,3.3);
        rosette(g,x+BAY/2,y+h-5.3,2.4);
        rect(g,RELIEF,x+7,y-1,2,3.5);
        rect(g,RELIEF,x+BAY-9,y-1,2,3.5);
      }
    }
  }
}

function paintBase(g:Brush) {
  const top=pixelY(7.8), street=pixelY(3.85);
  rect(g,'#cec0a7',0,top,WIDTH,HEIGHT-top);
  for (let row=0;row<12;row++) {
    const y=top+row*14;
    rect(g,'#a99a81',0,y,WIDTH,1.65);
    rect(g,'#e6d9c1',0,y+1.7,WIDTH,1.35);
    for (let col=-1;col<FLATIRON_BAYS;col++) {
      rect(g,'#b0a087',(col+(row%2)*.48)*BAY,y+2,1,12);
    }
  }
  for (let i=0;i<FLATIRON_BAYS;i++) {
    const x=i*BAY;
    sash(g,x+7,top+5,BAY-14,27,3+i);
    sash(g,x+5.3,top+44,BAY-10.6,32,7+i*3);
    rect(g,'#b9a388',x+3.3,top+78,BAY-6.6,2.1);
    const center=x+BAY/2;
    polygon(g,INCISED,[[x+3,top+43],[center,top+33],[x+BAY-3,top+43],[x+BAY-3,top+45],[x+3,top+45]]);
    polygon(g,RELIEF,[[x+2,top+42.2],[center,top+32],[x+BAY-2,top+42.2],[center,top+35.1]]);
    rosette(g,center,top+38.7,2.9);
  }
  for (let i=0;i<FLATIRON_BAYS/2;i++) {
    const x=2*i*BAY+6, w=BAY*2-12, y=street+4, h=HEIGHT-y-3;
    if (i===4) {
      arch(g,INCISED,x-3,y-3,w+6,h+3,22);
      arch(g,RELIEF,x-1.5,y-2.6,w+3,h+2.6,21);
      arch(g,BASALT,x+1,y,w-2,h,20);
      arch(g,'#7f9394',x+4,y+3,w-8,22,16);
      rect(g,BRONZE,x+3,y+24,w-6,7);
      g.fillStyle='#f7e6bf'; g.font='bold 6px serif'; g.textAlign='center'; g.fillText('175',x+w/2,y+29.5);
      rect(g,'#6f8584',x+6,y+34,w-12,h-37);
      rect(g,BRONZE,x+w/2-1.3,y+33,2.6,h-35);
      rect(g,'#d2b37f',x+w/2-5,y+53,1.7,11);
      rect(g,'#d2b37f',x+w/2+3.3,y+53,1.7,11);
    } else {
      rect(g,BASALT,x,y,w,h);
      rect(g,'#475955',x+3,y+2,w-6,14);
      rect(g,'#849692',x+4,y+3,w-8,10);
      rect(g,BRONZE,x+1,y+16,w-2,2.5);
      rect(g,i%3===0?'#7b8881':'#6c8081',x+3,y+20,w-6,h-29);
      // Narrow shop windows contain book displays, prints or a pair of shaded lamps.
      if (i%3===0) {
        rect(g,'#b5aa91',x+13,y+38,17,28);
        rect(g,'#ddd0b2',x+15,y+40,13,23);
        polygon(g,'#62736e',[[x+17,y+58],[x+22,y+45],[x+26,y+58]]);
        rect(g,'#b5aa91',x+39,y+46,18,19);
        rect(g,'#889b91',x+41,y+48,14,15);
      } else if (i%3===1) {
        rect(g,'#555c52',x+7,y+56,w-14,2.6);
        for (let j=0;j<6;j++) {
          const book=x+9+j*5.1;
          rect(g,['#ab9476','#6a7569','#b39f8a'][j%3]!,book,y+45-j%3*1.6,3.8,11+j%3*1.6);
        }
        rect(g,'#c2ad89',x+w-25,y+46,10,10);
      } else {
        for (const offset of [.26,.74]) {
          const cx=x+w*offset;
          rect(g,'#746747',cx-1.1,y+43,2.2,16);
          polygon(g,'#cbb99a',[[cx-4,y+37],[cx+4,y+37],[cx+7,y+46],[cx-7,y+46]]);
          rect(g,'#8e8069',cx-11,y+59,22,9);
        }
      }
      polygon(g,'rgba(192,211,208,.27)',[[x+3,y+20],[x+w*(.49+i%3*.1),y+20],[x+w*.23,y+44],[x+3,y+49]]);
      rect(g,'#4a5552',x+w*.49,y+2,2.5,h-10);
      rect(g,'#a38962',x+2,y+h-9,w-4,1.5);
    }
  }
  rect(g,'#887a67',0,street-1,WIDTH,3);
  rect(g,'#e3d3b6',0,street-4,WIDTH,2.8);
}

function paintCrown(g:Brush) {
  const top=pixelY(40.12), foot=pixelY(34.06), height=foot-top;
  rect(g,STONE,0,top,WIDTH,height);
  for (let bay=0;bay<FLATIRON_BAYS;bay++) {
    const x=bay*BAY;
    // An arcade over three stories reads as one capital from the far end of the avenue.
    arch(g,INCISED,x+2,top+3,BAY-4,height-4,16);
    arch(g,RELIEF,x+3.5,top+4.5,BAY-7,height-6,15.5);
    arch(g,'#665e51',x+6,top+8,BAY-12,height-12,13.5);
    arch(g,'#899c9d',x+8,top+11,BAY-16,height-17,11.5);
    rect(g,'#6c7774',x+BAY/2-1,top+10,2,height-18);
    for (let row=1;row<3;row++) {
      const y=top+height*row/3;
      rect(g,'#756954',x+5.8,y-3,BAY-11.6,6.6);
      rect(g,RELIEF,x+5,y-3.2,BAY-10,1.4);
      rect(g,'#bba381',x+6,y-1.5,BAY-12,3);
      rect(g,'#545f5f',x+7,y+height/6,BAY-14,1.7);
    }
    rect(g,RELIEF,x+.8,top+21,2,height-25);
    rect(g,'#8b795e',x+3.4,top+19,1.1,height-22);
    rect(g,RELIEF,x,top+17,5.7,2);
    // Springing blocks and radial stone joints give the arcade its terra-cotta relief.
    for (const side of [-1,1]) {
      const cx=x+BAY/2+side*(BAY/2-6.2);
      polygon(g,INCISED,[[cx,top+7],[cx+side*2.9,top+6.5],[cx-side*1.2,top+12.8]]);
      rosette(g,x+BAY/2+side*(BAY/2-4.2),top+5.4,2.8);
    }
    polygon(g,RELIEF,[[x+BAY*.43,top+1],[x+BAY*.57,top+1],[x+BAY*.54,top+10],[x+BAY*.47,top+10]]);
  }
  for (const [base,upper,attic] of [[40.12,42.2,false],[42.2,45,true]] as const) {
    const y=pixelY(upper), h=pixelY(base)-y;
    rect(g,attic?'#bbab8f':'#d4b891',0,y,WIDTH,h);
    for (let i=0;i<FLATIRON_BAYS;i++) {
      const x=i*BAY;
      sash(g,x+9,y+h*.21,BAY-18,h*.52,8+i);
      if (!attic) {
        rect(g,INCISED,x+1,y+1,6,h*.36);
        rect(g,RELIEF,x+1,y+1,4,h*.31);
      }
    }
  }
}

export function makeFlatironMaterial() {
  const canvas=document.createElement('canvas');
  canvas.width=WIDTH; canvas.height=HEIGHT;
  const g=canvas.getContext('2d')!;
  paintShaft(g);
  paintBase(g);
  paintCrown(g);
  ['#ead7b4','#cdb491','#a79477','#827762','#737871'].forEach((color,i)=>{
    rect(g,color,WIDTH*i/5,0,WIDTH/5,23);
  });
  rect(g,'#86765d',0,23,WIDTH,10);
  for (let j=0;j<FLATIRON_BAYS*3;j++) {
    const x=j*BAY/3;
    rect(g,'#b49b76',x+1,23,8.2,8.9);
    rect(g,'#e8d4b0',x+1,23,6,6.4);
    rect(g,'#ccba95',x+1,29,6,2);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.name='flatiron-limestone-and-terra-cotta';
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  return surface(new THREE.MeshStandardMaterial({map,roughness:.93}),'scenery');
}
