import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {populateDistrict} from '../src/world/environments/districts.ts';
import {populateNewYork,cityEncounters} from '../src/world/environments/newYork.ts';
import {districtAt,DISTRICTS,seededRandom,CHUNK_LENGTH} from '../src/world/planning/generation.ts';
import {makeFlatironBuilding} from '../src/world/props/flatironBuilding.ts';
import {placeScenery} from '../src/world/props/placement.ts';
import {makeCityBuilding,makeCityHydrant,makeCityBin,makeParkingMeter} from '../src/world/props/city.ts';
import {bakeSceneryCollision} from '../src/world/physics/collision.ts';
import {createRamp,RAMP} from '../src/world/ramp.ts';
import {createBoardPlayer} from '../src/player/board.ts';
import {createTrickSystem} from '../src/player/tricks/tricks.ts';
import {steerAlongCourse} from '../scripts/driveCourse.ts';
import type {PlayerIntent} from '../src/player/controller.ts';
import {createWorldAppearance} from '../src/world/rendering/appearance.ts';

const context=new Proxy({},{get:()=>()=>{}});
Object.assign(globalThis,{document:{createElement:()=>({getContext:()=>context})}});

test('downtown starts at 210 m and each selection cycle visits the whole environment catalog',()=>{
  assert.equal(districtAt(0).district,'grove');assert.equal(districtAt(2).district,'grove');
  assert.deepEqual(districtAt(3),{district:'city',start:3,offset:0});
  for(let i=3;i<7;i++)assert.equal(districtAt(i).district,'city');
  const runs:string[]=[];
  for(let i=0;i<1000;i++)if(districtAt(i).offset===0)runs.push(districtAt(i).district);
  for(let i=0;i+DISTRICTS.length<=runs.length;i+=DISTRICTS.length) {
    assert.equal(new Set(runs.slice(i,i+DISTRICTS.length)).size,DISTRICTS.length);
  }
});

test('city frontages face the street, leave sidewalks clear, and keep scenery complexity bounded',()=>{
  for(let index=0;index<20;index++) {
    const root=new THREE.Group(),frontages:{x:number;along:number;width:number}[]=[],materials=new Set<THREE.Material>();
    let props=0,triangles=0,towers=0;
    for(const _ of populateDistrict({district:'city',index,entering:index===0,rng:seededRandom(index*7919+3),plant:(object,x,along,yaw=0)=>{
      props++;
      if(object.userData.frontage) {
        frontages.push({x,along,width:object.userData.width});
        const facing=new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
        assert.ok(facing.x*Math.sign(x)<-0.99);
      }
      if(object.userData.cityKind==='tower')towers++;
      if(Math.abs(x)!==9) {
        const bounds=new THREE.Box3().setFromObject(object).applyMatrix4(new THREE.Matrix4().makeRotationY(yaw));
        assert.ok(Math.min(Math.abs(x+bounds.min.x),Math.abs(x+bounds.max.x))>11.4,'city props must leave the existing sidewalk clear');
      }
      object.position.set(x,0,-along);object.rotation.y=yaw;root.add(object);
      object.traverse(child=>{
        if(child instanceof THREE.Mesh) {
          triangles+=(child.geometry.index?.count ?? child.geometry.getAttribute('position').count)/3;
          materials.add(child.material as THREE.Material);
        }
      });
    }})){void _;}
    assert.equal(frontages.length,5);assert.equal(towers,4);
    for(const a of frontages)for(const b of frontages)if(a!==b && a.x===b.x)assert.ok(Math.abs(a.along-b.along)>(a.width+b.width)/2);
    assert.ok(props>=40 && props<=60);
    assert.ok(triangles<16000,`city render geometry grew to ${triangles} triangles`);
    assert.ok(materials.size<=40,'materials must be shared across windows and buildings');
    assert.ok(bakeSceneryCollision(root)!.indices.length/3<12000,'facade decoration should not inflate collision');
  }
});

