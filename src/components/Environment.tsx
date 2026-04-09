import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import Bed from './Bed';
import UnlockZone from './UnlockZone';
import StorageZone from './StorageZone';
import ResourceNode from './ResourceNode';
import Cauldron from './Cauldron';
import Patient from './Patient';
import FlyingResources from './FlyingResources';
import Reception from './Reception';
import { audioManager } from '../utils/audioManager';

export default function Environment() {
  const setPlayerTarget = useGameStore((state) => state.setPlayerTarget);
  const playerTarget = useGameStore((state) => state.playerTarget);
  const rooms = useGameStore((state) => state.rooms);
  const beds = useGameStore((state) => state.beds);
  const floatingTexts = useGameStore((state) => state.floatingTexts);
  const patients = useGameStore((state) => state.patients);

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    audioManager.init();
    setPlayerTarget(e.point);
  };

  return (
    <group>
      {/* Floor */}
      <mesh 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, -0.01, 0]} 
        receiveShadow 
        onPointerDown={handlePointerDown}
      >
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#2a303c" />
      </mesh>
      
      {/* Grid - separate from floor mesh so it doesn't intercept clicks */}
      <gridHelper args={[100, 100, '#1f242d', '#1f242d']} position={[0, 0, 0]} />

      {/* Target Marker */}
      {playerTarget && (
        <mesh position={[playerTarget.x, 0.05, playerTarget.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3, 0.4, 16]} />
          <meshBasicMaterial color="#22c55e" opacity={0.5} transparent />
        </mesh>
      )}

      {/* Outer Walls */}
      {/* Top Wall */}
      <mesh position={[0, 1.5, -16]} receiveShadow castShadow>
        <boxGeometry args={[28, 3, 0.5]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {/* Bottom Wall Left */}
      <mesh position={[-8, 1.5, 16]} receiveShadow castShadow>
        <boxGeometry args={[12, 3, 0.5]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {/* Bottom Wall Right */}
      <mesh position={[8, 1.5, 16]} receiveShadow castShadow>
        <boxGeometry args={[12, 3, 0.5]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {/* Left Wall */}
      <mesh position={[-14, 1.5, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.5, 3, 32]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {/* Right Wall */}
      <mesh position={[14, 1.5, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.5, 3, 32]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>

      <Reception position={[0, 0, 12]} />

      <StorageZone position={[8, 0, 8]} />
      
      <Cauldron position={[12, 0, 12]} />

      {/* Resource Nodes */}
      <ResourceNode position={[-12, 0, 8]} type="plants" color="#16a34a" icon="🌿" />
      <ResourceNode position={[-12, 0, 12]} type="water" color="#3b82f6" icon="💧" />

      {/* Render Rooms */}
      {Object.values(rooms).map((room) => (
        <group key={room.id}>
          {room.unlocked ? (
            !room.hideWalls && (
              <>
                {/* Floor highlight for room */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(room.bounds.min[0] + room.bounds.max[0]) / 2, 0.02, (room.bounds.min[2] + room.bounds.max[2]) / 2]} receiveShadow>
                  <planeGeometry args={[room.bounds.max[0] - room.bounds.min[0], room.bounds.max[2] - room.bounds.min[2]]} />
                  <meshStandardMaterial color="#374151" opacity={0.5} transparent />
                </mesh>
                {/* Back Wall (Top/Bottom depending on room) */}
                <mesh position={[(room.bounds.min[0] + room.bounds.max[0]) / 2, 1.5, room.bounds.min[2]]} receiveShadow castShadow>
                  <boxGeometry args={[room.bounds.max[0] - room.bounds.min[0], 3, 0.5]} />
                  <meshStandardMaterial color="#1f2937" />
                </mesh>
                {/* Front Wall */}
                <mesh position={[(room.bounds.min[0] + room.bounds.max[0]) / 2, 1.5, room.bounds.max[2]]} receiveShadow castShadow>
                  <boxGeometry args={[room.bounds.max[0] - room.bounds.min[0], 3, 0.5]} />
                  <meshStandardMaterial color="#1f2937" />
                </mesh>

                {/* Left Wall (Outer or Corridor) */}
                {room.bounds.min[0] < 0 ? (
                  // Left room: Left wall is solid
                  <mesh position={[room.bounds.min[0], 1.5, (room.bounds.min[2] + room.bounds.max[2]) / 2]} receiveShadow castShadow>
                    <boxGeometry args={[0.5, 3, room.bounds.max[2] - room.bounds.min[2]]} />
                    <meshStandardMaterial color="#1f2937" />
                  </mesh>
                ) : (
                  // Right room: Left wall has doorway
                  <>
                    <mesh position={[room.bounds.min[0], 1.5, room.bounds.min[2] + (room.bounds.max[2] - room.bounds.min[2]) / 4]} receiveShadow castShadow>
                      <boxGeometry args={[0.5, 3, (room.bounds.max[2] - room.bounds.min[2]) / 2]} />
                      <meshStandardMaterial color="#1f2937" />
                    </mesh>
                    <mesh position={[room.bounds.min[0], 1.5, room.bounds.max[2] - (room.bounds.max[2] - room.bounds.min[2]) / 8]} receiveShadow castShadow>
                      <boxGeometry args={[0.5, 3, (room.bounds.max[2] - room.bounds.min[2]) / 4]} />
                      <meshStandardMaterial color="#1f2937" />
                    </mesh>
                  </>
                )}

                {/* Right Wall (Corridor or Outer) */}
                {room.bounds.min[0] < 0 ? (
                  // Left room: Right wall has doorway
                  <>
                    <mesh position={[room.bounds.max[0], 1.5, room.bounds.min[2] + (room.bounds.max[2] - room.bounds.min[2]) / 4]} receiveShadow castShadow>
                      <boxGeometry args={[0.5, 3, (room.bounds.max[2] - room.bounds.min[2]) / 2]} />
                      <meshStandardMaterial color="#1f2937" />
                    </mesh>
                    <mesh position={[room.bounds.max[0], 1.5, room.bounds.max[2] - (room.bounds.max[2] - room.bounds.min[2]) / 8]} receiveShadow castShadow>
                      <boxGeometry args={[0.5, 3, (room.bounds.max[2] - room.bounds.min[2]) / 4]} />
                      <meshStandardMaterial color="#1f2937" />
                    </mesh>
                  </>
                ) : (
                  // Right room: Right wall is solid
                  <mesh position={[room.bounds.max[0], 1.5, (room.bounds.min[2] + room.bounds.max[2]) / 2]} receiveShadow castShadow>
                    <boxGeometry args={[0.5, 3, room.bounds.max[2] - room.bounds.min[2]]} />
                    <meshStandardMaterial color="#1f2937" />
                  </mesh>
                )}
              </>
            )
          ) : (
            <UnlockZone room={room} />
          )}
        </group>
      ))}

      {/* Render Beds */}
      {Object.values(beds).map((bed) => {
        const room = rooms[bed.roomId];
        if (room && room.unlocked) {
          return <Bed key={bed.id} bed={bed} />;
        }
        return null;
      })}

      {/* Render Patients */}
      {Object.values(patients).map((patient) => (
        <Patient key={patient.id} patient={patient} />
      ))}

      {/* Render Flying Resources */}
      <FlyingResources />

      {/* Render Floating Texts */}
      {floatingTexts.map((ft) => (
        <Html key={ft.id} position={ft.position} center className="pointer-events-none">
          <div 
            className="text-2xl font-bold drop-shadow-lg animate-bounce"
            style={{ color: ft.color, textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}
          >
            {ft.text}
          </div>
        </Html>
      ))}
    </group>
  );
}
