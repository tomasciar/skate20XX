import * as THREE from 'three';
import {editionPalettes} from '../edition.ts';
import type {GuestId} from '../edition.ts';
import type {CharacterLimb, CharacterLookContext} from '../registry.ts';
import {blend, box, cord, oval, part, patcher, sewnPanel, stroke} from './guestGeometry.ts';
import type {Point} from './guestGeometry.ts';

type Torso = Pick<CharacterLookContext, 'outfit' | 'front' | 'back'>;
function mirrored(points: readonly Point[], side: number): Point[] {
  return points.map(([x,y]) => [side*x,y]);
}
export function traderJacket({outfit,front,back}: Torso) {
  const mark = patcher(outfit,front), reverse = patcher(outfit,back,true);
  const white = 0xf3e8d6, lapel = 0x455061, shadow = 0x232b39, silk = 0x9e3748;
  mark(white,[[-.076,.399],[-.038,.416],[.036,.416],[.076,.399],[.008,.175]]);
  mark(silk,[[-.013,.389],[.012,.389],[.008,.374],[.021,.253],[.005,.227],[-.012,.248],[-.006,.374]],.0046);
  for (let i = 0; i < 4; i++) {
    const y = .266 + .027*i;
    mark(0xc47578,[[-.006,y],[.009,y+.009],[.008,y+.012],[-.006,y+.003]],.0052,1);
  }
  for (const side of [-1,1]) {
    mark(0xe0d8ca,mirrored([[.003,.395],[.034,.416],[.064,.404],[.026,.368]],side),.006);
    sewnPanel(outfit,front,false,mirrored([[.048,.409],[.106,.389],[.078,.353],[.105,.349],[.008,.18],[.041,.308]],side),lapel,shadow,.009);
    stroke(outfit,0x637081,front,mirrored([[.096,.349],[.052,.264],[.013,.194]],side),.0018,-.010);
    mark(shadow,mirrored([[.051,.153],[.119,.165],[.117,.151],[.051,.141]],side));
    for (let i = 0; i < 5; i++) {
      const x = side * (.024+i*.024);
      stroke(outfit,0x465062,back,[[x*.86,.075],[x,.246],[x*1.02,.356]],.0011,.003);
    }
  }
  // A small winged-wheel pin on the lapel of the trading-floor suit.
  mark(0xbab7a4,[[-.079,.354],[-.067,.350],[-.057,.354],[-.061,.346],[-.065,.345],
    [-.064,.341],[-.070,.343],[-.072,.346],[-.076,.348]],.011);
  oval(outfit,0x835943,[-.068,.346,front(-.068,.346)-.012],[.003,.003,.0015]);
  mark(white,[[.068,.309],[.077,.327],[.085,.315],[.096,.323],[.105,.311]],.004);
  mark(lapel,[[.063,.312],[.109,.317],[.11,.308],[.062,.303]],.005);
  for (const y of [.172,.124]) oval(outfit,shadow,[.008,y,front(.008,y)-.005],[.006,.006,.0028]);
  // A tailored collar and shoulder blades give the back of the suit structure.
  sewnPanel(outfit,back,true,[[-.073,.402],[-.046,.416],[.046,.416],[.073,.402],[.05,.379],[-.05,.379]],
    0x4b5261,shadow,.008);
  for (const side of [-1,1]) {
    stroke(outfit,0x585f70,back,mirrored([[.061,.39],[.107,.38],[.143,.364]],side),.0019,.004);
    stroke(outfit,0x262e3d,back,mirrored([[.112,.356],[.088,.29],[.081,.21],[.085,.14]],side),.0024,.004);
  }
  reverse(shadow,[[-.005,.13],[.003,.131],[.014,.058],[-.002,.058]],.003);
}

