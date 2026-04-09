import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore, PatientState } from '../store/gameStore';
import * as THREE from 'three';

export default function Patient({ patient }: { patient: PatientState }) {
  const groupRef = useRef<THREE.Group>(null);
  const updatePatientPosition = useGameStore((state) => state.updatePatientPosition);
  const beds = useGameStore((state) => state.beds);

  const speed = 4;

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (patient.state === 'walking_to_bed' && patient.targetBedId) {
      const bed = beds[patient.targetBedId];
      if (bed) {
        const currentPos = groupRef.current.position;
        
        // Determine target position (waypoint or bed)
        let targetPos;
        
        // If patient is still outside or in the bottom area (Z > 6), walk to the corridor center first
        if (currentPos.z > 6) {
          targetPos = new THREE.Vector3(0, currentPos.y, 6);
        } 
        // If patient is in the corridor but needs to go to a top room, walk up the corridor first
        else if (bed.position[2] < -4 && currentPos.z > -4) {
          targetPos = new THREE.Vector3(0, currentPos.y, -6);
        }
        // Otherwise, walk straight to the bed
        else {
          targetPos = new THREE.Vector3(bed.position[0], currentPos.y, bed.position[2]);
        }
        
        const distance = currentPos.distanceTo(targetPos);
        
        if (distance > 0.1) {
          const direction = targetPos.clone().sub(currentPos).normalize();
          currentPos.add(direction.multiplyScalar(speed * delta));
          groupRef.current.lookAt(targetPos);
          updatePatientPosition(patient.id, [currentPos.x, currentPos.y, currentPos.z]);
        } else if (targetPos.x === bed.position[0] && targetPos.z === bed.position[2]) {
          // Reached bed
          useGameStore.getState().removePatient(patient.id);
        }
      }
    } else if (patient.state === 'queue') {
      const queueIndex = useGameStore.getState().patientQueue.indexOf(patient.id);
      if (queueIndex !== -1) {
        const targetPos = new THREE.Vector3(0, 0, 16 + queueIndex * 2);
        const currentPos = groupRef.current.position;
        const distance = currentPos.distanceTo(targetPos);
        if (distance > 0.1) {
          const direction = targetPos.clone().sub(currentPos).normalize();
          currentPos.add(direction.multiplyScalar(speed * delta));
          groupRef.current.lookAt(targetPos);
          updatePatientPosition(patient.id, [currentPos.x, currentPos.y, currentPos.z]);
        } else {
          groupRef.current.rotation.y = Math.PI; // Face up (towards reception)
        }
      }
    }
  });

  return (
    <group ref={groupRef} position={patient.position}>
      {/* Patient Model */}
      <mesh position={[0, 1, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.4, 1.8, 8]} />
        <meshStandardMaterial color="#9ca3af" />
      </mesh>
      <mesh position={[0, 2, 0]} castShadow>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial color="#fca5a5" />
      </mesh>
    </group>
  );
}
