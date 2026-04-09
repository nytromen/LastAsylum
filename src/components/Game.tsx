import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import Player from './Player';
import Environment from './Environment';
import UI from './UI';
import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';
import { useEffect } from 'react';

function CameraFollow() {
  const playerPosition = useGameStore((state) => state.playerPosition);
  
  useFrame((state) => {
    // Soft follow
    const target = new THREE.Vector3(playerPosition.x, 15, playerPosition.z + 15);
    state.camera.position.lerp(target, 0.05);
    state.camera.lookAt(playerPosition.x, 0, playerPosition.z);
  });

  return null;
}

function GameLogic() {
  const updateReception = useGameStore((state) => state.updateReception);
  const updateCauldron = useGameStore((state) => state.updateCauldron);
  const spawnPatient = useGameStore((state) => state.spawnPatient);

  useEffect(() => {
    const interval = setInterval(() => {
      spawnPatient();
    }, 5000); // Spawn a patient every 5 seconds
    return () => clearInterval(interval);
  }, [spawnPatient]);

  useFrame((state, delta) => {
    updateCauldron(delta * 22); // 22% per second (approx 1.5x slower than 33%)
  });

  return null;
}

export default function Game() {
  return (
    <div className="w-full h-screen bg-[#111827] overflow-hidden relative">
      <UI />
      <Canvas shadows>
        <fog attach="fog" args={['#111827', 15, 40]} />
        <PerspectiveCamera makeDefault position={[0, 15, 15]} fov={50} />
        <CameraFollow />
        <GameLogic />
        
        <ambientLight intensity={0.2} />
        <directionalLight 
          position={[10, 20, 10]} 
          intensity={0.8} 
          castShadow 
          shadow-mapSize-width={2048} 
          shadow-mapSize-height={2048} 
        />
        <pointLight position={[0, 5, 0]} intensity={0.5} color="#ffaa00" />

        <Environment />
        <Player />
      </Canvas>
    </div>
  );
}
