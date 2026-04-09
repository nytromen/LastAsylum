import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore, RoomState } from '../store/gameStore';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { Coins, Leaf } from 'lucide-react';
import DashedZone from './DashedZone';

export default function UnlockZone({ room }: { room: RoomState }) {
  const groupRef = useRef<THREE.Group>(null);
  const playerPosition = useGameStore((state) => state.playerPosition);
  const carriedType = useGameStore((state) => state.carriedType);
  const carriedAmount = useGameStore((state) => state.carriedAmount);
  const removeCarriedResource = useGameStore((state) => state.removeCarriedResource);
  const addFlyingResource = useGameStore((state) => state.addFlyingResource);
  const globalResources = useGameStore((state) => state.resources);
  const spendResource = useGameStore((state) => state.spendResource);

  const inFlightCoins = useRef(0);
  const inFlightPlants = useRef(0);
  const lastTransferTime = useRef(0);

  const INTERACT_DISTANCE = 2.5;

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const distance = playerPosition.distanceTo(groupRef.current.position);

    if (distance < INTERACT_DISTANCE) {
      if (state.clock.elapsedTime - lastTransferTime.current < 0.1) return; // Throttle to 10 per second

      let transferred = false;

      // Check coins
      const coinsNeeded = room.cost.coins - room.paid.coins - inFlightCoins.current;
      if (coinsNeeded > 0) {
        if (carriedType === 'coins' && carriedAmount > 0) {
          removeCarriedResource(1);
          inFlightCoins.current += 1;
          const startPos = new THREE.Vector3(playerPosition.x, playerPosition.y + 1, playerPosition.z);
          const endPos = new THREE.Vector3(room.unlockPosition[0], 1, room.unlockPosition[2]);
          const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
          addFlyingResource('coins', 'player', [room.unlockPosition[0], 1, room.unlockPosition[2]], { type: 'CONTRIBUTE_TO_ROOM', roomId: room.id, resourceType: 'coins', amount: 1 });
          setTimeout(() => { inFlightCoins.current -= 1; }, travelTime + 100);
          transferred = true;
        } else if (globalResources.coins > 0) {
          spendResource('coins', 1);
          inFlightCoins.current += 1;
          const startPos = new THREE.Vector3(0, 1, -8);
          const endPos = new THREE.Vector3(room.unlockPosition[0], 1, room.unlockPosition[2]);
          const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
          addFlyingResource('coins', [0, 1, -8], [room.unlockPosition[0], 1, room.unlockPosition[2]], { type: 'CONTRIBUTE_TO_ROOM', roomId: room.id, resourceType: 'coins', amount: 1 });
          setTimeout(() => { inFlightCoins.current -= 1; }, travelTime + 100);
          transferred = true;
        }
      }

      // Check plants
      if (!transferred) {
        const plantsNeeded = room.cost.plants - room.paid.plants - inFlightPlants.current;
        if (plantsNeeded > 0) {
          if (carriedType === 'plants' && carriedAmount > 0) {
            removeCarriedResource(1);
            inFlightPlants.current += 1;
            const startPos = new THREE.Vector3(playerPosition.x, playerPosition.y + 1, playerPosition.z);
            const endPos = new THREE.Vector3(room.unlockPosition[0], 1, room.unlockPosition[2]);
            const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
            addFlyingResource('plants', 'player', [room.unlockPosition[0], 1, room.unlockPosition[2]], { type: 'CONTRIBUTE_TO_ROOM', roomId: room.id, resourceType: 'plants', amount: 1 });
            setTimeout(() => { inFlightPlants.current -= 1; }, travelTime + 100);
            transferred = true;
          } else if (globalResources.plants > 0) {
            spendResource('plants', 1);
            inFlightPlants.current += 1;
            const startPos = new THREE.Vector3(0, 1, -8);
            const endPos = new THREE.Vector3(room.unlockPosition[0], 1, room.unlockPosition[2]);
            const travelTime = (startPos.distanceTo(endPos) / 15) * 1000;
            addFlyingResource('plants', [0, 1, -8], [room.unlockPosition[0], 1, room.unlockPosition[2]], { type: 'CONTRIBUTE_TO_ROOM', roomId: room.id, resourceType: 'plants', amount: 1 });
            setTimeout(() => { inFlightPlants.current -= 1; }, travelTime + 100);
            transferred = true;
          }
        }
      }

      if (transferred) {
        lastTransferTime.current = state.clock.elapsedTime;
      }
    }
  });

  return (
    <group ref={groupRef} position={room.unlockPosition}>
      <DashedZone width={4} height={4} color="#eab308" position={[0, 0.05, 0]} />

      <Html position={[0, 1.5, 0]} center className="pointer-events-none">
        <div className="bg-gray-900/90 border-2 border-yellow-500 text-white px-4 py-2 rounded-lg font-bold shadow-lg flex flex-col items-center gap-2">
          <span className="text-xs text-gray-400">UNLOCK ROOM</span>
          <div className="flex gap-4">
            {room.cost.coins > 0 && (
              <div className="flex items-center gap-1">
                <Coins className="text-yellow-500" size={16} />
                <span className={room.paid.coins >= room.cost.coins ? "text-green-500" : "text-white"}>
                  {room.paid.coins}/{room.cost.coins}
                </span>
              </div>
            )}
            {room.cost.plants > 0 && (
              <div className="flex items-center gap-1">
                <Leaf className="text-green-500" size={16} />
                <span className={room.paid.plants >= room.cost.plants ? "text-green-500" : "text-white"}>
                  {room.paid.plants}/{room.cost.plants}
                </span>
              </div>
            )}
          </div>
        </div>
      </Html>
    </group>
  );
}