test('city buildings and street furniture have solid collision at their visible supporting surfaces',async()=>{
  await RAPIER.init();
  const world=new RAPIER.World({x:0,y:0,z:0}),root=new THREE.Group(),props:THREE.Object3D[]=[];
  for(const style of ['apartment','office','shop','tower'] as const)for(let seed=0;seed<4;seed++)props.push(makeCityBuilding(seededRandom(seed),style));
  props.push(makeCityHydrant(),makeCityBin(),makeParkingMeter());
  props.forEach((prop,index)=>{prop.position.x=index*30;root.add(prop);});
  const baked=bakeSceneryCollision(root)!;world.createCollider(RAPIER.ColliderDesc.trimesh(baked.vertices,baked.indices));world.step();root.updateMatrixWorld(true);
  try {
    for(let i=0;i<props.length;i++) {
      const origin=new THREE.Vector3(i*30,80,0),direction=new THREE.Vector3(0,-1,0);
      const visible=new THREE.Raycaster(origin,direction).intersectObject(props[i]!,true)[0];
      const physical=world.castRay(new RAPIER.Ray(origin,direction),90,true);
      assert.ok(visible && physical);assert.ok(Math.abs(visible.distance-physical.timeOfImpact)<0.002);
      if(props[i]!.userData.frontage!==undefined) {
        const height=new THREE.Box3().setFromObject(props[i]!).max.y;
        assert.ok(height>6 && height<46);
      }
    }
    assert.ok(baked.meshCount<props.reduce((count,prop)=>{prop.traverse(child=>{if(child instanceof THREE.Mesh)count++;});return count;},0),'window and sign decoration should share the solid shell collision');
  } finally {world.free();}
});

test('city glazing has wall clearance and keeps its depth bias in both seasons',()=>{
  const appearance=createWorldAppearance('winter');let windows=0;
  for(const style of ['apartment','office','tower'] as const) {
    const root=makeCityBuilding(seededRandom(42),style);root.updateMatrixWorld(true);
    root.traverse(object=>{
      if(!(object instanceof THREE.Mesh) || object.userData.variantPart!=='window')return;
      windows++;
      const origin=object.getWorldPosition(new THREE.Vector3()),direction=new THREE.Vector3(0,0,-1).applyQuaternion(object.getWorldQuaternion(new THREE.Quaternion()));
      const backing=new THREE.Raycaster(origin,direction,0.001,0.1).intersectObject(root,true).find(hit=>hit.object.userData.collision!==false);
      assert.ok(backing);assert.ok(backing.distance>0.039 && backing.distance<0.051,'windows must sit consistently ahead of their backing wall');
      const source=object.material as THREE.MeshStandardMaterial,winter=appearance.materialFor(source);
      assert.equal(source.polygonOffset,true);assert.ok(source.polygonOffsetUnits<=-2);
      assert.equal(winter.polygonOffset,true);assert.equal(winter.polygonOffsetUnits,source.polygonOffsetUnits);
    });
  }
  assert.ok(windows>100,'check glazing on both street frontages and skyline towers');
});

test('the city downhill line remains rideable in both skate and snowboard modes',async()=>{
  await RAPIER.init();
  const dt=1/120,idle:PlayerIntent={grabModifier:false,grabDX:0,grabDY:0,push:0,steer:0,crouch:false,crouchHold:0,
    wantOllie:false,olliePower:0,reset:false,flickDX:0,flickDY:0,flickReady:false};
  for(const mode of ['skate','snowboard'] as const) {
    const world=new RAPIER.World({x:0,y:-18,z:0});world.timestep=dt;
    const scene=new THREE.Scene(),ramp=createRamp(scene,world,{mode,startPlatform:false}),player=createBoardPlayer(scene,world,ramp,mode),tricks=createTrickSystem();
    try {
      player.body.setTranslation(ramp.anchor.clone().addScaledVector(ramp.forward,195).addScaledVector(ramp.surfaceNormal,0.2),true);
      player.body.setLinvel(ramp.forward.clone().multiplyScalar(45),true);world.step();player.sync(false);
      let passed=false,inCity=false;
      for(let i=0;i<1200;i++) {
        player.update(dt,{...idle,steer:steerAlongCourse(player,ramp)},tricks.state);
        world.step();player.sync(false);ramp.prepareNextChunk(1);
        const along=ramp.distance+player.position.clone().sub(ramp.anchor).dot(ramp.forward);
        assert.equal(player.crashed,false,`${mode}: ${player.crashCause} at ${along.toFixed(1)} m`);
        if(districtAt(Math.floor(along/CHUNK_LENGTH)).district==='city')inCity=true;
        if(along>500){passed=true;break;}
      }
      assert.ok(inCity && passed,`${mode} must ride through the complete opening city section`);
      const maxChunks=RAMP.chunksBehind+1+RAMP.chunksAhead+RAMP.prepareLead+3;
      let staticColliders=0;world.colliders.forEach(c=>{if(c.parent()?.isFixed())staticColliders++;});
      assert.ok(staticColliders<=maxChunks,'the city must keep a bounded static collision window');
      assert.ok(world.colliders.len()<=maxChunks*7+1,'movable cones must remain bounded with their owner chunks');
    } finally {world.free();}
  }
});

