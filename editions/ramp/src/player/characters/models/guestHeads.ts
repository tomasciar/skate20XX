import * as THREE from 'three';
import {headContour, headSurface, sweptLockGeometry} from '../geometry.ts';
import {editionPalettes} from '../edition.ts';
import type {GuestId} from '../edition.ts';
import {blend, box, cord, oval, part, patcher, stroke} from './guestGeometry.ts';
import type {Point} from './guestGeometry.ts';

const faces = {
  'tony-stock': {scale: [.94, 1.105, 1.06], eye: 0x5f8894, eyesY: .010, spacing: .0325, brow: .0048, nose: .033, smile: .038},
  'bam-margera': {scale: [1.12, 1.01, 1.06], eye: 0x6e918d, eyesY: .004, spacing: .032, brow: .008, nose: .018, smile: .024},
  'eric-glyman': {scale: [1.035, 1.065, 1.03], eye: 0x554334, eyesY: .009, spacing: .034, brow: .0065, nose: .022, smile: .03},
  'veeral-patel': {scale: [1.01, 1.055, 1], eye: 0x45382d, eyesY: .006, spacing: .032, brow: .007, nose: .019, smile: .028},
} as const;
const surface = (x: number, y: number) => headSurface(x, y, 'boy');
// Shape the base skin and every attached feature in the same head space. This
// keeps the eye rims and facial hair seated on the cheeks in profile as well.
const sculpt = {
  'tony-stock': {jaw:.11, chin:.015, cheek:.008, brow:.006, socket:.0048},
  'bam-margera': {jaw:.26, chin:.009, cheek:.007, brow:.008, socket:.005},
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
  const width=THREE.MathUtils.lerp(w0,w1,t)*(tony?.90:id==='bam-margera'?1.12:1);
  const depth=THREE.MathUtils.lerp(d0,d1,t)*faces[id].nose;
  const bridge=depth*bell(x/width*1.4);
  const wings=.0063*bell((Math.abs(x)-width*.72)/.0044)*bell((level+.0345)/.0042);
  return bridge+wings;
}
function shape(geometry: THREE.BufferGeometry, id: GuestId) {
  const p = geometry.getAttribute('position'), f = sculpt[id], [sx,sy,sz] = faces[id].scale;
  const tony=id==='tony-stock';
  for (let i=0; i<p.count; i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), side=Math.abs(x);
    const facing=THREE.MathUtils.smoothstep(-z,.004,.049);
    const depth = f.chin*bell((y+.084)/.018)*bell(x/.036)
      + f.cheek*bell((y+.016)/.020)*bell((side-.048)/.025)
      + f.brow*bell((y-.026)/.014)*bell((side-.031)/.027)
      - f.socket*bell((y-faces[id].eyesY)/.012)*bell((side-.033)/.019)
      + (tony?.010:.007)*bell((y+.056)/.018)*bell(x/.031)
      - (tony?.0033:.0018)*bell((side-(.021-.44*(y+.037)))/.0045)*bell((y+.048)/.013)
      + nasalRelief(x,y,id);
    const jaw=1+f.jaw*bell((y+.073)/.025);
    const cheek=tony ? 1+.025*bell((y+.007)/.025)-.020*bell((y+.040)/.021) : 1;
    p.setXYZ(i,sx*x*jaw*cheek,sy*y,sz*(z-depth*facing));
  }
  geometry.computeVertexNormals();
  return geometry;
}
export function guestHeadGeometry(id: GuestId) {
  // Concentrate the detail on the face; the back of the skull is covered by hair.
  const rings=56, sides=78, vertices:number[]=[],indices:number[]=[],colors:number[]=[];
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
      colors.push(1-shadow,1-shadow-flush*.72,1-shadow-flush);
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

// A continuous layer following the jaw or scalp. The edge heights vary around the
// head so sideburns, temples and the nape have distinct silhouettes in profile.
function contourLayer(parent: THREE.Group, color: number, low: (angle: number) => number,
  high: (angle: number) => number, lift: number, arc = Math.PI, skin = color) {
  const points: number[] = [], indices: number[] = [];
  const rows = 16, columns = 42, colors:number[]=[];
  const base=new THREE.Color(color), skinColor=new THREE.Color(skin), tint=new THREE.Color();
  for (let col = 0; col <= columns; col++) {
    const angle = (2 * col / columns - 1) * arc;
    for (let row = 0; row <= rows; row++) {
      const t = row / rows;
      const p = headContour(angle, THREE.MathUtils.lerp(low(angle), high(angle), t), 'boy', lift);
      points.push(p.x,p.y,p.z);
      const stubble=.033*Math.sin(row*83.3+col*37.6);
      tint.copy(base).lerp(skinColor,.07+stubble+.79*t**3);
      colors.push(tint.r,tint.g,tint.b);
      if (row === rows || col === columns) continue;
      const a = col * (rows + 1) + row, b = a + rows + 1;
      indices.push(a,a + 1,b, b,a + 1,b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  part(parent,geometry,0xffffff);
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
    const angle=a+.34*t, front=Math.max(0,Math.cos(angle)), end=hairline(a);
    const ridge=(.5+.5*Math.sin(a*20 + 1.8*Math.sin(a*4+t*5) + t*5.5))**1.9;
    const relief=Math.sin(t*Math.PI);
    const p=headContour(angle,THREE.MathUtils.lerp(end,.116,t),'boy',
      (.003 + relief*(.003+ridge*.0025+front*.004))*(1-t**7));
    const forelock=front*bell((t-.75)/.19)*(.003+.007*ridge);
    p.y+=.0018+.002*t+forelock+relief*front*.004;
    p.x-=.001*t*t+forelock*.32;
    p.z-=forelock*.85;
    color.copy(rootTone).lerp(sunTone,.04+ridge*.25+relief*.09);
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
    [-.25,.080,-.20,.052,-.49,.043,.025],[.10,.081,-.02,.054,-.29,.046,.025],
    [.27,.084,.28,.062,.06,.049,.022],[.59,.077,.70,.058,.86,.047,.019],
    [.86,.069,1.06,.052,1.12,.028,.022],[1.23,.053,1.36,.032,1.29,.009,.020],
  ];
  for(const [i,[a,y,b,h,c,k,w]] of locks.entries()) {
    const root=headContour(a,y,'boy',-.003), mid=headContour(b,h,'boy',.009),tip=headContour(c,k,'boy',.004);
    part(parent,sweptLockGeometry(root.toArray(),mid.toArray(),tip.toArray(),w*.83,.0065,9,7),blend(base,sun,.09+.05*(i%3)));
  }
}
function sweptHair(parent: THREE.Group, id: 'eric-glyman'|'veeral-patel') {
  const base = editionPalettes[id].hair, eric = id === 'eric-glyman';
  const top = eric ? .054 : .047;
  const light = new THREE.Color(eric ? 0x594131 : 0x433846);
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
      const edge = -.054+(top+.054)*front**.60 + .010*temples + .003*Math.sin(5*angle+.7);
      const hairY = THREE.MathUtils.lerp(edge,.116,t);
      const volume = Math.sin(t*Math.PI);
      const quiff = Math.max(0,Math.cos(angle-.2)) * volume;
      const crownHeight = Math.max(0,Math.cos(angle+.72))*volume;
      const radius = .0033 + volume*(.002 + .004*strand) + quiff*(eric ? .009 : .017);
      const p = headContour(angle,hairY,'boy',radius*(1-t**8));
      p.x += (eric ? -.002 : -.012)*t*t;
      p.y += t*(eric ? .011 : .015) + crownHeight*(eric ? .008 : .024)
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
    const bend = headContour(a+.15,.071,'boy',eric ? .011 : .012);
    const tip = headContour(a-(eric ? .065 : .28),top-.004-.009*Math.sin(i*1.7),'boy',.004);
    part(parent,sweptLockGeometry(root.toArray(),bend.toArray(),tip.toArray(),
      eric ? .025 : .029,eric ? .019 : .013,7,7),blend(base,light.getHex(),.12+.08*(i%3)));
  }
}
function bamBeanie(parent: THREE.Group) {
  const color = editionPalettes['bam-margera'].hair;
  for (let i = 0; i < 13; i++) {
    const a = .99 + i * (Math.PI * 2 - 1.98) / 12;
    const points=[
      headContour(a,.038,'boy',-.001),headContour(a+.11,.015,'boy',.004),
      headContour(a+.19,-.014,'boy',.009),headContour(a+.18,-.038,'boy',.012),
      headContour(a+.06,-.057- .012*Math.sin(i*.83),'boy',.014),
      headContour(a-.03,-.053- .012*Math.sin(i*.83),'boy',.015),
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
function beard(parent: THREE.Group, id: GuestId) {
  const {skin,hair} = editionPalettes[id];
  const sparse = id === 'veeral-patel', bam = id === 'bam-margera';
  const tone = blend(hair,skin,sparse ? .79 : bam ? .31 : .42);
  const top = (a: number) => (bam ? -.087 : sparse ? -.085 : -.072) + .076 * (Math.min(1,Math.abs(a) / 1.46) ** 1.32) + .0019*Math.cos(a*23);
  contourLayer(parent,tone,() => -.102,top,.0018,1.64,skin);
  const mark = patcher(parent,surface);
  for (const side of [-1,1]) {
    const mirrored = (points: Point[]) => points.map(([x,y]) => [x * side,y] as const);
    const whisker=blend(tone,skin,sparse?.26:.19);
    const tuft=mark(whisker,mirrored([[.002,-.0495],[.008,-.048],[.018,-.047],[.025,-.0495],[.030,-.052],
      [.033,-.058],[.023,-.054],[.016,-.053],[.009,-.054],[.004,-.0535]]),.0022,3);
    const pos=tuft.geometry.getAttribute('position'), shades:number[]=[];
    for(let i=0;i<pos.count;i++) {
      const x=Math.abs(pos.getX(i)),y=pos.getY(i);
      const grain=(.5+.5*Math.sin(3200*x+1700*y))*.15;
      const tone=1-grain*.8-.16*bell((x-.012)/.008)*bell((y+.050)/.003);
      shades.push(tone,tone,tone);
    }
    tuft.geometry.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
    if (bam) mark(blend(hair,tone,.45),mirrored([[.024,-.056],[.031,-.055],[.032,-.069],[.027,-.077],[.016,-.085],[.013,-.082],[.024,-.072]]),.003);
  }
  if (bam) {
    const shade=blend(hair,tone,.36);
    mark(shade,[[-.008,-.069],[.006,-.070],[.010,-.075],[.020,-.081],[.021,-.087],[.012,-.094],
      [.003,-.097],[-.012,-.094],[-.020,-.087],[-.017,-.080],[-.009,-.076]],.003);
    for (let i=0;i<5;i++) {
      const x=-.013+i*.0065,y=-.087-.006*(1-Math.abs(i-2)/2);
      stroke(parent,blend(shade,skin,.13),surface,[[x-.002,y+.006],[x,y+.004],[x+.002,y]],.0009,-.0036);
    }
  }
}
export function buildGuestHead(head: THREE.Group, id: GuestId) {
  const {skin,hair} = editionPalettes[id], f = faces[id];
  const details = new THREE.Group(), mark = patcher(details,surface);
  const crease = blend(skin,0x683d35,.32), lip = blend(skin,0x913f3e,.56);
  const ivory = 0xe0d6c7, ink = 0x2c2524, tony=id==='tony-stock', bam=id==='bam-margera';
  const upperLid=blend(hair,skin,.24);
  for (const side of [-1,1]) {
    const cx = side * f.spacing, cy = f.eyesY + (tony ? side*.0015 : 0);
    const earY=tony ? -.010 : -.003, earX=tony ? .084 : .083;
    const ear=oval(details,skin,[side*earX,earY,.005],[tony?.0175:.017,tony?.0275:.026,.016]);
    ear.rotation.z=-side*.13;
    oval(details,blend(skin,0x895e50,.39),[side*(earX+.011),earY-.001,-.002],[.005,.014,.008]);
    oval(details,skin,[side*(earX+.012),earY-.001,-.009],[.004,.006,.003]);
    const width=tony?.018:bam?.017:.0185, height=tony?.0062:bam?.0058:.0065;
    // The upper lid covers the iris. Build these in the cheek's tangent plane so
    // the pupil remains seated when the character turns in the setup camera.
    const eye = (points:readonly Point[],color:number,depth:number) =>
      mark(color,points.map(([u,v])=>[cx+side*u*width,cy+v*height]),depth,2);
    eye([[-1,-.1],[-.70,.51],[-.23,.88],[.30,.95],[.72,.67],[1,.20],[.63,-.52],[.08,-.74],[-.51,-.54]],ivory,.0018);
    eye([[-.33,.76],[.02,.88],[.30,.82],[.37,.38],[.35,-.34],[.20,-.68],[-.09,-.72],[-.29,-.50],[-.39,.04]],f.eye,.00265);
    eye([[-.15,.67],[.13,.74],[.20,.31],[.17,-.31],[.05,-.51],[-.13,-.44],[-.21,-.07]],ink,.00305);
    eye([[-.17,.60],[-.02,.68],[.00,.28],[-.16,.19]],0xf4edde,.0033);
    eye([[-1,-.1],[-.75,.62],[-.21,1.05],[.33,1.18],[.78,.81],[1.06,.20],[.73,.54],[.25,.85],[-.24,.73],[-.74,.38]],upperLid,.0036);
    eye([[.99,.15],[.60,-.64],[.04,-.87],[-.49,-.61],[.02,-.72],[.57,-.50]],crease,.00245);
    const level=cy+(tony?.012:.014)+(tony?side*.0015:0);
    const brow=(u:number,v:number):Point=>[cx+side*u,level+v];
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
  if (!tony) beard(details,id);
  const w = f.smile;
  if (tony) {
    // A raised corner, thin upper lip and uninterrupted arc of upper teeth.
    const grin=(color:number, points:readonly Point[],depth:number)=>
      mark(color,points.map(([u,v])=>[w*u,-.059+v*.92+u*.0016]),depth,3);
    grin(lip,[[-1,.008],[-.80,.004],[-.23,.002],[0,.0007],[.20,.0019],[.78,.004],[1,.007],
      [.74,-.004],[.34,-.010],[-.16,-.011],[-.56,-.007]],.0016);
    grin(0x714b45,[[-1,.008],[-.77,.0023],[-.20,-.0003],[.24,0],[.77,.0024],[1,.007],
      [.68,-.0025],[.28,-.006],[-.20,-.007],[-.68,-.0025]],.0022);
    grin(0xefdebf,[[-.81,.0025],[-.34,-.0002],[.17,-.0003],[.76,.0024],[.64,-.0016],[.25,-.0046],
      [-.17,-.0053],[-.57,-.0036]],.0028);
  } else {
    const skew=bam?.0035:id==='veeral-patel'?.0016:0;
    const mouth=(color:number,pts:readonly Point[],depth:number)=>
      mark(color,pts.map(([x,y])=>[x,y+skew*x/w]),depth,3);
    mouth(lip,[[-w,-.054],[-w*.48,-.057],[0,-.055],[w*.42,-.056],[w,-.052],[w*.64,-.061],
      [0,-.064],[-w*.58,-.062]],.0015);
    mouth(0x704845,[[-w,-.054],[-w*.48,-.057],[0,-.058],[w*.55,-.056],[w,-.052],
      [w*.51,-.059],[0,-.060],[-w*.53,-.059]],.0021);
    if(id==='eric-glyman')mouth(0xe4cfb6,[[-.024,-.056],[-.006,-.057],[.020,-.0547],
      [.014,-.0578],[-.003,-.0598],[-.018,-.0585]],.0025);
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
