import * as THREE from 'three';
import type {CharacterLookContext} from '../registry.ts';
import {surfacePatch} from '../geometry.ts';
import type {ClassicRider} from './localRiders.ts';

type Point = readonly [number, number];

/** Screen prints and cut panels follow the jacket even when the torso twists. */
export function addLocalOuterwear({outfit, front, back}: CharacterLookContext, id: ClassicRider) {
  const colors = new Map<number, THREE.MeshStandardMaterial>();
  function paint(color: number) {
    let result = colors.get(color);
    if (!result) {
      result = new THREE.MeshStandardMaterial({color});
      colors.set(color,result);
    }
    return result;
  }
  function mark(color: number, points: readonly Point[], reverse = false, offset = .004) {
    outfit.add(new THREE.Mesh(surfacePatch(points,reverse ? back : front,reverse,offset),paint(color)));
  }
  function seam(color: number, points: readonly Point[], radius: number, reverse = false, offset = .006) {
    const surface = reverse ? back : front;
    const curve = new THREE.CatmullRomCurve3(points.map(([x,y]) => new THREE.Vector3(x,y,surface(x,y)+(reverse ? offset : -offset))));
    outfit.add(new THREE.Mesh(new THREE.TubeGeometry(curve,points.length*3,radius,5,false),paint(color)));
  }
  const reflect = (points: readonly Point[], side: number): Point[] => points.map(([x,y]) => [x*side,y]);
  const cream = 0xf4dfb9;
  if (id === 'boy') {
    const shadow = 0x274749, lining = 0xadac8b, rust = 0xee814c;
    // Canvas work vest over a sweatshirt. The hood projects beyond the back at the collar.
    const hood = new THREE.Mesh(new THREE.TorusGeometry(.062,.022,8,24,Math.PI*1.80),paint(shadow));
    hood.rotation.set(Math.PI/2,0,.30); hood.position.set(0,.396,.030); outfit.add(hood);
    mark(shadow,[[-.074,.399],[-.044,.411],[.044,.411],[.075,.398],[.064,.344],[.027,.313],[-.026,.312],[-.065,.349]],true);
    seam(lining,[[0,.404],[.004,.363],[0,.326]],.002,true);
    for (const side of [-1,1]) {
      seam(shadow,reflect([[.105,.392],[.096,.337],[.105,.299],[.142,.281]],side),.004);
      mark(shadow,reflect([[.025,.174],[.097,.187],[.109,.120],[.080,.10],[.027,.112]],side));
      seam(lining,reflect([[.036,.158],[.085,.171]],side),.002);
      mark(cream,reflect([[.023,.396],[.052,.41],[.078,.394],[.060,.369]],side));
    }
    seam(shadow,[[0,.40],[0,.241],[0,.071]],.0045);
    seam(lining,[[.004,.391],[.004,.236],[.004,.077]],.0015);
    mark(rust,[[.036,.304],[.092,.31],[.091,.279],[.035,.274]]);
    mark(cream,[[.045,.289],[.057,.299],[.066,.296],[.079,.30],[.069,.287],[.058,.288],[.048,.282]],false,.006);
    // A diving kestrel in two inks against a halftone-style setting sun.
    const sun: Point[] = Array.from({length:24},(_,i) => [.006+Math.cos(i*Math.PI/12)*.061,.228+Math.sin(i*Math.PI/12)*.061]);
    mark(rust,sun,true);
    for (const y of [.204,.188]) mark(0x286c68,[[-.051,y],[.063,y],[.063,y-.003],[-.051,y-.003]],true,.005);
    mark(cream,[[-.106,.302],[-.062,.279],[-.015,.276],[.017,.25],[.038,.257],[.058,.254],[.072,.24],[.054,.242],
      [.046,.233],[.019,.223],[-.022,.186],[-.069,.164],[-.043,.194],[-.074,.181],[-.047,.204],[-.083,.196],
      [-.018,.238],[-.055,.246],[-.078,.261],[-.052,.256],[-.089,.278],[-.056,.267]],true,.007);
    mark(shadow,[[-.059,.266],[-.015,.26],[.02,.24],[-.002,.244]],true,.009);
  } else {
    // Raglan racing jacket, with the screen-printed numeral repeated on the chest.
    const plum = 0x573653, salmon = 0xe48e84, aqua = 0x79ccc2;
    for (const reverse of [false,true]) {
      for (const side of [-1,1]) {
        const panel = reflect([[.040,.408],[.095,.401],[.14,.386],[.14,.327],[.113,.336],[.081,.37]],side);
        mark(plum,panel,reverse);
        seam(cream,reflect([[.048,.405],[.088,.368],[.111,.345],[.139,.333]],side),.003,reverse);
      }
      mark(plum,[[-.118,.084],[.118,.084],[.11,.062],[-.109,.062]],reverse);
      seam(salmon,[[-.109,.076],[0,.075],[.109,.076]],.0017,reverse);
    }
    mark(cream,[[-.059,.405],[-.034,.416],[.034,.416],[.059,.405],[.032,.385],[-.029,.385]]);
    seam(plum,[[0,.387],[0,.275],[0,.074]],.0035);
    for (const side of [-1,1]) seam(cream,reflect([[.097,.19],[.074,.168],[.047,.139]],side),.003);
    const numeral: Point[] = [[-.065,.310],[.083,.310],[.08,.285],[.053,.27],[.006,.172],[-.037,.172],[.023,.271],[-.028,.271],[-.036,.258],[-.072,.258]];
    mark(plum,numeral.map(([x,y]) => [x+.007,y-.006]),true);
    mark(cream,numeral,true,.007);
    mark(aqua,[[.005,.306],[.076,.306],[.075,.299],[-.005,.299]],true,.009);
    mark(cream,numeral.map(([x,y]) => [.060+x*.34,.285+(y-.23)*.34]),false,.005);
  }
  return () => { for (const material of colors.values()) material.dispose(); };
}