test('New York landmarks leave the sidewalk and reserved skate lines clear across the block cycle',()=>{
  const landmarks=new Set(['nyc-metro-cinema','nyc-produce-market','nyc-handball-court','nyc-clock-tower','nyc-cast-iron-loft','nyc-newsstand']);
  const seen=new Set<string>(),atlasMaterials=new Set<THREE.Material>();
  for(let index=0;index<12;index++) {
    const feature=cityEncounters(index,[])[0]!;
    const root=new THREE.Group();
    const exclusions=index%8===0?[{minX:-60,maxX:60,start:44.5,end:51.5}]:[];
    for(const _ of populateNewYork({district:'city',index,entering:index===0,rng:seededRandom(index*7919+3),exclusions,plant:(object,x,along,yaw=0)=>{
      object.position.set(x,0,-along);object.rotation.y=yaw;root.add(object);
      if(!landmarks.has(object.name))return;
      seen.add(object.name);
      const bounds=new THREE.Box3().setFromObject(object);
      assert.ok(bounds.min.x>11.6 || bounds.max.x< -11.6,object.name+' obstructs a sidewalk');
      const crossesFeature=bounds.min.x<feature.x+feature.width/2 && bounds.max.x>feature.x-feature.width/2 &&
        -bounds.max.z<feature.along+feature.length/2 && -bounds.min.z>feature.along-feature.length/2;
      assert.ok(!crossesFeature,object.name+' obstructs a skate line');
      object.traverse(child=>{
        if(child instanceof THREE.Mesh && child.material.map)atlasMaterials.add(child.material);
      });
    }})){void _;}
    let triangles=0;
    root.traverse(object=>{if(object instanceof THREE.Mesh)triangles+=(object.geometry.index?.count??object.geometry.attributes.position.count)/3;});
    assert.ok(triangles<11000,`NYC street scenery exceeds its per-block triangle budget at ${index}`);
  }
  assert.deepEqual(seen,landmarks);
  assert.equal(atlasMaterials.size,1,'the landmark elevations and street lettering must share one material');
});

test('23rd Street frames the approach after the train and keeps both skate lines clear',()=>{
  const landmarks=new Set(['nyc-flatiron-building','nyc-flatiron-north-plaza','nyc-fifth-avenue-clock','madison-square-park','seward-monument']);
  const seen=new Map<string,THREE.Box3>();
  for(const index of [0,1,12,13]) {
    const skate=cityEncounters(index,[])[0]!;
    const start=index*CHUNK_LENGTH;
    const exclusions=index===0?[{minX:-60,maxX:60,start:44.5,end:51.5}]:[];
    for(const _ of populateNewYork({district:'city',index,entering:index===0,rng:seededRandom(index+37),exclusions,
      plant:(object,x,along,yaw=0)=>{
        if(!landmarks.has(object.name))return;
        assert.ok(!seen.has(object.name),'the landmark must only appear on the opening blocks');
        object.position.set(x,0,-(start+along));object.rotation.y=yaw;
        const bounds=new THREE.Box3().setFromObject(object,true);seen.set(object.name,bounds);
        assert.ok(bounds.min.x>11.6 || bounds.max.x< -11.6,'leave the through sidewalk open');
        assert.ok(bounds.max.x<skate.x-skate.width/2 || bounds.min.x>skate.x+skate.width/2 ||
          -bounds.min.z<start+skate.along-skate.length/2 || -bounds.max.z>start+skate.along+skate.length/2);
      }})){void _;}
  }
  assert.equal(seen.size,landmarks.size);
  const building=seen.get('nyc-flatiron-building')!,park=seen.get('madison-square-park')!;
  assert.ok(building.max.x<0 && park.min.x>0 && park.max.z< -51.5);
  assert.ok(seen.get('nyc-flatiron-north-plaza')!.max.z>building.max.z,'the plaza faces the prow on approach');
  const statue=seen.get('seward-monument')!.getCenter(new THREE.Vector3());
  assert.ok(statue.x>park.min.x && statue.x<park.max.x && statue.z>park.min.z && statue.z<park.max.z);
});

