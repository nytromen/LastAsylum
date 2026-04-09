import { Line } from '@react-three/drei';
import * as THREE from 'three';

interface DashedZoneProps {
  width: number;
  height: number;
  color?: string;
  position?: [number, number, number];
}

export default function DashedZone({ width, height, color = "white", position = [0, 0.05, 0] }: DashedZoneProps) {
  const points = [
    new THREE.Vector3(-width / 2, 0, -height / 2),
    new THREE.Vector3(width / 2, 0, -height / 2),
    new THREE.Vector3(width / 2, 0, height / 2),
    new THREE.Vector3(-width / 2, 0, height / 2),
    new THREE.Vector3(-width / 2, 0, -height / 2),
  ];

  return (
    <group position={position}>
      <Line
        points={points}
        color={color}
        lineWidth={4}
        dashed={true}
        dashSize={0.4}
        gapSize={0.2}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial 
          color={color} 
          opacity={0.15} 
          transparent 
          depthWrite={false} 
          polygonOffset 
          polygonOffsetFactor={-1} 
        />
      </mesh>
    </group>
  );
}
