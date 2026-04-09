import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { Leaf, FlaskConical, Droplet } from 'lucide-react';
import DashedZone from './DashedZone';
import { audioManager } from '../utils/audioManager';

export default function Cauldron({ position }: { position: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);
  const bubblesRef = useRef<THREE.Group>(null);
  const lastBubbleSoundTime = useRef(0);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const carriedType = useGameStore((state) => state.carriedType);
  const carriedAmount = useGameStore((state) => state.carriedAmount);
  const removeCarriedResource = useGameStore((state) => state.removeCarriedResource);
  const addFlyingResource = useGameStore((state) => state.addFlyingResource);
  const addFloatingText = useGameStore((state) => state.addFloatingText);
  const cauldron = useGameStore((state) => state.cauldron);
  const globalResources = useGameStore((state) => state.resources);
  const spendResource = useGameStore((state) => state.spendResource);

  const inFlightPlants = useRef(0);
  const inFlightWater = useRef(0);
  const lastTransferTime = useRef(0);

  // Input zone (top/back)
  const inputZonePos = new THREE.Vector3(position[0], 0, position[2] - 2.5);
  // Output zone (left)
  const outputZonePos = new THREE.Vector3(position[0] - 2.5, 0, position[2]);

  useFrame((state) => {
    if (!groupRef.current) return;

    // Bubble animation
    if (cauldron.processing && bubblesRef.current) {
      if (state.clock.elapsedTime - lastBubbleSoundTime.current > 0.4) {
        audioManager.playBubble();
        lastBubbleSoundTime.current = state.clock.elapsedTime;
      }
      const maxH = 0.7 * (cauldron.progress / 100);
      bubblesRef.current.children.forEach((bubble, i) => {
        bubble.position.y += 0.01 + (i % 3) * 0.005;
        bubble.position.x += Math.sin(state.clock.elapsedTime * 3 + i) * 0.005;
        bubble.position.z += Math.cos(state.clock.elapsedTime * 3 + i) * 0.005;
        if (bubble.position.y > maxH) {
          bubble.position.y = 0;
          bubble.position.x = (Math.random() - 0.5) * 1.4;
          bubble.position.z = (Math.random() - 0.5) * 1.4;
        }
      });
    }

    // Input logic
    const distanceToInput = playerPosition.distanceTo(inputZonePos);
    if (distanceToInput < 1.5) {
      if (state.clock.elapsedTime - lastTransferTime.current >= 0.1) {
        let transferred = false;

        // Check plants
        const plantsNeeded = 10 - cauldron.inputPlants - inFlightPlants.current;
        if (plantsNeeded > 0) {
          if (carriedType === 'plants' && carriedAmount > 0) {
            removeCarriedResource(1);
            inFlightPlants.current += 1;
            const startPos = new THREE.Vector3(playerPosition.x, playerPosition.y + 1, playerPosition.z);
            const endPos = new THREE.Vector3(position[0], 1.5, position[2]);
            const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
            addFlyingResource('plants', 'player', [position[0], 1.5, position[2]], { type: 'ADD_TO_CAULDRON', resourceType: 'plants', amount: 1 });
            setTimeout(() => { inFlightPlants.current -= 1; }, travelTime + 100);
            transferred = true;
          } else if (globalResources.plants > 0 && carriedType !== 'water') {
            spendResource('plants', 1);
            inFlightPlants.current += 1;
            const startPos = new THREE.Vector3(0, 1, -8);
            const endPos = new THREE.Vector3(position[0], 1.5, position[2]);
            const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
            addFlyingResource('plants', [0, 1, -8], [position[0], 1.5, position[2]], { type: 'ADD_TO_CAULDRON', resourceType: 'plants', amount: 1 });
            setTimeout(() => { inFlightPlants.current -= 1; }, travelTime + 100);
            transferred = true;
          }
        }

        // Check water
        if (!transferred) {
          const waterNeeded = 10 - cauldron.inputWater - inFlightWater.current;
          if (waterNeeded > 0) {
            if (carriedType === 'water' && carriedAmount > 0) {
              removeCarriedResource(1);
              inFlightWater.current += 1;
              const startPos = new THREE.Vector3(playerPosition.x, playerPosition.y + 1, playerPosition.z);
              const endPos = new THREE.Vector3(position[0], 1.5, position[2]);
              const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
              addFlyingResource('water', 'player', [position[0], 1.5, position[2]], { type: 'ADD_TO_CAULDRON', resourceType: 'water', amount: 1 });
              setTimeout(() => { inFlightWater.current -= 1; }, travelTime + 100);
              transferred = true;
            } else if (globalResources.water > 0) {
              spendResource('water', 1);
              inFlightWater.current += 1;
              const startPos = new THREE.Vector3(0, 1, -8);
              const endPos = new THREE.Vector3(position[0], 1.5, position[2]);
              const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
              addFlyingResource('water', [0, 1, -8], [position[0], 1.5, position[2]], { type: 'ADD_TO_CAULDRON', resourceType: 'water', amount: 1 });
              setTimeout(() => { inFlightWater.current -= 1; }, travelTime + 100);
              transferred = true;
            }
          }
        }

        if (transferred) {
          lastTransferTime.current = state.clock.elapsedTime;
        }
      }
    }

    // Output logic
    if (cauldron.outputPotions > 0) {
      const distanceToOutput = playerPosition.distanceTo(outputZonePos);
      if (distanceToOutput < 1.5) {
        if (state.clock.elapsedTime - lastTransferTime.current >= 0.1) {
          const spaceLeft = useGameStore.getState().maxCarry - carriedAmount;
          if (spaceLeft > 0 && (carriedType === 'potions' || carriedType === null)) {
            useGameStore.getState().collectPotions(1);
            addFlyingResource('potions', [outputZonePos.x, 0.5, outputZonePos.z], 'player', { type: 'ADD_TO_PLAYER', resourceType: 'potions', amount: 1 });
            lastTransferTime.current = state.clock.elapsedTime;
          } else if (spaceLeft === 0) {
            if (Math.random() < 0.05) addFloatingText("Inventory Full", [outputZonePos.x, 2, outputZonePos.z], '#ef4444');
          }
        }
      }
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Cauldron Base */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1.2, 1, 16]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      
      {/* Cauldron Inside Void */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.9, 0.9, 0.91, 16]} />
        <meshStandardMaterial color="#111827" />
      </mesh>

      {/* Cauldron Liquid */}
      {cauldron.processing && (
        <group position={[0, 0.1, 0]}>
          <group scale={[1, Math.max(0.01, cauldron.progress / 100), 1]}>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.9, 0.9, 0.7, 16]} />
              <meshStandardMaterial color="#a855f7" transparent opacity={0.9} />
            </mesh>
          </group>
          <group ref={bubblesRef}>
            {Array.from({ length: 15 }).map((_, i) => (
              <mesh key={i} position={[(Math.random() - 0.5) * 1.4, Math.random() * 0.7 * (cauldron.progress / 100), (Math.random() - 0.5) * 1.4]}>
                <sphereGeometry args={[Math.random() * 0.05 + 0.02, 8, 8]} />
                <meshStandardMaterial color="#d8b4fe" transparent opacity={0.6} />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {/* Fire */}
      <mesh position={[0, 0.1, 0]}>
        <coneGeometry args={[0.8, 0.5, 8]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      {/* Input Zone */}
      <DashedZone width={1.5} height={1.5} color="#22c55e" position={[0, 0.05, -2.5]} />

      {/* Output Zone */}
      <DashedZone width={1.5} height={1.5} color="#a855f7" position={[-2.5, 0.05, 0]} />

      {/* Stack of potions on output zone */}
      {cauldron.outputPotions > 0 && (
        <group position={[-2.5, 0, 0]}>
          {Array.from({ length: Math.min(10, cauldron.outputPotions) }).map((_, i) => (
            <mesh key={i} position={[0, i * 0.2, 0]}>
              <cylinderGeometry args={[0.1, 0.15, 0.2, 8]} />
              <meshStandardMaterial color="#a855f7" />
            </mesh>
          ))}
        </group>
      )}

      {/* UI Overlays */}
      <Html position={[0, 2.5, -2.5]} center className="pointer-events-none">
        <div className="flex flex-col items-center gap-2">
          {/* Input Requirements */}
          <div className="bg-gray-900/80 p-2 rounded-lg border border-gray-700 shadow-lg flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Leaf className={cauldron.inputPlants >= 10 ? "text-green-500" : "text-gray-500"} size={16} />
              <span className="text-white font-bold text-sm">{cauldron.inputPlants}/10</span>
            </div>
            <div className="flex items-center gap-1">
              <Droplet className={cauldron.inputWater >= 10 ? "text-blue-500" : "text-gray-500"} size={16} />
              <span className="text-white font-bold text-sm">{cauldron.inputWater}/10</span>
            </div>
          </div>

          {/* Processing Bar */}
          {cauldron.processing && (
            <div className="bg-gray-900/80 p-2 rounded-lg border border-purple-500 shadow-lg w-24">
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-purple-500 transition-all duration-100"
                  style={{ width: `${cauldron.progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </Html>

      {/* Output UI */}
      {cauldron.outputPotions > 0 && (
        <Html position={[-2.5, 1.5, 0]} center className="pointer-events-none">
          <div className="bg-gray-900/80 p-2 rounded-lg border border-purple-500 shadow-lg flex items-center gap-2 animate-bounce">
            <FlaskConical className="text-purple-500" size={20} />
            <span className="text-white font-bold">{cauldron.outputPotions}</span>
          </div>
        </Html>
      )}
    </group>
  );
}