// An original death's-head moth screen print, drawn directly on the back of the shirt.
export function tourShirt({outfit,front,back}: Torso) {
  const mark = patcher(outfit,front), print = patcher(outfit,back,true);
  const plum = 0xa386a0, bone = 0xddcdb3;
  for (const side of [-1,1]) {
    print(plum,mirrored([[.004,.27],[.034,.304],[.11,.332],[.095,.283],[.062,.269],[.046,.255],[.084,.255],
      [.068,.231],[.037,.223],[.007,.244]],side),.004);
    print(bone,mirrored([[.017,.264],[.045,.29],[.091,.312],[.063,.283],[.043,.273]],side),.005);
    print(0x463b4b,mirrored([[.039,.251],[.066,.249],[.054,.236],[.035,.238]],side),.005);
    stroke(outfit,bone,back,mirrored([[.008,.268],[.018,.296],[.03,.309]],side),.002,.0055);
  }
  print(bone,[[0,.276],[.011,.262],[.009,.238],[0,.213],[-.01,.239],[-.011,.262]],.006);
  for (const x of [-.005,.005]) oval(outfit,0x28272d,[x,.259,back(x,.259)+.0068],[.003,.004,.0012]);
  stroke(outfit,0x79727d,front,[[-.059,.399],[0,.383],[.059,.399]],.004,-.005);
  stroke(outfit,0xc2b4ae,front,[[-.049,.403],[-.029,.34],[.005,.308],[.042,.354],[.052,.404]],.0027,-.009);
  mark(0xc4b9a7,[[-.007,.311],[.006,.312],[.012,.296],[.003,.287],[-.008,.294]],.011);
  // Repeat the wing bones as a small left-chest print below the loose chain.
  mark(bone,[[.049,.313],[.059,.307],[.074,.312],[.083,.318],[.080,.306],[.070,.299],[.075,.298],[.061,.285],[.055,.299],[.045,.305]]);
  mark(plum,[[.059,.305],[.074,.308],[.063,.300]],.005);
  for (const side of [-1,1]) stroke(outfit,0x49434c,front,mirrored([[.124,.093],[.091,.084],[.033,.083]],side),.002,-.003);
}
export function fieldJacket({outfit,front,back}: Torso) {
  const mark = patcher(outfit,front), reverse = patcher(outfit,back,true);
  const base = 0x6c8796, edge = 0x91a4aa, seam = 0x4f6674, poplin = 0xd5cebb;
  mark(poplin,[[-.054,.403],[.047,.408],[.016,.231],[.016,.07],[-.016,.07],[-.023,.249]]);
  for (const side of [-1,1]) {
    mark(base,mirrored([[.034,.409],[.077,.402],[.061,.347],[.031,.369],[.019,.343]],side),.005);
    stroke(outfit,edge,front,mirrored([[.036,.408],[.065,.397],[.059,.35],[.031,.37]],side),.002,-.007);
    mark(seam,mirrored([[.040,.304],[.116,.307],[.115,.228],[.081,.213],[.041,.223]],side));
    sewnPanel(outfit,front,false,mirrored([[.043,.301],[.114,.305],[.113,.232],[.081,.216],[.044,.226]],side),base,seam,.009);
    mark(edge,mirrored([[.04,.307],[.116,.31],[.112,.292],[.082,.285],[.042,.289]],side),.012);
    oval(outfit,0x474b49,[side*.081,.295,front(side*.081,.295)-.014],[.004,.004,.002]);
  }
  for (const y of [.086,.144,.20,.252,.325]) oval(outfit,0xbeb7a5,[.024,y,front(.024,y)-.006],[.004,.004,.002]);
  for (const side of [-1,1]) {
    mark(0x647e88,mirrored([[.038,.401],[.078,.404],[.061,.346],[.030,.369]],side),.008);
    reverse(seam,mirrored([[.058,.306],[.072,.31],[.069,.132],[.061,.112],[.055,.121]],side));
    stroke(outfit,edge,back,mirrored([[.070,.302],[.066,.216],[.063,.140]],side),.0017,.0047);
    stroke(outfit,seam,front,mirrored([[.136,.178],[.102,.139],[.082,.121]],side),.003,-.005);
  }
  reverse(base,[[-.142,.359],[-.118,.394],[-.061,.405],[.060,.405],[.12,.394],[.141,.359],[.137,.33],[0,.298],[-.138,.330]]);
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const x=.024+i*.026;
      stroke(outfit,0x748e99,back,mirrored([[x,.389],[x+.002,.366],[x+.003,.309+i*.005]],side),.0011,.004);
    }
  }
  reverse(seam,[[-.141,.337],[0,.301],[.14,.337],[.139,.326],[0,.29],[-.14,.326]]);
  stroke(outfit,edge,back,[[-.13,.332],[0,.301],[.13,.332]],.0017,.004);
}
export function commuterHoodie({outfit,front,back}: Torso) {
  const mark = patcher(outfit,front), reverse = patcher(outfit,back,true);
  const olive = 0x4c6350, seam = 0x242f29, binding = 0x89937a, canvas = 0xa88652;
  reverse(seam,[[-.09,.395],[-.063,.415],[.064,.415],[.094,.394],[.082,.337],[.015,.287],[-.016,.289],[-.082,.337]]);
  reverse(olive,[[-.087,.398],[-.054,.413],[.055,.413],[.089,.396],[.072,.345],[.011,.30],[-.012,.301],[-.075,.342]],.005);
  stroke(outfit,binding,back,[[0,.409],[.006,.362],[0,.307]],.0018,.006);
  mark(0xebe5d3,[[-.051,.408],[.049,.408],[.015,.352],[-.012,.35]]);
  mark(seam,[[-.005,.351],[.007,.351],[.007,.07],[-.005,.07]],.003);
  stroke(outfit,0xb2b5a3,front,[[0,.075],[0,.208],[0,.353]],.0018,-.0045);
  for (const side of [-1,1]) {
    stroke(outfit,0xc8c6ac,front,mirrored([[.042,.399],[.039,.363],[.046,.329]],side),.002,-.006);
    stroke(outfit,olive,front,mirrored([[.105,.18],[.079,.147],[.059,.135]],side),.004,-.004);
  }
  // Cross-body messenger strap passes from shoulder to opposite hip on both sides.
  const strap: Point[] = [[-.126,.39],[-.100,.398],[.123,.113],[.118,.085]];
  mark(canvas,strap,.009);
  reverse(canvas,strap,.009);
  const buckle = box(outfit,0x333730,[.017,.231,front(.017,.231)-.012],[.038,.017,.006]);
  buckle.rotation.z = .66;
  const bag: Point[] = [[.003,.240],[.105,.213],[.143,.170],[.135,.100],[.105,.079],[-.027,.112],[-.038,.139],[-.029,.206]];
  sewnPanel(outfit,back,true,bag,0x87663f,0x5c4d3a,.038);
  const flap: Point[] = [[-.031,.215],[.006,.237],[.11,.210],[.138,.176],[.117,.144],[-.025,.174]];
  reverse(canvas,flap,.043);
  stroke(outfit,0xd3b583,back,[[-.021,.179],[.007,.172],[.074,.155],[.113,.150],[.132,.177]],.002,.045);
  for(const x of [.003,.084]) {
    const y=.17-x*.25;
    reverse(0x474239,[[x-.007,y+.012],[x+.007,y+.009],[x+.005,y-.020],[x-.009,y-.017]],.045);
    reverse(0xc8b590,[[x-.007,y],[x+.006,y-.003],[x+.005,y-.009],[x-.008,y-.006]],.047);
  }
  for(const side of [-1,1]) stroke(outfit,olive,front,mirrored([[.105,.179],[.114,.12],[.104,.089]],side),.002,-.004);
}