test('the Flatiron foundation follows the triangular lot after scenery scaling',()=>{
  const building=makeFlatironBuilding();building.scale.set(.91,1,.97);
  const root=placeScenery(building,0,0,0,0,0,0,0,()=>0);
  root.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  const hit=(x:number,z:number)=>{
    ray.ray.origin.copy(root.localToWorld(new THREE.Vector3(x*building.scale.x,.04,z*building.scale.z)));
    return ray.intersectObjects(root.children.filter(child=>child!==building)).length>0;
  };
  assert.ok(hit(-7,10),'the curb reaches the narrow end of the lot');
  assert.ok(hit(6,-12),'the wide end supports the building');
  assert.ok(!hit(5,9),'the open side of the Broadway diagonal is clear');
});

test('the New York opening drops to the avenue and passes under the elevated train in both riding modes',async()=>{
  await RAPIER.init();
  const dt=1/120;
  const intent:PlayerIntent={grabModifier:false,grabDX:0,grabDY:0,push:1,steer:0,crouch:false,crouchHold:0,
    wantOllie:false,olliePower:0,reset:false,flickDX:0,flickDY:0,flickReady:false};
  for(const mode of ['skate','snowboard'] as const) {
    const world=new RAPIER.World({x:0,y:-18,z:0});world.timestep=dt;
    const scene=new THREE.Scene(),ramp=createRamp(scene,world,{mode,course:'nyc'});
    const player=createBoardPlayer(scene,world,ramp,mode),tricks=createTrickSystem();
    try {
      world.step();const initial=ramp.spawn.clone(),resets=player.resetCount;
      // The bridge has physical rails overhead, with space for a jump on the road below.
      const road=ramp.anchor.clone().addScaledVector(ramp.forward,48);
      const ceiling=world.castRay(new RAPIER.Ray(road.add(new THREE.Vector3(0,1,0)),{x:0,y:1,z:0}),18,true);
      assert.ok(ceiling && ceiling.timeOfImpact>8 && ceiling.timeOfImpact<14,'the avenue passes under a solid viaduct');
      let along=0;
      for(let frame=0;frame<2600 && along<150;frame++) {
        ramp.stepProps!(dt);player.update(dt,intent,tricks.state);world.step();player.sync(false);
        along=ramp.distance+player.position.clone().sub(ramp.anchor).dot(ramp.forward);
        assert.equal(player.crashed,false,`${mode} ${player.crashCause} at ${along}`);
      }
      assert.ok(along>=150);assert.equal(player.resetCount,resets);
      ramp.scroll(350);player.reset(ramp.spawn);world.step();
      assert.equal(ramp.distance,0);assert.ok(ramp.spawn.distanceTo(initial)<1e-8);
    } finally {world.free();}
  }
});

