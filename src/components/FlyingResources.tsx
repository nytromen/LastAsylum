import { useFrame } from '@react-three/fiber';
import { useGameStore, FlyingResource as FlyingResourceType } from '../store/gameStore';
import * as THREE from 'three';
import { useRef, useState } from 'react';

const SPEED = 15; // units per second

function FlyingResourceItem({ fr }: { fr: FlyingResourceType }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const removeFlyingResource = useGameStore((state) => state.removeFlyingResource);
  const executeFlyingAction = useGameStore((state) => state.executeFlyingAction);
  
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const start = fr.start === 'player' ? playerPosition.clone().add(new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(...fr.start);
    const end = fr.end === 'player' ? playerPosition.clone().add(new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(...fr.end);
    
    const distance = start.distanceTo(end);
    
    if (distance < 0.1) {
      progressRef.current = 1;
    } else {
      progressRef.current += (SPEED * delta) / distance;
    }

    const t = Math.min(1, Math.max(0, progressRef.current));
    
    // Quadratic Bezier curve for arc
    const midX = (start.x + end.x) / 2;
    const midZ = (start.z + end.z) / 2;
    const midY = Math.max(start.y, end.y) + 4; // Higher arc height
    const controlPoint = new THREE.Vector3(midX, midY, midZ);

    const currentPos = new THREE.Vector3();
    currentPos.x = Math.pow(1 - t, 2) * start.x + 2 * (1 - t) * t * controlPoint.x + Math.pow(t, 2) * end.x;
    currentPos.y = Math.pow(1 - t, 2) * start.y + 2 * (1 - t) * t * controlPoint.y + Math.pow(t, 2) * end.y;
    currentPos.z = Math.pow(1 - t, 2) * start.z + 2 * (1 - t) * t * controlPoint.z + Math.pow(t, 2) * end.z;

    meshRef.current.position.copy(currentPos);

    if (progressRef.current >= 1) {
      executeFlyingAction(fr.action);
      removeFlyingResource(fr.id);
    }
  });

  return (
    <mesh ref={meshRef} position={fr.start === 'player' ? playerPosition.clone().add(new THREE.Vector3(0, 1, 0)) : new THREE.Vector3(...fr.start)}>
      {fr.type === 'coins' && <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} />}
      {fr.type === 'plants' && <boxGeometry args={[0.3, 0.1, 0.3]} />}
      {fr.type === 'potions' && <cylinderGeometry args={[0.1, 0.15, 0.2, 8]} />}
      {fr.type === 'water' && <sphereGeometry args={[0.15, 16, 16]} />}
      
      <meshStandardMaterial color={
        fr.type === 'coins' ? '#eab308' : 
        fr.type === 'plants' ? '#22c55e' : 
        fr.type === 'potions' ? '#a855f7' :
        '#3b82f6'
      } />
    </mesh>
  );
}

export default function FlyingResources() {
  const flyingResources = useGameStore((state) => state.flyingResources);

  return (
    <group>
      {flyingResources.map((fr) => (
        <FlyingResourceItem key={fr.id} fr={fr} />
      ))}
    </group>
  );
}
