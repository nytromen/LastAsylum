import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore, ResourceType } from '../store/gameStore';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import DashedZone from './DashedZone';

export default function ResourceNode({ position, type, color, icon }: { position: [number, number, number], type: ResourceType, color: string, icon: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const carriedType = useGameStore((state) => state.carriedType);
  const carriedAmount = useGameStore((state) => state.carriedAmount);
  const addFlyingResource = useGameStore((state) => state.addFlyingResource);
  const addFloatingText = useGameStore((state) => state.addFloatingText);

  const [progress, setProgress] = useState(0);
  const INTERACT_DISTANCE = 1.5;
  const GATHER_SPEED = 50; // percent per second

  // Interaction zone (front)
  const interactZonePos = new THREE.Vector3(position[0], 0, position[2] + 2);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const distance = playerPosition.distanceTo(interactZonePos);

    if (distance < INTERACT_DISTANCE) {
      const spaceLeft = useGameStore.getState().maxCarry - carriedAmount;
      
      if (spaceLeft > 0 && (carriedType === type || carriedType === null)) {
        const next = progress + GATHER_SPEED * delta;
        if (next >= 100) {
          setProgress(0);
          addFlyingResource(type, [position[0], 1.5, position[2]], 'player', { type: 'ADD_TO_PLAYER', resourceType: type, amount: 1 });
        } else {
          setProgress(next);
        }
      } else if (spaceLeft === 0) {
        if (progress !== 0) setProgress(0);
        if (Math.random() < 0.05) {
          addFloatingText('Inventory Full!', [position[0], position[1] + 2, position[2]], '#ef4444');
        }
      }
    } else {
      if (progress !== 0) setProgress(0);
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Interaction Zone */}
      <DashedZone width={1.5} height={1.5} color={color} position={[0, 0.05, 2]} />

      {/* Resource Model */}
      <mesh position={[0, 1, 0]} castShadow>
        {type === 'water' ? (
          <cylinderGeometry args={[0.8, 0.8, 2, 16]} />
        ) : (
          <cylinderGeometry args={[0.5, 0.5, 2, 8]} />
        )}
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Progress Bar */}
      {progress > 0 && (
        <Html position={[0, 2.5, 0]} center className="pointer-events-none">
          <div className="bg-gray-900/80 p-2 rounded-lg border shadow-lg w-24" style={{ borderColor: color }}>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full transition-all duration-75"
                style={{ width: `${progress}%`, backgroundColor: color }}
              />
            </div>
          </div>
        </Html>
      )}

      {/* Icon */}
      <Html position={[0, 1, 0]} center className="pointer-events-none">
        <div className="text-4xl drop-shadow-md">{icon}</div>
      </Html>
    </group>
  );
}
