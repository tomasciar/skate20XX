import * as THREE from 'three';
import {characterPalette} from '../catalog.ts';
import type {CharacterLookContext} from '../registry.ts';
import {addLocalOuterwear} from './localOuterwear.ts';
import {batchCosmetics} from '../cosmetics.ts';
import {headSurface,surfacePatch,sweptLockGeometry} from '../geometry.ts';
import {addPonytail} from '../hair.ts';

export type ClassicRider='boy'|'girl';

const up=new THREE.Vector3(0,1,0);
const material=(color:number)=>new THREE.MeshStandardMaterial({color});
function mesh(parent:THREE.Object3D,geometry:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0) {
  const object=new THREE.Mesh(geometry,mat);object.position.set(x,y,z);parent.add(object);return object;
}
function box(parent:THREE.Object3D,size:number[],mat:THREE.Material,x=0,y=0,z=0) {
  return mesh(parent,new THREE.BoxGeometry(size[0],size[1],size[2]),mat,x,y,z);
}
function oval(parent:THREE.Object3D,mat:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number) {
  return mesh(parent,new THREE.SphereGeometry(1,12,10),mat,x,y,z).scale.set(sx,sy,sz);
}


/** Local rider model builders, isolated from shared rig assembly. */
export function addClassicLook(context:CharacterLookContext,id:ClassicRider) {
  const group=context.head;
  const releaseOuterwear=addLocalOuterwear(context,id);
  const p=characterPalette(id,'skate'),skin=material(p.skin),hair=material(p.hair),accent=material(p.accent),shell=material(p.helmet);
  const ink=material(0x242932),white=material(0xf4e8cf);
  const faceSurface=(x:number,y:number)=>headSurface(x,y,id);
  const faceMark=(mat:THREE.Material,points:readonly(readonly[number,number])[],offset=0.0012)=>mesh(group,surfacePatch(points,faceSurface,false,offset),mat);
  for(const side of [-1,1]) {
    oval(group,skin,side*0.086,-0.005,0,0.017,0.025,0.015);
    oval(group,material(0xb87863),side*0.098,-0.005,-0.001,0.003,0.013,0.008);
    oval(group,skin,side*.098,-.005,-.007,.003,.005,.003);
    {
      const cx=side*(id==='girl'?.033:.035),cy=id==='girl'?.001:-.002;
      const outline=material(0x73533f),iris=material(id==='girl'?0x49705d:0x70523b);
      // Readable eyelids and sclera matter more than tiny realistic marks at the follow-camera distance.
      const eyeShape=(sx:number,sy:number)=>[[-sx,0],[-sx*.62,sy*.42],[-sx*.12,sy*.55],[sx*.4,sy*.45],[sx,0],[sx*.6,-sy*.38],[0,-sy*.5],[-sx*.6,-sy*.36]].map(([x,y])=>[cx+x!,cy+y!] as const);
      const eyeOval=(mat:THREE.Material,rx:number,ry:number,offset:number,x=cx,y=cy)=>faceMark(mat,Array.from({length:12},(_,i)=>[x+Math.cos(i/12*Math.PI*2)*rx,y+Math.sin(i/12*Math.PI*2)*ry] as const),offset);
      faceMark(outline,eyeShape(.020,.0155),.0014);
      faceMark(white,eyeShape(.017,.0118),.0022);
      // The soft lower lid turns with the cheek; the helmet shadow leaves the iris clear.
      const lid=(x:number,y:number)=>[cx+side*x,cy+y] as const;
      faceMark(material(id==='boy'?0xae8268:0xb38a73),
        [lid(-.008,-.006),lid(.001,-.008),lid(.011,-.0068),lid(.017,-.004),lid(.010,-.0078),lid(0,-.0088)],.00145);
      eyeOval(iris,.006,.0061,.003);
      eyeOval(ink,.0035,.005,.0037);
      eyeOval(white,.0018,.0018,.0042,cx-.0015,cy+.0033);
      const browY=id==='girl'?.020:.015;
      const brow=(x:number,y:number)=>[cx+side*x,browY+y] as const;
      faceMark(hair,[brow(-.017,0),brow(.002,.004),brow(.019,.001),brow(.010,.007),brow(-.002,.009),brow(-.016,.006)],.002);
      if (id==='boy') {
        for (const [x,y] of [[.042,-.021],[.049,-.025],[.055,-.019]])
          eyeOval(material(0xa56b50),.0017,.0015,.0018,side*x!,y!);
      }
    }
  }
  {
    // A continuous bridge and alae join the cheek plane at the outer edges.
    const vertices:number[]=[],indices:number[]=[];
    const rings=[[.023,.009,0],[.010,.012,.002],[-.004,.014,.005],[-.021,.016,.013],
      [-.030,.020,id==='boy'?.019:.015],[-.035,.020,.010],[-.039,.011,0]];
    for(const [i,[y,w,d]] of rings.entries()) {
      for(let j=0;j<=10;j++) {
        const t=j/5-1,x=t*w*(id==='girl'?.9:1);
        const wing=i===5?.0045*Math.sin(t*Math.PI)**2:0;
        vertices.push(x,y,faceSurface(x,y)-.00045-d*(1-t*t)**1.9-wing);
        if(j<10 && i<rings.length-1) {
          const n=i*11+j;indices.push(n,n+1,n+11,n+11,n+1,n+12);
        }
      }
    }
    const nose=new THREE.BufferGeometry();
    nose.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));nose.setIndex(indices);nose.computeVertexNormals();mesh(group,nose,skin);
    const smile=id==='girl'?.026:.021;
    faceMark(material(0x804c42),[[-smile,-.057],[-.009,-.060],[.006,-.059],[smile,-.054],[.016,-.061],[0,-.064],[-.013,-.062]],.0018);
    faceMark(material(0xaf6d5c),[[-.011,-.067],[.011,-.067],[.008,-.069],[-.008,-.069]],.0015);
  }
  {
    const radius=.108, centerY=.031;
    const brimAngle=Math.PI*.544;
    const brimLift=(angle:number,phi:number)=>.027*Math.max(0,Math.cos(angle))**.8*Math.min(1,(phi/brimAngle)**3);
    const shellPoint=(a:number,phi:number,r=radius)=>new THREE.Vector3(r*Math.sin(phi)*Math.sin(a),centerY+r*Math.cos(phi)+brimLift(a,phi),-r*Math.sin(phi)*Math.cos(a));
    const dome=new THREE.SphereGeometry(radius,40,20,0,Math.PI*2,0,brimAngle);
    const shellVertices=dome.getAttribute('position');
    for(let i=0;i<shellVertices.count;i++) {
      const x=shellVertices.getX(i),y=shellVertices.getY(i),z=shellVertices.getZ(i);
      shellVertices.setY(i,y+brimLift(Math.atan2(x,-z),Math.acos(THREE.MathUtils.clamp(y/radius,-1,1))));
    }
    dome.computeVertexNormals();mesh(group,dome,shell,0,centerY,0);
    const rim=Array.from({length:48},(_,i)=>shellPoint(i*Math.PI/24,brimAngle));
    mesh(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim,true),48,.004,6,true),ink);
    // Wrap the shell graphics around the crown so they survive both camera angles.
    function stripe(phi:(a:number)=>number, start:number, end:number, width:number, mat:THREE.Material) {
      const vertices:number[]=[],indices:number[]=[];
      for(let i=0;i<=38;i++) {
        const a=THREE.MathUtils.lerp(start,end,i/38);
        for(const edge of [-1,1]) vertices.push(...shellPoint(a,phi(a)+edge*width,.1087).toArray());
        if(i<38) {const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
      }
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();mesh(group,geo,mat);
    }
    if(id==='girl') {
      stripe(a=>1.16+.20*Math.cos(a),-Math.PI,Math.PI,.095,white);
      stripe(a=>1.29+.20*Math.cos(a),-Math.PI,Math.PI,.027,material(0x534357));
    } else {
      stripe(a=>1.39+.13*Math.cos(a*2+.5),-Math.PI,Math.PI,.062,ink);
      for(const side of [-1,1]) {
        const angle=side*2.52, badge=mesh(group,new THREE.CylinderGeometry(.018,.018,.002,16),white);
        const normal=new THREE.Vector3(Math.sin(1.25)*Math.sin(angle),Math.cos(1.25),-Math.sin(1.25)*Math.cos(angle));
        badge.position.copy(shellPoint(angle,1.25,.109));badge.quaternion.setFromUnitVectors(up,normal);
      }
    }
    // Vents, chin straps, and contrasting rim read from the follow camera too.
    for(const side of [-1,1]) {
      for(const z of [-.35,0,.35]) {
        const normal=new THREE.Vector3(side*.79,.52,z).normalize();
        const angle=Math.atan2(normal.x,-normal.z),p=shellPoint(angle,Math.acos(normal.y),.109);
        const vent=mesh(group,new THREE.SphereGeometry(1,8,6),ink,p.x,p.y,p.z);
        vent.scale.set(.004,.0018,.014);vent.quaternion.setFromUnitVectors(up,normal);
      }
      const strap=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.095,.013,-.01),new THREE.Vector3(side*.075,-.05,-.012),new THREE.Vector3(side*.02,-.096,-.018)]);
      mesh(group,new THREE.TubeGeometry(strap,12,.003,6,false),ink);
    }

    if(id==='girl') {
      addPonytail(group,hair,accent);
      const highlight=material(0x674838);
      for(const side of [-1,1]) {
        mesh(group,sweptLockGeometry([side*.020,-.008,.114],[side*.045,-.085,.165],[side*.012+.014,-.171,.173],.026,.026),highlight);
        mesh(group,sweptLockGeometry([side*.078,.035,-.016],[side*.089,-.017,-.028],[side*.069,-.057,-.020],.018,.016),hair);
      }
    } else {
      for(let i=0;i<6;i++) {
        const x=-.061+i*.024,y=-.047-(i%3)*.004;
        mesh(group,sweptLockGeometry([x,.006,.073],[x+.005,-.021,.086],[x+.007,y,.08],.029,.023),hair);
      }
    }
    const goggles=new THREE.Group();goggles.userData.rideSkin='snowboard';group.add(goggles);
    box(goggles,[0.168,0.053,0.03],ink,0,0.01,-0.086);
    box(goggles,[0.142,0.033,0.009],material(0x71bccc),0,0.014,-0.106);batchCosmetics(goggles);
  }
  // Dispose temporary authoring materials after the assembler has baked vertex colours.
  return ()=>{releaseOuterwear();for(const mat of [skin,hair,accent,shell,ink,white])mat.dispose();};
}

