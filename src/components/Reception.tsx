import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import DashedZone from './DashedZone';

export default function Reception({ position }: { position: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const updateReception = useGameStore((state) => state.updateReception);
  const receptionProgress = useGameStore((state) => state.receptionProgress);

  // Zone is slightly above the desk in top-down view (closer to 0 on Z axis)
  const zonePos = new THREE.Vector3(position[0], 0, position[2] - 3);

  useFrame((state, delta) => {
    const distance = playerPosition.distanceTo(zonePos);
    if (distance < 1.5) {
      updateReception(delta * 30); // 30% per second
    } else if (receptionProgress > 0) {
      useGameStore.setState({ receptionProgress: 0 });
    }
  });

  return (
    <group position={position} ref={groupRef}>
      {/* Desk */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, 1, 1]} />
        <meshStandardMaterial color="#ea580c" />
      </mesh>
      
      {/* Zone */}
      <DashedZone width={2} height={2} color="#3b82f6" position={[0, 0.05, -3]} />

      {/* Progress Bar */}
      {receptionProgress > 0 && (
        <Html position={[0, 2, -3]} center className="pointer-events-none">
          <div className="w-24 h-3 bg-gray-800 rounded-full overflow-hidden border border-gray-600">
            <div className="h-full bg-blue-500" style={{ width: `${receptionProgress}%` }} />
          </div>
        </Html>
      )}
    </group>
  );
}
