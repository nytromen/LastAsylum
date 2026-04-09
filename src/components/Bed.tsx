import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore, BedState } from '../store/gameStore';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { Coins, FlaskConical } from 'lucide-react';
import DashedZone from './DashedZone';
import { audioManager } from '../utils/audioManager';

export default function Bed({ bed }: { bed: BedState }) {
  const groupRef = useRef<THREE.Group>(null);
  const lastHealSoundTime = useRef(0);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const carriedType = useGameStore((state) => state.carriedType);
  const carriedAmount = useGameStore((state) => state.carriedAmount);
  const removeCarriedResource = useGameStore((state) => state.removeCarriedResource);
  const addFlyingResource = useGameStore((state) => state.addFlyingResource);
  const addFloatingText = useGameStore((state) => state.addFloatingText);
  const updateHealing = useGameStore((state) => state.updateHealing);
  const globalResources = useGameStore((state) => state.resources);
  const spendResource = useGameStore((state) => state.spendResource);

  const inFlightPotions = useRef(0);
  const lastTransferTime = useRef(0);

  const HEAL_SPEED = 20; // percent per second

  // Determine side based on bed position X
  const isLeftRoom = bed.position[0] < 0;

  // Input zone (potion) - closer to corridor
  const inputZonePos = new THREE.Vector3(bed.position[0] + (isLeftRoom ? 3 : -3), 0, bed.position[2]);
  // Output zone (coins) - further from corridor
  const outputZonePos = new THREE.Vector3(bed.position[0] + (isLeftRoom ? -3 : 3), 0, bed.position[2]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (bed.state === 'healing') {
      updateHealing(bed.id, HEAL_SPEED * delta);
      if (state.clock.elapsedTime - lastHealSoundTime.current > 0.5) {
        audioManager.playHealTick();
        lastHealSoundTime.current = state.clock.elapsedTime;
      }
    }

    if (bed.state === 'waiting_potion') {
      const distance = playerPosition.distanceTo(inputZonePos);
      if (distance < 1.5) {
        if (state.clock.elapsedTime - lastTransferTime.current >= 0.1) {
          const potionsNeeded = 1 - inFlightPotions.current;
          if (potionsNeeded > 0) {
            if (carriedType === 'potions' && carriedAmount > 0) {
              removeCarriedResource(1);
              inFlightPotions.current += 1;
              const startPos = new THREE.Vector3(playerPosition.x, playerPosition.y + 1, playerPosition.z);
              const endPos = new THREE.Vector3(bed.position[0], 1, bed.position[2]);
              const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
              addFlyingResource('potions', 'player', [bed.position[0], 1, bed.position[2]], { type: 'START_HEALING', bedId: bed.id });
              setTimeout(() => { inFlightPotions.current -= 1; }, travelTime + 100);
              lastTransferTime.current = state.clock.elapsedTime;
            } else if (globalResources.potions > 0) {
              spendResource('potions', 1);
              inFlightPotions.current += 1;
              const startPos = new THREE.Vector3(0, 1, -8);
              const endPos = new THREE.Vector3(bed.position[0], 1, bed.position[2]);
              const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
              addFlyingResource('potions', [0, 1, -8], [bed.position[0], 1, bed.position[2]], { type: 'START_HEALING', bedId: bed.id });
              setTimeout(() => { inFlightPotions.current -= 1; }, travelTime + 100);
              lastTransferTime.current = state.clock.elapsedTime;
            }
          }
        }
      }
    } else if (bed.state === 'ready_to_collect' && bed.coinsToCollect > 0) {
      const distance = playerPosition.distanceTo(outputZonePos);
      if (distance < 1.5) {
        if (state.clock.elapsedTime - lastTransferTime.current >= 0.1) {
          // Collect coins
          const spaceLeft = useGameStore.getState().maxCarry - carriedAmount;
          if (spaceLeft > 0 && (carriedType === 'coins' || carriedType === null)) {
            useGameStore.getState().collectBed(bed.id, 1);
            addFlyingResource('coins', [outputZonePos.x, 0.5, outputZonePos.z], 'player', { type: 'ADD_TO_PLAYER', resourceType: 'coins', amount: 1 });
            lastTransferTime.current = state.clock.elapsedTime;
          } else if (spaceLeft === 0) {
            if (Math.random() < 0.05) addFloatingText("Inventory Full", [outputZonePos.x, 2, outputZonePos.z], '#ef4444');
          }
        }
      }
    }
  });

  return (
    <group ref={groupRef} position={bed.position}>
      {/* Bed Model */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[2, 0.8, 3]} />
        <meshStandardMaterial color="#4b5563" />
      </mesh>
      
      {/* Pillow */}
      <mesh position={[0, 0.9, -1]} castShadow>
        <boxGeometry args={[1.5, 0.2, 0.8]} />
        <meshStandardMaterial color="#9ca3af" />
      </mesh>

      {/* Patient (if healing or ready) */}
      {bed.state !== 'empty' && (
        <group position={[0, 0.9, 0.2]}>
          {/* Body */}
          <mesh castShadow>
            <boxGeometry args={[1.2, 0.3, 2]} />
            <meshStandardMaterial color={bed.state === 'healing' ? "#86efac" : "#d1d5db"} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 0.2, -1.2]} castShadow>
            <sphereGeometry args={[0.4, 16, 16]} />
            <meshStandardMaterial color={bed.state === 'healing' ? "#bbf7d0" : "#fca5a5"} />
          </mesh>
        </group>
      )}

      {/* Input Zone (Potions) */}
      <DashedZone width={1.5} height={1.5} color={bed.state === 'waiting_potion' ? '#a855f7' : '#4b5563'} position={[isLeftRoom ? 3 : -3, 0.05, 0]} />

      {/* Output Zone (Coins) */}
      <DashedZone width={1.5} height={1.5} color={bed.state === 'ready_to_collect' ? '#eab308' : '#4b5563'} position={[isLeftRoom ? -3 : 3, 0.05, 0]} />

      {/* Stack of coins on output zone if ready */}
      {bed.state === 'ready_to_collect' && (
        <group position={[isLeftRoom ? -3 : 3, 0, 0]}>
          {Array.from({ length: Math.min(10, bed.coinsToCollect) }).map((_, i) => (
            <mesh key={i} position={[0, i * 0.1 + 0.05, 0]}>
              <cylinderGeometry args={[0.3, 0.3, 0.1, 16]} />
              <meshStandardMaterial color="#eab308" />
            </mesh>
          ))}
        </group>
      )}

      {/* UI Overlays */}
      {bed.state === 'waiting_potion' && (
        <Html position={[isLeftRoom ? 3 : -3, 1.5, 0]} center className="pointer-events-none">
          <div className="bg-gray-900/80 p-2 rounded-lg border border-purple-500 shadow-lg flex items-center gap-2 animate-bounce">
            <FlaskConical className="text-purple-500" size={20} />
            <span className="text-white font-bold">1</span>
          </div>
        </Html>
      )}

      {bed.state === 'healing' && (
        <Html position={[0, 2.5, 0]} center className="pointer-events-none">
          <div className="bg-gray-900/80 p-2 rounded-lg border border-blue-500 shadow-lg w-24">
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 transition-all duration-100"
                style={{ width: `${bed.progress}%` }}
              />
            </div>
          </div>
        </Html>
      )}

      {bed.state === 'ready_to_collect' && (
        <Html position={[1, 1.5, 2.5]} center className="pointer-events-none">
          <div className="bg-gray-900/80 p-2 rounded-lg border border-yellow-500 shadow-lg flex items-center gap-2 animate-bounce">
            <Coins className="text-yellow-500" size={20} />
            <span className="text-white font-bold">{bed.coinsToCollect}</span>
          </div>
        </Html>
      )}
    </group>
  );
}