export function addClassicLimb(parent:THREE.Mesh,group:THREE.Group,id:ClassicRider,kind:'upperarm'|'forearm'|'shin',side:number) {
  const p=characterPalette(id,'skate'),accent=material(p.accent),ink=material(0x202633);
  if(kind==='forearm') {
    const {radiusBottom,radiusTop}=parent.geometry.userData;
    const radius=(radiusBottom+radiusTop)/2;
    if (id==='girl') {
      mesh(group,new THREE.CylinderGeometry(.031,.031,.13,14),material(0x573653),0,.22,0);
      for(const y of [.18,.25]) mesh(group,new THREE.CylinderGeometry(.032,.032,.025,14),material(0xf4dfb9),0,y,0);
    } else {
      mesh(group,new THREE.CylinderGeometry(radius+.003,radius+.004,.18,12),ink,0,.31,0);
      box(group,[.013,.15,.032],accent,side*.03,.31,-.005);
    }
  } else if(kind==='shin') {
    box(group,[.023,.11,.009],accent,0,.1,-.049);
    mesh(group,new THREE.CylinderGeometry(.047,.047,.05,10),ink,0,.4,0);
  }
}
export function addClassicShoe(group:THREE.Group,id:ClassicRider) {
  const p=characterPalette(id,'skate'),dark=material(p.shoes),white=material(0xece4cc);
  for(const side of [-1,1])box(group,[0.006,0.016,0.11],white,side*0.054,0.027,-0.015).rotation.x=0.1;
  box(group,[0.07,0.045,0.016],dark,0,0.028,0.081);
 }
