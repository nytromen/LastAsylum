import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';

export default function Player() {
  const groupRef = useRef<THREE.Group>(null);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const playerTarget = useGameStore((state) => state.playerTarget);
  const setPlayerPosition = useGameStore((state) => state.setPlayerPosition);
  const carriedType = useGameStore((state) => state.carriedType);
  const carriedAmount = useGameStore((state) => state.carriedAmount);

  const speed = 6;

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (playerTarget) {
      const currentPos = groupRef.current.position;
      const targetPos = new THREE.Vector3(playerTarget.x, currentPos.y, playerTarget.z);
      
      const distance = currentPos.distanceTo(targetPos);
      
      if (distance > 0.1) {
        const direction = targetPos.clone().sub(currentPos).normalize();
        currentPos.add(direction.multiplyScalar(speed * delta));
        
        // Look at target
        groupRef.current.lookAt(targetPos);
        
        // Update store position occasionally or every frame
        setPlayerPosition(currentPos.clone());
      } else {
        // Reached target
        useGameStore.getState().setPlayerTarget(null);
      }
    }
  });

  return (
    <group ref={groupRef} position={[playerPosition.x, playerPosition.y, playerPosition.z]}>
      {/* Plague Doctor Model Placeholder */}
      <mesh position={[0, 1, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.5, 2, 8]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      {/* Hat */}
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.2, 16]} />
        <meshStandardMaterial color="#000000" />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.6, 16]} />
        <meshStandardMaterial color="#000000" />
      </mesh>
      {/* Beak */}
      <mesh position={[0, 1.8, 0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.15, 0.6, 4]} />
        <meshStandardMaterial color="#d4af37" />
      </mesh>

      {/* Carried Stack */}
      {carriedType && carriedAmount > 0 && (
        <group position={[0, 1, -0.6]}>
          {Array.from({ length: carriedAmount }).map((_, i) => (
            <mesh key={i} position={[0, i * 0.15, 0]}>
              {carriedType === 'coins' && <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} />}
              {carriedType === 'plants' && <boxGeometry args={[0.3, 0.1, 0.3]} />}
              {carriedType === 'potions' && <cylinderGeometry args={[0.1, 0.15, 0.2, 8]} />}
              {carriedType === 'water' && <sphereGeometry args={[0.15, 16, 16]} />}
              
              <meshStandardMaterial color={
                carriedType === 'coins' ? '#eab308' : 
                carriedType === 'plants' ? '#22c55e' : 
                carriedType === 'potions' ? '#a855f7' :
                '#3b82f6'
              } />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
