import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import DashedZone from './DashedZone';

export default function StorageZone({ position }: { position: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const carriedType = useGameStore((state) => state.carriedType);
  const carriedAmount = useGameStore((state) => state.carriedAmount);
  const removeCarriedResource = useGameStore((state) => state.removeCarriedResource);
  const addFlyingResource = useGameStore((state) => state.addFlyingResource);

  const lastTransferTime = useRef(0);

  const INTERACT_DISTANCE = 2;
  const zonePos = new THREE.Vector3(position[0], 0, position[2] + 2);

  useFrame((state) => {
    if (!groupRef.current) return;

    const distance = playerPosition.distanceTo(zonePos);

    if (distance < INTERACT_DISTANCE && carriedType && carriedAmount > 0) {
      if (state.clock.elapsedTime - lastTransferTime.current >= 0.1) {
        removeCarriedResource(1);
        addFlyingResource(carriedType, 'player', [position[0], 1, position[2]], { type: 'ADD_TO_GLOBAL_STORAGE', resourceType: carriedType, amount: 1 });
        lastTransferTime.current = state.clock.elapsedTime;
      }
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Storage Visual */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[2, 1, 2]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      
      {/* Zone Visual */}
      <DashedZone width={2} height={2} color="#3b82f6" position={[0, 0.05, 2]} />

      <Html position={[0, 2, 0]} center>
        <div className="bg-blue-900/80 text-white px-2 py-1 rounded text-sm font-bold border border-blue-500">
          STORAGE
        </div>
      </Html>
    </group>
  );
}
