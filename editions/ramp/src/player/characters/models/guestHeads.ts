import * as THREE from 'three';
import {headContour, headSurface, sweptLockGeometry} from '../geometry.ts';
import {editionPalettes} from '../edition.ts';
import type {GuestId} from '../edition.ts';
import {blend, box, cord, oval, part, patcher} from './guestGeometry.ts';
import type {Point} from './guestGeometry.ts';

const faces = {
  'tony-stock': {scale: [.94, 1.105, 1.06], eye: 0x5f8894, eyesY: .010, spacing: .0325, brow: .0048, nose: .033, smile: .038},
  'bam-margera': {scale: [1.09, 1.025, 1.06], eye: 0x62889a, eyesY: .004, spacing: .032, brow: .008, nose: .018, smile: .024},
  'eric-glyman': {scale: [1.035, 1.065, 1.03], eye: 0x554334, eyesY: .009, spacing: .034, brow: .0065, nose: .022, smile: .034},
  'veeral-patel': {scale: [1.01, 1.055, 1], eye: 0x45382d, eyesY: .006, spacing: .032, brow: .007, nose: .019, smile: .028},
} as const;
const surface = (x: number, y: number) => headSurface(x, y, 'boy');
// Shape the base skin and every attached feature in the same head space. This
// keeps the eye rims and facial hair seated on the cheeks in profile as well.
const sculpt = {
  'tony-stock': {jaw:.074, chin:.016, cheek:.009, brow:.006, socket:.0048},
  'bam-margera': {jaw:.20, chin:.011, cheek:.008, brow:.008, socket:.005},
  'eric-glyman': {jaw:.084, chin:.008, cheek:.011, brow:.006, socket:.004},
  'veeral-patel': {jaw:-.04, chin:.009, cheek:.009, brow:.008, socket:.004},
} as const;
const bell = (x:number) => Math.exp(-x*x);

