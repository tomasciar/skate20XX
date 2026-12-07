import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {EL_CAR,elCarX} from '../props/newYorkTransit.ts';
import type {createWorldAppearance} from '../rendering/appearance.ts';

/** Riders can hit the moving sides and land on the roof. The fixed viaduct has its own collider. */
export function createElTrain(world:RAPIER.World,train:THREE.Group,index:number,appearance:ReturnType<typeof createWorldAppearance>,time:number) {
  const frame=new THREE.Matrix4(),point=new THREE.Vector3(),rotation=new THREE.Quaternion();
  train.getWorldQuaternion(rotation);
  const cars=train.children.map(object=>{
    const mesh=object as THREE.Mesh;
    appearance.bind(mesh,mesh.material as THREE.Material);
    const body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setRotation(rotation));
    world.createCollider(RAPIER.ColliderDesc.cuboid(EL_CAR.length/2,(EL_CAR.top-EL_CAR.bottom)/2,EL_CAR.width/2)
      .setFriction(.65).setRestitution(0),body);
    return {mesh,body,x:0};
  });
  let lastTime=time;

  function step(elapsed:number,snap=false) {
    for(let i=0;i<cars.length;i++) {
      const car=cars[i]!,x=elCarX(elapsed,index,i);
      const wasActive=car.body.isEnabled(),active=x<=EL_CAR.portal;
      if(active!==wasActive)car.body.setEnabled(active);
      if(active) {
        point.set(x,car.mesh.position.y,0).applyMatrix4(frame);
        // Reset both poses when a car re-enters under cover, avoiding a kinematic sweep across the street.
        if(snap || !wasActive || x<car.x || elapsed-lastTime>=EL_CAR.circuit/EL_CAR.speed) {
          car.body.setTranslation(point,false);
        }
        car.body.setNextKinematicTranslation(point);
      }
      car.x=x;
    }
    lastTime=elapsed;
  }

  function render(elapsed:number) {
    for(let i=0;i<cars.length;i++) {
      const car=cars[i]!.mesh,x=elCarX(elapsed,index,i);
      car.visible=x<=EL_CAR.portal;
      car.position.x=Math.min(x,EL_CAR.portal);
      car.updateMatrix();
    }
  }

  function relocate(elapsed:number) {
    // Chunk transforms are frozen between rebases. Refresh descendants even with unchanged local matrices.
    train.updateWorldMatrix(true,true,true);
    frame.copy(train.matrixWorld);
    step(elapsed,true);
  }

  relocate(time);
  render(time);
  return {step,render,relocate,dispose(){for(const car of cars)world.removeRigidBody(car.body);}};
}
export type ElTrain=ReturnType<typeof createElTrain>;
