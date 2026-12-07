import * as THREE from 'three';
import {surfacePatch} from '../geometry.ts';

export type Point = readonly [number, number];
export type Point3 = readonly [number, number, number];
export type Surface = (x: number, y: number) => number;

// Palette materials only supply colours during baking. The game renders the finished
// attachment with its single shared vertex-colour material.
const paints = new Map<number, THREE.MeshStandardMaterial>();
export function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: number, position: Point3 = [0, 0, 0]) {
  let paint = paints.get(color);
  if (!paint) {
    paint = new THREE.MeshStandardMaterial({color});
    paints.set(color, paint);
  }
  const item = new THREE.Mesh(geometry, paint);
  item.position.set(...position);
  parent.add(item);
  return item;
}
export function oval(parent: THREE.Object3D, color: number, position: Point3, scale: Point3) {
  const item = part(parent, new THREE.SphereGeometry(1, 12, 8), color, position);
  item.scale.set(...scale);
  return item;
}
export function box(parent: THREE.Object3D, color: number, position: Point3, size: Point3) {
  return part(parent, new THREE.BoxGeometry(...size), color, position);
}
export function cord(parent: THREE.Object3D, color: number, points: readonly Point3[], thickness: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return part(parent, new THREE.TubeGeometry(curve, (points.length - 1) * 3, thickness, 5, false), color);
}
export function patcher(parent: THREE.Object3D, surface: Surface, back = false) {
  return (color: number, points: readonly Point[], depth = .003, divisions = 2) =>
    part(parent, surfacePatch(points, surface, back, depth, divisions), color);
}
export function stroke(parent: THREE.Object3D, color: number, surface: Surface, points: readonly Point[], radius: number, offset: number) {
  cord(parent, color, points.map(([x,y]) => [x, y, surface(x,y) + offset]), radius);
}
export function blend(color: number, target: number, fraction: number) {
  return new THREE.Color(color).lerp(new THREE.Color(target), fraction).getHex();
}

/** A stitched cloth piece with a shallow gusset. The edge joins the torso so the
 * chamfer and pocket depth still read when the rider turns sideways. */
export function sewnPanel(parent: THREE.Object3D, surface: Surface, back: boolean, outline: readonly Point[],
  color: number, edge: number, thickness: number) {
  const direction = back ? 1 : -1;
  const middleX = outline.reduce((sum,p) => sum+p[0],0)/outline.length;
  const middleY = outline.reduce((sum,p) => sum+p[1],0)/outline.length;
  const face = outline.map(([x,y]) => [x+(middleX-x)*.055,y+(middleY-y)*.048] as const);
  patcher(parent,surface,back)(color,face,thickness,2);
  const area = outline.reduce((sum,[x,y],i) => {
    const next=outline[(i+1)%outline.length]!;
    return sum+x*next[1]-next[0]*y;
  },0);
  const outward = (area>0) === back;
  const points: number[] = [];
  const corner = ([x,y]: Point,rise: number) => [x,y,surface(x,y)+direction*rise];
  for (let i=0;i<outline.length;i++) {
    const j=(i+1)%outline.length;
    const a=corner(outline[i]!, .001),b=corner(outline[j]!, .001),c=corner(face[j]!,thickness),d=corner(face[i]!,thickness);
    if (outward) points.push(...a,...b,...c,...a,...c,...d);
    else points.push(...a,...c,...b,...a,...d,...c);
  }
  const rim=new THREE.BufferGeometry();
  rim.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  rim.computeVertexNormals();
  part(parent,rim,edge);
}