/** Hung from the hip bone so the flannel stays tied when the torso twists. */
export function tiedFlannel(hips: THREE.Group) {
  const positions: number[]=[], colors:number[]=[];
  const columns=64, rows=12;
  const corner = (column: number,row: number) => {
    const a=column/columns*Math.PI*2,t=row/rows,front=(1+Math.cos(a-.29))/2;
    const folds=Math.sin(a*11+t*1.1)*(.004+.005*t);
    const x=(.160+t*.019+folds)*Math.sin(a), z=-(.110+t*.021+folds)*Math.cos(a);
    const hem=-.104+.129*front**2+.014*Math.sin(a*3+.7);
    return [x,THREE.MathUtils.lerp(.078+.011*Math.sin(a),hem,t),z];
  };
  const wine=new THREE.Color(0x844647), navy=new THREE.Color(0x423843), thread=new THREE.Color(0xc39473);
  const tint=new THREE.Color();
  for(let col=0;col<columns;col++) {
    for(let row=0;row<rows;row++) {
      const a=corner(col,row),b=corner(col+1,row),c=corner(col+1,row+1),d=corner(col,row+1);
      positions.push(...a,...b,...c,...a,...c,...d);
      tint.copy(wine).lerp(navy,(col%8<3?.44:0)+(row%6<2?.49:0));
      if(col%16===6 || row===8) tint.lerp(thread,.33);
      for(let i=0;i<6;i++) colors.push(tint.r,tint.g,tint.b);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals(); part(hips,geometry,0xffffff);
  oval(hips,0x784447,[.043,.065,-.112],[.035,.022,.027]).rotation.z=-.35;
  for (const side of [-1,1]) {
    const tail=oval(hips,side<0?0x68414a:0x88494a,[.043+side*.022,.032,-.128],[.014,.049,.015]);
    tail.rotation.z=side*.55; tail.rotation.x=.22;
  }
}

function cuff(group: THREE.Group, y: number, height: number, radius: number, color: number) {
  part(group,new THREE.CylinderGeometry(radius,radius+.0008,height,14,1,true),color,[0,y,0]);
}
export function guestLimb(id: GuestId, group: THREE.Group, kind: CharacterLimb, side: number) {
  const p = editionPalettes[id];
  if (kind === 'forearm') {
    if (id === 'bam-margera') {
      // Following the cylindrical forearm keeps both inked sleeves legible during a grab.
      for (let i = 0; i < 3; i++) {
        const y = -.20 + .13*i, x = side*.019, z = -.025 + i*.001;
        cord(group,0x5b5154,[[x*.25,y+.05,z-.007],[x,y+.10,z],[x*1.33,y,z+.008],[x*.6,y-.028,z-.003],[x*.38,y+.04,z-.005]],.003);
      }
      cuff(group,.34,.095,.028,0x29282e);
      cuff(group,.40,.025,.028,0xb4a89a);
    } else {
      cuff(group,.36,.16,.029,id === 'tony-stock' ? 0xefeadb : blend(p.shirt,0x222a25,.38));
      if (id === 'tony-stock') {
        for (const y of [.18,.245]) oval(group,0x737988,[side*.027,y,0],[.0017,.009,.0035]);
      } else if (side === -1) {
        cuff(group,.455,.06,.027,0x363c39);
        box(group,0x8a978e,[side*.024,.45,-.003],[.012,.052,.022]);
      }
    }
  } else if (kind === 'shin') {
    cuff(group,.40,.10,.054,p.pants);
    if (id === 'bam-margera') cuff(group,.36,.015,.055,0x828080);
    else stroke(group,blend(p.pants,0xa2a4a6,.12),() => -.046,[[side*.015,-.22],[side*.019,.05],[side*.02,.36]],.0015,-.001);
  }
}
export function guestShoes(id: GuestId, group: THREE.Group) {
  const p = editionPalettes[id];
  for (const side of [-1,1]) {
    if (id === 'bam-margera') {
      for (let i = 0; i < 6; i++) {
        for (let row = 0; row < 2; row++) box(group,(i+row)%2 ? 0x3e3d41 : 0xd7cdbb,[side*.053,.024+row*.01,-.066+i*.018],[.004,.01,.018]);
      }
    } else {
      cord(group,id === 'tony-stock' ? 0x59626c : p.accent,[[side*.051,.031,-.09],[side*.053,.041,-.042],
        [side*.053,.029,-.015],[side*.052,.044,.042]],.003);
    }
  }
  box(group,p.accent,[0,.043,.081],[.06,.023,.007]);
}
