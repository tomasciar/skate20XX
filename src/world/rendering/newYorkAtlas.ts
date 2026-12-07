import * as THREE from 'three';
import {seededRandom} from '../planning/generation.ts';
import {surface} from './appearance.ts';
import {shared} from '../props/parts.ts';
import {paintNewYorkFrontage} from './newYorkFrontages.ts';

const STORES = [
  ['CANAL RECORDS', '#a13e32', '#793e33'],
  ['MOTT ST. GROCERY', '#326451', '#bc8466'],
  ['LAFAYETTE BOOKS', '#294958', '#78544d'],
  ['ORCHARD DELI', '#b65e35', '#ceb291'],
] as const;
const TILE = 512;
const COLS = 4;

function paintTenement(g:CanvasRenderingContext2D, cell:number, rng:()=>number) {
  const [name,awning,brick]=STORES[cell]!;
  g.fillStyle=brick;g.fillRect(0,0,TILE,TILE);
  for(let row=0;row<42;row++)for(let col=-1;col<15;col++) {
    g.fillStyle=rng()<.55?'rgba(22,17,27,.16)':'rgba(254,210,158,.17)';
    g.fillRect(col*38+row%2*19,row*10,36,8.5);
  }
  for(let row=0;row<5;row++)for(let col=0;col<5;col++) {
    const x=23+col*96,y=21+row*77;
    g.fillStyle='#54463e';g.fillRect(x-4,y-3,67,61);
    g.fillStyle='#28343b';g.fillRect(x,y,59,54);
    g.fillStyle=rng()<.28?'#dfb876':'#748a90';g.fillRect(x+4,y+4,51,45);
    g.fillStyle=rng()<.5?'#bcb0a0':'#aba197';g.fillRect(x+4,y+4,51,4+rng()*20);
    g.fillStyle='#41484b';g.fillRect(x+28,y+2,3,50);g.fillRect(x+2,y+27,55,2);
    g.fillStyle='#c8b399';g.fillRect(x-7,y+54,72,5);
    if(rng()<.17){g.fillStyle='#abb3ad';g.fillRect(x+29,y+41,27,14);g.fillStyle='#566264';for(let i=0;i<4;i++)g.fillRect(x+32,y+43+i*2.5,19,1);}
  }
  g.fillStyle='#343a3a';g.fillRect(0,400,TILE,112);
  g.fillStyle=awning;g.fillRect(0,400,TILE,34);
  g.textAlign='center';g.textBaseline='middle';g.font='bold 24px sans-serif';g.fillStyle='#fff2d1';g.fillText(name,256,418);
  for(let bay=0;bay<5;bay++) {
    const x=8+bay*101;
    g.fillStyle='#b99f78';g.fillRect(x,441,91,64);g.fillStyle='#40515a';g.fillRect(x+3,444,85,58);
    g.fillStyle='#728686';g.fillRect(x+5,446,80,20);
    for(let i=0;i<5;i++){g.fillStyle=['#cf7662','#cbbd8a','#839c7c'][i%3]!;g.fillRect(x+7+i*15,482+rng()*7,10,11);}
    g.fillStyle='#263337';g.fillRect(x+41,441,4,65);
  }
  g.fillStyle='#504b49';g.fillRect(0,0,TILE,10);
}

// Skyline panes, shadowed mullions and lit offices read from the launch platform.
function paintTower(g:CanvasRenderingContext2D,cell:number,rng:()=>number) {
  const stone=cell===4 || cell===6;
  g.fillStyle=stone?(cell===4?'#b6a68d':'#928b87'):(cell===5?'#516b7b':'#405566');g.fillRect(0,0,TILE,TILE);
  const columns=stone?9:13,rows=stone?14:17,w=500/columns,h=510/rows;
  for(let iy=0;iy<rows;iy++)for(let ix=0;ix<columns;ix++) {
    const x=6+ix*w+(stone?5:2),y=3+iy*h,ww=w-(stone?11:4),hh=h-(stone?6:3);
    const warm=rng()<.17;
    g.fillStyle=warm?'#ddbd83':rng()<.5?'#5b7481':'#78929b';g.fillRect(x,y,ww,hh);
    g.fillStyle=warm?'#9f8668':'#405863';g.fillRect(x,y+hh*.68,ww,hh*.32);
    g.fillStyle='rgba(217,224,213,.22)';g.fillRect(x,y,ww,hh*.17);
    if(stone && ix%3===0){g.fillStyle='#d4c8b4';g.fillRect(x-5,y-3,2,h);}
  }
}

function makeAtlas() {
  const canvas=document.createElement('canvas');canvas.width=TILE*COLS;canvas.height=TILE*3;
  const g=canvas.getContext('2d')!;
  const geometry:THREE.BoxGeometry[]=[];
  for(let cell=0;cell<12;cell++) {
    const x=cell%COLS*TILE,y=Math.floor(cell/COLS)*TILE;
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,TILE,TILE);g.clip();
    const rng=seededRandom(6139+cell*367);
    if(cell<4)paintTenement(g,cell,rng);
    else if(cell<8)paintTower(g,cell,rng);
    else paintNewYorkFrontage(g,cell,rng);
    // A constant tar swatch supplies the roof and underside of this same solid box.
    if(cell!==11){g.fillStyle='#525251';g.fillRect(0,0,8,8);}
    g.restore();
    if(cell===11)continue;
    const shell=shared(new THREE.BoxGeometry()),uv=shell.getAttribute('uv');
    for(let i=0;i<uv.count;i++){
      const face=Math.floor(i/4),roof=face===2 || face===3;
      const u=roof?4:2+uv.getX(i)*(TILE-4);
      // Side and rear elevations have upper-floor windows down to street level.
      const bottom=cell<4 && face!==4?398:TILE-2;
      const v=roof?4:2+(1-uv.getY(i))*(bottom-2);
      uv.setXY(i,(x+u)/canvas.width,1-(y+v)/canvas.height);
    }
    geometry.push(shell);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const signs=new Map<StreetArt,THREE.PlaneGeometry>();
  for(const [key,box] of Object.entries(artRects)) {
    const [x,y,w,h]=box,plane=shared(new THREE.PlaneGeometry()),uv=plane.getAttribute('uv');
    for(let i=0;i<uv.count;i++) {
      const u=3*TILE+x+1+uv.getX(i)*(w-2),v=2*TILE+y+1+(1-uv.getY(i))*(h-2);
      uv.setXY(i,u/canvas.width,1-v/canvas.height);
    }
    signs.set(key as StreetArt,plane);
  }
  return {geometry,signs,material:surface(new THREE.MeshStandardMaterial({map,roughness:.87}),'scenery')};
}

let atlas:ReturnType<typeof makeAtlas>|undefined;
export function newYorkShell(cell:number,width:number,height:number,depth:number) {
  atlas??=makeAtlas();
  const mesh=new THREE.Mesh(atlas.geometry[cell]!,atlas.material);mesh.scale.set(width,height,depth);
  return mesh;
}

const artRects={
  blade:[0,0,100,314], mercer:[0,318,100,25], canal:[0,346,100,25], orchard:[0,374,100,25], marquee:[104,0,408,99], mural:[104,106,408,220],
  clock:[0,404,100,106], news:[104,334,408,178],
} as const;
type StreetArt=keyof typeof artRects;

export function newYorkArtwork(kind:StreetArt,width:number,height:number) {
  atlas??=makeAtlas();
  const mesh=new THREE.Mesh(atlas.signs.get(kind)!,atlas.material);
  mesh.scale.set(width,height,1);mesh.userData.collision=false;return mesh;
}
