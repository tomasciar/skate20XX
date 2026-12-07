import * as THREE from 'three';
import {headContour, headSurface, sweptLockGeometry} from '../geometry.ts';
import {editionPalettes} from '../edition.ts';
import type {GuestId} from '../edition.ts';
import {blend, box, cord, oval, part, patcher, stroke} from './guestGeometry.ts';
import type {Point} from './guestGeometry.ts';

const faces = {
  'tony-stock': {scale: [.98, 1.09, 1.04], eye: 0x687d87, eyesY: .005, spacing: .034, brow: .0053, nose: .023, smile: .029},
  'bam-margera': {scale: [1.12, 1.01, 1.06], eye: 0x6e918d, eyesY: .004, spacing: .032, brow: .008, nose: .018, smile: .024},
  'eric-glyman': {scale: [1.035, 1.065, 1.03], eye: 0x554334, eyesY: .009, spacing: .034, brow: .0065, nose: .022, smile: .03},
  'veeral-patel': {scale: [1.01, 1.055, 1], eye: 0x45382d, eyesY: .006, spacing: .032, brow: .007, nose: .019, smile: .028},
} as const;
const surface = (x: number, y: number) => headSurface(x, y, 'boy');
// Shape the base skin and every attached feature in the same head space. This
// keeps the eye rims and facial hair seated on the cheeks in profile as well.
const sculpt = {
  'tony-stock': {jaw:.13, chin:.006, cheek:.007, brow:.004, socket:.003},
  'bam-margera': {jaw:.24, chin:.003, cheek:.004, brow:.006, socket:.0035},
  'eric-glyman': {jaw:.07, chin:.004, cheek:.008, brow:.004, socket:.0025},
  'veeral-patel': {jaw:-.04, chin:.004, cheek:.006, brow:.006, socket:.003},
} as const;
function shape(geometry: THREE.BufferGeometry, id: GuestId) {
  const p = geometry.getAttribute('position'), f = sculpt[id], [sx,sy,sz] = faces[id].scale;
  const bell = (x: number) => Math.exp(-x*x);
  for (let i=0; i<p.count; i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), side=Math.abs(x);
    const depth = f.chin*bell((y+.080)/.022)*bell(x/.040)
      + f.cheek*bell((y+.024)/.025)*bell((side-.048)/.028)
      + f.brow*bell((y-.026)/.016)*bell((side-.039)/.030)
      - f.socket*bell((y-.006)/.016)*bell((side-.033)/.019);
    const facing=THREE.MathUtils.smoothstep(-z,.004,.055);
    p.setXYZ(i,sx*x*(1+f.jaw*bell((y+.080)/.030)),sy*y,sz*(z-depth*facing));
  }
  geometry.computeVertexNormals();
  return geometry;
}
export function guestHeadGeometry(id: GuestId) {
  const rings=32, sides=48, vertices:number[]=[],indices:number[]=[];
  for(let row=0;row<=rings;row++) {
    const y=THREE.MathUtils.lerp(-.103,.116,row/rings);
    for(let col=0;col<=sides;col++) {
      const point=headContour(col/sides*Math.PI*2,y,'boy');
      vertices.push(point.x,point.y,point.z);
      if(row<rings && col<sides) {
        const a=row*(sides+1)+col,b=a+sides+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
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
function sweptHair(parent: THREE.Group, id: GuestId) {
  const base = editionPalettes[id].hair, tony = id === 'tony-stock', eric = id === 'eric-glyman';
  const top = tony ? .049 : eric ? .054 : .047;
  const light = new THREE.Color(tony ? 0xb78d5e : eric ? 0x594131 : 0x433846);
  const dark = new THREE.Color(base), color = new THREE.Color();
  const points: number[] = [], colors: number[] = [], indices: number[] = [];
  const rows = 24, segments = 96;
  // Sculpt ridges into the crown itself. Strands follow a diagonal part, then
  // converge as the dome narrows. The nape stays closely cropped.
  for (let col = 0; col <= segments; col++) {
    const a = (col/segments*2-1)*Math.PI;
    for (let row = 0; row <= rows; row++) {
      const t = row/rows, angle = a + t*(tony ? -.74 : eric ? .18 : -.93);
      const front = Math.max(0,Math.cos(angle));
      const temples = Math.exp(-((Math.abs(angle)-.80)**2)/.071);
      const wave = Math.cos((eric ? 13 : 14)*a + (eric ? 2.5*Math.sin(t*9+a*2) : 1.1*Math.sin(t*6+a)))
        + .19*Math.sin(a*29+t*12);
      const strand = Math.max(0,wave*.46+.46)**1.5;
      const edge = -.054+(top+.054)*front**.60 + (tony ? .008 : .010)*temples + .003*Math.sin(5*angle+.7);
      const hairY = THREE.MathUtils.lerp(edge,.116,t);
      const volume = Math.sin(t*Math.PI);
      const quiff = Math.max(0,Math.cos(angle-.2)) * volume;
      const crownHeight = Math.max(0,Math.cos(angle+.72))*volume;
      const radius = .0033 + volume*(.002 + .004*strand) + quiff*(tony ? .012 : eric ? .009 : .017);
      const p = headContour(angle,hairY,'boy',radius*(1-t**8));
      p.x += (tony ? -.007 : eric ? -.002 : -.012)*t*t;
      p.y += t*(tony ? .004 : eric ? .011 : .015) + crownHeight*(tony ? .013 : eric ? .008 : .024)
        + volume*strand*(eric ? .006 : .002);
      color.copy(dark).lerp(light,.10 + strand*(tony ? .40 : .32)*Math.min(1,(1-t)*7));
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
  if (tony) {
    for (const side of [-1,1]) {
      for(let i=0;i<3;i++) {
        const a=side*(1.05+i*.19);
        const root=headContour(a-side*.34,.067,'boy',.006);
        const bend=headContour(a,.044-.006*i,'boy',.007);
        const tip=headContour(a+side*.18,.011-.007*i,'boy',.003);
        part(parent,sweptLockGeometry(root.toArray(),bend.toArray(),tip.toArray(),.028,.014,7,7),
          blend(base,light.getHex(),.12+.05*i));
      }
    }
  }
  // Follow the forehead around the temple with loose, tapered locks. Only
  // the tips break the outline; the wide roots tuck beneath the crown.
  const count = eric ? 8 : tony ? 5 : 6;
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
    const root = headContour(a,.04,'boy',.002), mid = headContour(a + .08,-.016,'boy',.01);
    const tip = headContour(a + .20,-.061 - .018 * Math.sin(i),'boy',.016);
    part(parent,sweptLockGeometry(root.toArray(),mid.toArray(),tip.toArray(),.039,.026,8,8),i % 3 ? color : 0x533e34);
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
    mark(tone,mirrored([[.002,-.048],[.015,-.046],[.029,-.051],[.033,-.059],[.019,-.054],[.002,-.054]]),.0025);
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
function nose(parent: THREE.Group, skin: number, id: GuestId) {
  const tipDepth = faces[id].nose;
  const widthScale = id === 'tony-stock' ? .89 : id === 'bam-margera' ? 1.13 : id === 'veeral-patel' ? 1.06 : 1;
  // One connected surface fades into the cheeks at either edge. Widen the alae
  // below the tip and tuck the last ring back under the nostrils.
  const bands = [[.018,.009,0],[.003,.011,.004],[-.017,.013,.011],[-.029,.017,tipDepth],
    [-.034,.021,tipDepth*.76],[-.038,.018,tipDepth*.30],[-.041,.007,0]];
  const points: number[] = [], indices: number[] = [], count = 12;
  for (const [row,[y,width,depth]] of bands.entries()) {
    for (let j = 0; j <= count; j++) {
      const t = j/count*2-1, x = t*width*widthScale;
      const flare = (row === 4 || row === 5) ? .003*Math.sin(t*Math.PI)**2 : 0;
      points.push(x, y - ((row === 4 || row === 5) ? .002*(1-t*t) : 0), surface(x,y)-.0008-depth*(1-t*t)**1.45-flare);
      if (row === bands.length-1 || j === count) continue;
      const a = row*(count+1)+j, b = a+count+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  part(parent,geometry,skin);
}
export function buildGuestHead(head: THREE.Group, id: GuestId) {
  const {skin,hair} = editionPalettes[id], f = faces[id];
  const details = new THREE.Group(), mark = patcher(details,surface);
  const crease = blend(skin,0x683d35,.32), lip = blend(skin,0x913f3e,.56);
  const ivory = 0xe0d6c7, ink = 0x2c2524;
  for (const side of [-1,1]) {
    const cx = side * f.spacing, cy = f.eyesY;
    oval(details,skin,[side * .083,-.003,.005],[.017,.026,.015]);
    oval(details,crease,[side * .094,-.005,-.003],[.005,.015,.009]);
    const eyelid = (w: number, h: number): Point[] => [[cx-w,cy],[cx-w*.55,cy+.7*h],[cx,cy+h],
      [cx+w*.58,cy+.65*h],[cx+w,cy],[cx+w*.48,cy-.68*h],[cx-w*.48,cy-.65*h]];
    mark(crease,eyelid(.019,.0075),.0018,1);
    mark(ivory,eyelid(.016,.0052),.0025,1);
    oval(details,f.eye,[cx,cy,surface(cx,cy)-.0031],[.0056,.0055,.0014]);
    oval(details,ink,[cx,cy,surface(cx,cy)-.0044],[.0028,.0041,.0011]);
    oval(details,0xfff8e7,[cx-.002,cy+.002,surface(cx,cy)-.0053],[.0017,.0016,.0009]);
    const a = cx - side*.019, b = cx + side*.002, c = cx + side*.019, y = cy + .013;
    mark(hair,[[a,y],[b,y+.0038],[c,y+.001],[c,y+.0035],[b,y+.004+f.brow],[a,y+f.brow]],.0025);
    if (id === 'eric-glyman') {
      stroke(details,blend(skin,crease,.50),surface,[[side*.030,-.050],[side*.034,-.055],[side*.035,-.058]],.0009,-.002);
    }
  }
  nose(details,skin,id);
  for (const side of [-1,1]) {
    const x = side*.010, y = -.036;
    oval(details,crease,[x,y,surface(x,y)-f.nose*.48],[.003,.0014,.0015]);
  }
  if (id !== 'tony-stock') beard(details,id);
  const w = f.smile;
  mark(lip,[[-w,-.054],[-w*.48,-.058],[0,-.056],[w*.42,-.057],[w,-.052],[w*.64,-.061],
    [0,-.066],[-w*.58,-.062]],.003);
  mark(0x704845,[[-w,-.054],[-w*.48,-.058],[0,-.059],[w*.55,-.057],[w,-.052],
    [w*.51,-.060],[0,-.061],[-w*.53,-.060]],.0038);
  if (id === 'eric-glyman' || id === 'tony-stock') {
    // A small off-center break in the lip line gives each smile a natural direction.
    const teeth = id === 'eric-glyman' ? .020 : .013;
    mark(0xe4cfb6,[[-teeth,-.0575],[-.004,-.0587],[teeth,-.055],[teeth*.63,-.058],[-.002,-.061]],.0046,1);
  }
  if (id === 'bam-margera') bamBeanie(details);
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