// Width and relief from the columella up to the root of the nose. The bridge,
// wings and tip are part of the face, so grazing light reads as one continuous form.
const noseProfile = [
  [-.043,.011,0],[-.039,.016,.16],[-.035,.021,.53],[-.030,.020,.96],[-.025,.017,1],
  [-.010,.014,.64],[.004,.012,.35],[.019,.013,.19],[.031,.016,0],
] as const;
function nasalRelief(x:number,y:number,id:GuestId) {
  const tony=id==='tony-stock', level=y+(tony?.006:0);
  if(level<=noseProfile[0][0] || level>=noseProfile[noseProfile.length-1][0])return 0;
  let i=1;while(noseProfile[i][0]<level)i++;
  const [y0,w0,d0]=noseProfile[i-1], [y1,w1,d1]=noseProfile[i];
  const t=(level-y0)/(y1-y0);
  const width=THREE.MathUtils.lerp(w0,w1,t)*(tony?.98:id==='bam-margera'?1.12:1);
  const depth=THREE.MathUtils.lerp(d0,d1,t)*faces[id].nose;
  const bridge=depth*bell(x/width*1.4);
  const wings=.0063*bell((Math.abs(x)-width*.72)/.0044)*bell((level+.0345)/.0042);
  return bridge+wings;
}
function shape(geometry: THREE.BufferGeometry, id: GuestId) {
  const p = geometry.getAttribute('position'), f = sculpt[id], [sx,sy,sz] = faces[id].scale;
  const tony=id==='tony-stock', smiling = tony || id === 'eric-glyman';
  for (let i=0; i<p.count; i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), side=Math.abs(x);
    const facing=THREE.MathUtils.smoothstep(-z,.004,.049);
    const mouthCorner = side - faces[id].smile;
    const lipY = -.063 + .007 * Math.min(1,(x/faces[id].smile)**2);
    const depth = f.chin*bell((y+.084)/.018)*bell(x/.036)
      + f.cheek*bell((y+.016)/.020)*bell((side-.048)/.025)
      + f.brow*bell((y-.026)/.014)*bell((side-.031)/.027)
      - f.socket*bell((y-faces[id].eyesY)/.012)*bell((side-.033)/.019)
      + (tony?.010:.007)*bell((y+.056)/.018)*bell(x/.031)
      - (tony?.0033:.0018)*bell((side-(.021-.44*(y+.037)))/.0045)*bell((y+.048)/.013)
      + (smiling?.0045:.002)*bell((y+.038)/.014)*bell((mouthCorner-.009)/.010)
      - (smiling?.0033:.0015)*bell((y+.052)/.008)*bell(mouthCorner/.006)
      + .0028*bell((y-lipY)/.004)*bell(x/.024)
      + nasalRelief(x,y,id);
    const jaw=1+f.jaw*bell((y+.073)/.025);
    const cheek=tony ? 1+.025*bell((y+.007)/.025)-.020*bell((y+.040)/.021) : 1;
    p.setXYZ(i,sx*x*jaw*cheek,sy*y,sz*(z-depth*facing));
  }
  geometry.computeVertexNormals();
  return geometry;
}
// Feather the beard into the skin's vertex colours, including under the chin.
function beardCoverage(id: GuestId, angle: number, x: number, y: number) {
  if (id === 'tony-stock' || y > .004) return 0;
  const bam = id === 'bam-margera', eric = id === 'eric-glyman';
  const side = Math.abs(x), turn = Math.abs(angle);
  const fade = THREE.MathUtils.smoothstep;
  const cheekLine = (eric ? -.070 : -.079) + .069 * Math.min(1,turn/1.45)**1.5;
  const jaw = (1-fade(y-cheekLine,-.010,.006)) * (1-fade(turn,1.55,2.04));
  const grain = .96 + .04 * Math.sin(79*angle + 1800*y)*Math.cos(49*angle-1100*y);
  const whiskerY = -.049 - .006*(side/.031)**2;
  const whisker = (1-fade(Math.abs(y-whiskerY),.0018,.005)) * fade(side,0,.006) * (1-fade(side,.026,.034));
  const chinWidth = .010 + .012*bell((y+.086)/.010);
  const chin = (1-fade(side,chinWidth-.004,chinWidth+.004)) * fade(y,-.098,-.091) * (1-fade(y,-.083,-.075));
  const soulPatch = (1-fade(side,.004,.009)) * fade(y,-.080,-.077) * (1-fade(y,-.072,-.067));
  const connector = (1-fade(Math.abs(side-.026 + .53*Math.max(0,-y-.066)),.002,.006))
    * fade(y,-.088,-.081) * (1-fade(y,-.064,-.055));
  const front = 1-fade(turn,.65,1.12);
  const detail = bam ? Math.max(.90*whisker,.965*chin,.89*soulPatch,.775*connector)
    : Math.max(whisker*(eric?.65:.40),chin*(eric?.44:.24),soulPatch*(eric?.32:.24));
  return grain * Math.max(jaw*(bam?.39:eric?.54:.22),detail*front);
}
export function guestHeadGeometry(id: GuestId) {
  // Concentrate the detail on the face; the back of the skull is covered by hair.
  const rings=56, sides=78, vertices:number[]=[],indices:number[]=[],colors:number[]=[];
  const skin = new THREE.Color(editionPalettes[id].skin), hair = new THREE.Color(editionPalettes[id].hair);
  const hairTint = new THREE.Color(hair.r/skin.r,hair.g/skin.g,hair.b/skin.b);
  const color = new THREE.Color();
  for(let row=0;row<=rings;row++) {
    const y=THREE.MathUtils.lerp(-.103,.116,row/rings);
    for(let col=0;col<=sides;col++) {
      const t=(col/sides*2-1)*Math.PI, angle=t-.45*Math.sin(t);
      const point=headContour(angle,y,'boy');
      vertices.push(point.x,point.y,point.z);
      const side=Math.abs(point.x),front=Math.max(0,Math.cos(angle));
      const flush=front*(.10*bell((y+.022)/.019)*bell((side-.050)/.019)
        + .10*bell((y+.034)/.008)*bell(point.x/.018));
      const noseY=id==='tony-stock'?-.043:-.037;
      const shadow=front*(.13*bell((y-faces[id].eyesY-.006)/.013)*bell((side-.034)/.022)
        + .070*bell((y+.040)/.023)*bell((side-.059)/.013)
        + .17*bell((y-noseY)/.0055)*bell(point.x/.016)
        + .11*bell((y-noseY-.004)/.006)*bell((side-.014)/.0045)
        + .055*bell((y+.066)/.005)*bell(point.x/.025));
      color.setRGB(1-shadow,1-shadow-flush*.72,1-shadow-flush)
        .lerp(hairTint,beardCoverage(id,angle,point.x,y));
      colors.push(color.r,color.g,color.b);
      if(row<rings && col<sides) {
        const a=row*(sides+1)+col,b=a+sides+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  return shape(geometry,id);
}

function tonyHair(parent:THREE.Group) {
  // Close at the nape and at the temples. Broken locks sweep forward from the
  // crown and kick up off the forehead; the part sits above his left eyebrow.
  const base=editionPalettes['tony-stock'].hair, sun=0xbf9a71;
  const rootTone=new THREE.Color(base), sunTone=new THREE.Color(sun), color=new THREE.Color();
  const xyz:number[]=[], colors:number[]=[], indices:number[]=[];
  const segments=112, rows=25;
  function hairline(angle:number) {
    const front=Math.max(0,Math.cos(angle));
    const aboveEar=.037*bell((Math.abs(angle)-1.56)/.29);
    return -.030+.092*front**.61+aboveEar+.006*bell((angle-.56)/.18)
      -.007*bell((angle+.34)/.5)+.0025*Math.sin(angle*8+.8);
  }
  for(let col=0;col<=segments;col++)for(let row=0;row<=rows;row++) {
    const a=(col/segments*2-1)*Math.PI, t=row/rows;
    const sweep=Math.sin(Math.PI*t)*Math.cos(a+.7);
    const angle=a+.43*t+.32*sweep, front=Math.max(0,Math.cos(angle)), end=hairline(a);
    const grain=a*21+1.4*Math.sin(a*3+t*4)+t*5;
    const ridge=(.5+.5*Math.sin(grain))**2;
    const relief=Math.sin(t*Math.PI);
    const p=headContour(angle,THREE.MathUtils.lerp(end,.116,t),'boy',
      (.003 + relief*(.003+ridge*.0025+front*.004))*(1-t**7));
    const forelock=front*bell((t-.75)/.19)*(.003+.007*ridge);
    p.y+=.0018+.002*t+forelock+relief*front*.004+.0035*front*bell((t-.84)/.14)*ridge;
    p.x-=.010*t*t+forelock*.36;
    p.z-=forelock*.85;
    const fine=(.5+.5*Math.sin(grain*2.2 + t*3))**3;
    color.copy(rootTone).lerp(sunTone,.035+ridge*.21+fine*relief*.10);
    xyz.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);
    if(col<segments&&row<rows){const i=col*(rows+1)+row,j=i+rows+1;indices.push(i,i+1,j,j,i+1,j+1);}
  }
  const cap=new THREE.BufferGeometry();
  cap.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  cap.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  cap.setIndex(indices);cap.computeVertexNormals();part(parent,cap,0xffffff);
  // Each tuft has a broad, buried root. Only a few free ends break the contour.
  const locks=[
    [-1.37,.061,-1.30,.032,-1.29,.009,.020],[-1.14,.065,-.93,.051,-1.10,.027,.021],
    [-.80,.080,-.81,.056,-.93,.043,.024],[-.50,.084,-.54,.069,-.73,.046,.027],
    [-.25,.080,-.20,.052,-.49,.040,.021],[.10,.081,-.02,.054,-.29,.042,.022],
    [.27,.084,.28,.062,.06,.049,.022],[.59,.077,.70,.058,.86,.047,.019],
    [.86,.069,1.06,.052,1.12,.028,.022],[1.23,.053,1.36,.032,1.29,.009,.020],
  ];
  for(const [i,[a,y,b,h,c,k,w]] of locks.entries()) {
    const root=headContour(a,y,'boy',-.003), mid=headContour(b-.10,h,'boy',.007),tip=headContour(c-.12,k+.002,'boy',.004);
    part(parent,sweptLockGeometry(root.toArray(),mid.toArray(),tip.toArray(),w*.83,.0065,9,7),blend(base,sun,.09+.05*(i%3)));
  }
}
function sweptHair(parent: THREE.Group, id: 'eric-glyman'|'veeral-patel') {
  const base = editionPalettes[id].hair, eric = id === 'eric-glyman';
  const top = eric ? .056 : .049;
  const light = new THREE.Color(eric ? 0x594133 : 0x493b36);
  const dark = new THREE.Color(base), color = new THREE.Color();
  const points: number[] = [], colors: number[] = [], indices: number[] = [];
  const rows = 24, segments = 96;
  // Sculpt ridges into the crown itself. Strands follow a diagonal part, then
  // converge as the dome narrows. The nape stays closely cropped.
  for (let col = 0; col <= segments; col++) {
    const a = (col/segments*2-1)*Math.PI;
    for (let row = 0; row <= rows; row++) {
      const t = row/rows, angle = a + t*(eric ? .18 : -.93);
      const front = Math.max(0,Math.cos(angle));
      const temples = Math.exp(-((Math.abs(angle)-.80)**2)/.071);
      const wave = Math.cos((eric ? 13 : 14)*a + (eric ? 2.5*Math.sin(t*9+a*2) : 1.1*Math.sin(t*6+a)))
        + .19*Math.sin(a*29+t*12);
      const strand = Math.max(0,wave*.46+.46)**1.5;
      const part = eric ? .005*bell((angle+.72)/.20) : .008*bell((angle-.69)/.23);
      const edge = -.054+(top+.054)*front**.60 + .010*temples + part + .003*Math.sin(5*angle+.7);
      const hairY = THREE.MathUtils.lerp(edge,.116,t);
      const volume = Math.sin(t*Math.PI);
      const quiff = Math.max(0,Math.cos(angle-.2)) * volume;
      const crownHeight = Math.max(0,Math.cos(angle+.72))*volume;
      const radius = .0033 + volume*(.002 + .004*strand) + quiff*(eric ? .009 : .017);
      const p = headContour(angle,hairY,'boy',radius*(1-t**8));
      p.x += (eric ? .001 : -.014)*t*t;
      p.y += t*(eric ? .009 : .014) + crownHeight*(eric ? .006 : .020)
        + volume*strand*(eric ? .006 : .002);
      color.copy(dark).lerp(light,.10 + strand*.32*Math.min(1,(1-t)*7));
      points.push(p.x,p.y,p.z);
      colors.push(color.r,color.g,color.b);
      if (row === rows || col === segments) continue;
      const i = col*(rows+1)+row, j = i+rows+1;
      indices.push(i,i+1,j,j,i+1,j+1);
    }
  }
  const crown = new THREE.BufferGeometry();
  crown.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  crown.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  crown.setIndex(indices);
  crown.computeVertexNormals();
  part(parent,crown,0xffffff);
  for (const side of [-1,1]) {
    const p = headContour(side*1.43,-.001,'boy',.004);
    oval(parent,base,[p.x,0,p.z],[.004,.022,.011]);
  }
  // Follow the forehead around the temple with loose, tapered locks. Only
  // the tips break the outline; the wide roots tuck beneath the crown.
  const count = eric ? 8 : 6;
  for (let i=0; i<count; i++) {
    const a = -.89 + i*(eric ? .23 : .21);
    const root = headContour(a+.38,.090 - .003*Math.cos(i),'boy',.005);
    const bend = headContour(a+.15,.070+.003*Math.sin(i*1.8),'boy',eric ? .009 : .010);
    const tip = headContour(a-(eric ? .065 : .28),top-.004-(eric?.005:.006)*Math.sin(i*1.7),'boy',.004);
    part(parent,sweptLockGeometry(root.toArray(),bend.toArray(),tip.toArray(),
      eric ? .025 : .029,eric ? .019 : .013,7,7),blend(base,light.getHex(),.12+.08*(i%3)));
  }
}
function bamBeanie(parent: THREE.Group) {
  const color = editionPalettes['bam-margera'].hair;
  for (let i = 0; i < 13; i++) {
    const a = .99 + i * (Math.PI * 2 - 1.98) / 12;
    const wave=.11*Math.sin(i*2.3);
    const points=[
      headContour(a,.038,'boy',-.001),headContour(a+.11,.015,'boy',.004),
      headContour(a+.18+wave,-.014,'boy',.009),headContour(a+.11+wave,-.031,'boy',.015),
      headContour(a-.04,-.044-.013*Math.sin(i*.83),'boy',.018),
      headContour(a+.02-wave,-.041-.013*Math.sin(i*.83),'boy',.019),
    ];
    const curl=new THREE.CatmullRomCurve3(points);
    const segments=16,sides=8;
    const strand=new THREE.TubeGeometry(curl,segments,1,sides,false);
    const positions=strand.getAttribute('position'), center=new THREE.Vector3(), point=new THREE.Vector3();
    for(let k=0;k<positions.count;k++) {
      const t=Math.floor(k/(sides+1))/segments;
      curl.getPointAt(t,center);
      const radius=.011*(1-.38*t)*(1-t**4);
      point.fromBufferAttribute(positions,k).sub(center).multiplyScalar(radius).add(center);
      positions.setXYZ(k,point.x,point.y,point.z);
    }
    strand.computeVertexNormals();
    part(parent,strand,i%3 ? color : 0x503a31);
  }
  const dome = new THREE.SphereGeometry(1,64,18,0,Math.PI*2,0,Math.PI*.54);
  const points = dome.getAttribute('position');
  for (let i=0;i<points.count;i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
    const t=Math.max(0,y), angle=Math.atan2(x,z);
    const rib=.0023*Math.cos(angle*24+t*.7)*Math.sqrt(Math.max(0,1-t*t));
    points.setXYZ(i,x*(.098+rib)+.020*t*t,.038+.116*y,z*(.093+rib)+.003+.035*t*t);
  }
  dome.computeVertexNormals();
  part(parent,dome,0x38333b);
  const cuff = part(parent,new THREE.CylinderGeometry(.098,.097,.028,32,1,true),0x403b42,[0,.04,.003]);
  cuff.scale.z = .96;
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, x = Math.sin(a) * .0975, z = Math.cos(a) * .094;
    cord(parent,0x514a50,[[x,.028,z + .003],[x * 1.007,.05,z * 1.007 + .003]],.0016);
  }
  box(parent,0xc7ad97,[.049,.040,-.079],[.027,.018,.004]).rotation.y = -.53;
  cord(parent,0x4e353e,[[.040,.036,-.087],[.047,.044,-.084],[.052,.037,-.081],[.057,.043,-.078]],.0015);
}
function ear(parent: THREE.Group, skin: number, side: number, tony: boolean) {
  const shell = new THREE.SphereGeometry(1,24,16);
  const points = shell.getAttribute('position'), colors: number[] = [];
  for (let i=0; i<points.count; i++) {
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
    const outside=THREE.MathUtils.smoothstep(side*x,0,.58);
    const radius=Math.hypot(y,z);
    const rim=.0048*bell((radius-.77)/.16);
    const bowl=bell((z+.12)/.54)*bell((y-.06)/.65);
    const fold=.0043*bell((z-.18-.19*y)/.23)*bell((y-.13)/.57);
    const tragus=.0045*bell((z+.55)/.20)*bell((y+.08)/.27);
    points.setXYZ(i,x*(tony?.0175:.017)+side*outside*(rim+fold+tragus-.0068*bowl),
      y*(tony?.0275:.026),z*.017*(.94+.13*y)+.004*y);
    const shade=outside*bowl;
    colors.push(1-.18*shade,1-.43*shade,1-.49*shade);
  }
  shell.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  shell.computeVertexNormals();
  part(parent,shell,skin,[side*(tony?.084:.083),tony?-.010:-.003,.005]).rotation.z=-side*.13;
}
export function buildGuestHead(head: THREE.Group, id: GuestId) {
  const {skin,hair} = editionPalettes[id], f = faces[id];
  const details = new THREE.Group(), mark = patcher(details,surface);
  const crease = blend(skin,0x683d35,.32), lip = blend(skin,0x913f3e,.56);
  const ivory = 0xd8cfc0, ink = 0x2c2524, tony=id==='tony-stock', bam=id==='bam-margera';
  const upperLid=blend(hair,skin,.24);
  for (const side of [-1,1]) {
    const cx = side * f.spacing, cy = f.eyesY + (tony ? side*.0015 : 0);
    ear(details,skin,side,tony);
    const width=tony?.018:bam?.017:.0185, height=tony?.0062:bam?.0058:.0065;
    // The upper lid covers the iris. Build these in the cheek's tangent plane so
    // the pupil remains seated when the character turns in the setup camera.
    const eye = (points:readonly Point[],color:number,depth:number) =>
      mark(color,points.map(([u,v])=>[cx+side*u*width,cy+v*height+(1-Math.abs(u))*.0004 + (bam?.0013:tony?.0006:0)*u]),depth,2);
    eye([[-1,-.1],[-.70,.51],[-.23,.88],[.30,.95],[.72,.67],[1,.20],[.63,-.52],[.08,-.74],[-.51,-.54]],ivory,.0018);
    eye([[-.33,.76],[.02,.88],[.30,.82],[.37,.38],[.35,-.34],[.20,-.68],[-.09,-.72],[-.29,-.50],[-.39,.04]],f.eye,.00265);
    eye([[-.15,.67],[.13,.74],[.20,.31],[.17,-.31],[.05,-.51],[-.13,-.44],[-.21,-.07]],ink,.00305);
    eye([[-.17,.60],[-.02,.68],[.00,.28],[-.16,.19]],0xf4edde,.0033);
    eye([[-1,-.1],[-.75,.62],[-.21,1.05],[.33,1.18],[.78,.81],[1.06,.20],[.73,.54],[.25,.85],[-.24,.73],[-.74,.38]],upperLid,.0036);
    eye([[.99,.15],[.60,-.64],[.04,-.87],[-.49,-.61],[.02,-.72],[.57,-.50]],crease,.00245);
    const level=cy+(tony?.012:.014)+(tony?side*.0015:0);
    const arch = id==='veeral-patel' ? .0025 : id==='eric-glyman' ? -.0018 : 0;
    const brow=(u:number,v:number):Point=>[cx+side*u,level+v+arch*bell((u-.008)/.009)];
    mark(tony?blend(hair,0x523f32,.22):hair,[brow(-.019,.0005),brow(-.010,.0014),brow(.001,.0031),brow(.009,.0039),
      brow(.015,.0031),brow(.021,.0009),brow(.015,.0048),brow(.007,.004+f.brow*.65),brow(-.002,.0035+f.brow),brow(-.014,f.brow+.001),brow(-.018,f.brow*.70)],.002,2);
    if(tony) {
      eye([[-.74,1.28],[-.32,1.75],[.23,1.97],[.57,1.80],[.76,1.53],[.32,1.76],[-.23,1.61]],
        blend(skin,0x965f4a,.29),.0018);
    }
    const nx = side*(tony?.008:.0095), ny = tony?-.042:-.036;
    mark(blend(skin,0x4b3431,.57),[[nx-side*.004,ny],[nx-side*.001,ny+.002],[nx+side*.003,ny+.0009],
      [nx+side*.0034,ny-.0009],[nx-side*.001,ny-.0013]],.001,2);
  }
  const w = f.smile;
  if (tony) {
    // A raised corner, thin upper lip and uninterrupted arc of upper teeth.
    const grin=(color:number, points:readonly Point[],depth:number)=>
      mark(color,points.map(([u,v])=>[w*u,-.059+v*.92+u*.0016]),depth,3);
    grin(lip,[[-1,.006],[-.80,.003],[-.23,.002],[0,.0007],[.20,.0019],[.78,.004],[1,.007],
      [.74,-.004],[.35,-.010],[-.14,-.012],[-.57,-.008]],.0016);
    grin(0x714b45,[[-1,.006],[-.77,.0021],[-.20,-.0003],[.24,0],[.77,.0024],[1,.007],
      [.68,-.003],[.28,-.0075],[-.20,-.0084],[-.68,-.0032]],.0022);
    const teeth=grin(0xefdebf,[[-.81,.0022],[-.34,-.0002],[.17,-.0003],[.76,.0024],
      [.64,-.0016],[.44,-.0039],[.32,-.0044],[.25,-.0056],[.04,-.0061],[-.012,-.0057],
      [-.05,-.0063],[-.28,-.0064],[-.34,-.0056],[-.57,-.0043]],.0028);
    const positions=teeth.geometry.getAttribute('position'), colors:number[]=[];
    for(let i=0;i<positions.count;i++) {
      const edge=THREE.MathUtils.smoothstep(Math.abs(positions.getX(i))/w,.38,.83);
      colors.push(1-.14*edge,1-.21*edge,1-.24*edge);
    }
    teeth.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  } else {
    const skew=bam?.0035:id==='veeral-patel'?.0016:0;
    const mouth=(color:number,pts:readonly Point[],depth:number)=>
      mark(color,pts.map(([x,y])=>[x,y+skew*x/w]),depth,3);
    mouth(lip,[[-w,-.054],[-w*.48,-.057],[0,-.055],[w*.42,-.056],[w,-.052],[w*.64,-.061],
      [0,-.064],[-w*.58,-.062]],.0015);
    mouth(0x704845,[[-w,-.054],[-w*.48,-.057],[0,-.058],[w*.55,-.056],[w,-.052],
      [w*.51,-.059],[0,-.060],[-w*.53,-.059]],.0021);
    if(id==='eric-glyman')mouth(0xe4cfb6,[[-.027,-.0558],[-.006,-.057],[.025,-.0544],
      [.017,-.0586],[-.002,-.0608],[-.020,-.059]],.0025);
  }
  if (id === 'bam-margera') bamBeanie(details);
  else if(tony)tonyHair(details);
  else sweptHair(details,id);
  // The base shell and its features share this profile transform; the animation
  // pivot and the first-person head visibility still belong to the shared rig.
  for (const child of [...details.children]) {
    if (!(child instanceof THREE.Mesh)) continue;
    child.updateMatrix();
    child.geometry.applyMatrix4(child.matrix);
    shape(child.geometry,id);
    child.position.set(0,0,0); child.quaternion.identity(); child.scale.setScalar(1);
    head.add(child);
  }
}