test('the elevated train crosses the avenue with moving roofs and a stationary track bed',async()=>{
  await RAPIER.init();
  const dt=1/60,world=new RAPIER.World({x:0,y:-18,z:0});world.timestep=dt;
  const ramp=createRamp(new THREE.Scene(),world,{course:'nyc'});
  try {
    const train=ramp.mesh.getObjectsByProperty('name','nyc-el-train')
      .find(crossing=>crossing.getWorldPosition(new THREE.Vector3()).distanceTo(ramp.spawn)<CHUNK_LENGTH);
    assert.ok(train,'the opening crossing streams a train');
    const cars=train.getObjectsByProperty('name','nyc-el-car');
    assert.equal(cars.length,3);
    const initial=cars.map(car=>car.position.x);
    const origin=train.localToWorld(new THREE.Vector3(0,20,0)),down=new THREE.Vector3(0,-1,0);
    const roofRay=new RAPIER.Ray(origin,down),view=new THREE.Raycaster(origin,down,0,40);
    world.step();
    const deck=world.castRay(roofRay,40,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    assert.ok(deck,'the crossing has a fixed deck');
    const below=origin.clone().addScaledVector(down,deck.timeOfImpact+4);
    const underside=new THREE.Raycaster(below,new THREE.Vector3(0,1,0),0,7);
    const girder=underside.intersectObject(ramp.mesh,true)[0];assert.ok(girder);
    let passes=0,roofHits=0,clearTrack=0;
    for(let frame=0;frame<60*40 && passes<2;frame++) {
      const previous=cars[0]!.position.x;
      ramp.stepProps!(dt);world.step();ramp.syncProps!();ramp.renderProps!(1);
      const at=cars[0]!.position.x;
      if(Math.abs(previous)<25 || Math.abs(at)<25)assert.ok(Math.abs(at-previous)<1,'a car cannot teleport through the exposed span');
      if(previous<0 && at>=0 && Math.abs(at-previous)<1)passes++;
      if(frame%6!==0)continue;
      train.updateWorldMatrix(true,true);
      const roof=view.intersectObjects(cars.filter(car=>car.visible),true)[0];
      const hit=world.castRay(roofRay,40,true);
      assert.ok(hit);
      if(roof) {
        assert.ok(hit.collider.parent()?.isKinematic(),'the carriage over the avenue has a moving roof collider');
        assert.ok(Math.abs(roof.distance-hit.timeOfImpact)<.15,'the collider follows the rendered roof');
        assert.ok(hit.timeOfImpact<deck.timeOfImpact-2,'carriages must stay out of the fixed bridge collider');
        roofHits++;
      } else {
        assert.ok(Math.abs(hit.timeOfImpact-deck.timeOfImpact)<.02,'the tracks clear once a carriage passes');
        clearTrack++;
      }
    }
    assert.ok(passes>=2 && roofHits>0 && clearTrack>0,'the same carriage makes repeated visible passes');
    const after=underside.intersectObject(ramp.mesh,true)[0];assert.ok(after);
    assert.equal(after.object,girder.object);assert.equal(after.distance,girder.distance,'the girder stays in place as trains pass');
    const settled=cars.map(car=>car.position.x);
    for(let frame=0;frame<12;frame++)ramp.renderProps!(1);
    assert.deepEqual(cars.map(car=>car.position.x),settled,'redrawing a paused scene must not advance the train');
    const carriage=cars[0] as THREE.Mesh,summer=carriage.material;
    ramp.setMode('snowboard');assert.notEqual(carriage.material,summer);
    assert.deepEqual(cars.map(car=>car.position.x),settled,'changing season preserves the current pass');
    ramp.setMode('skate');assert.equal(carriage.material,summer);
    ramp.reset();ramp.renderProps!(1);
    assert.deepEqual(cars.map(car=>car.position.x),initial,'restart restores the opening pass');
    const before=cars.map(car=>car.getWorldPosition(new THREE.Vector3()));
    const delta=ramp.scroll(CHUNK_LENGTH);ramp.renderProps!(1);
    cars.forEach((car,i)=>assert.ok(car.getWorldPosition(new THREE.Vector3()).distanceTo(before[i]!.add(delta))<.002,'rebasing keeps the train on its tracks'));

    const carTop=carriage.getWorldPosition(new THREE.Vector3());carTop.y+=4;
    world.step();
    const rebasedRoof=world.castRay(new RAPIER.Ray(carTop,down),4,true);
    assert.ok(rebasedRoof?.collider.parent()?.isKinematic(),'the rebased collider stays with its carriage');

    ramp.scroll((RAMP.chunksBehind+1)*CHUNK_LENGTH);ramp.flushDeferredDestroy(Infinity);
    assert.equal(ramp.mesh.getObjectById(train.id),undefined,'the opening crossing retired');
    let bodies=0;world.bodies.forEach(body=>{if(body.isKinematic())bodies++;});
    assert.equal(bodies,ramp.mesh.getObjectsByProperty('name','nyc-el-car').length,'retired carriages must release their physics bodies');
  } finally {world.free();}
});
