'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Cylinder } from '@react-three/drei';
import * as THREE from 'three';

interface WalletModelProps {
  position?: [number, number, number];
  scale?: number;
  hovered?: boolean;
}

export function WalletModel({ position = [0, 0, 0], scale = 1, hovered = false }: WalletModelProps) {
  const meshRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      // Subtle rotation
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
      
      // Gentle float
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime) * 0.05;
    }

    // Glow pulse on hover
    if (glowRef.current) {
      const intensity = hovered ? 0.3 + Math.sin(state.clock.elapsedTime * 3) * 0.1 : 0.1;
      if (glowRef.current.material) {
        (glowRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = intensity;
      }
    }
  });

  return (
    <group ref={meshRef} position={position} scale={scale}>
      {/* Main wallet body */}
      <Box args={[2, 1.2, 0.3]} position={[0, 0, 0]}>
        <meshStandardMaterial
          color="#0EA5E9"
          metalness={0.8}
          roughness={0.2}
          emissive="#0EA5E9"
          emissiveIntensity={0.1}
        />
      </Box>

      {/* Wallet screen */}
      <Box args={[1.6, 0.8, 0.31]} position={[0, 0, 0.16]}>
        <meshStandardMaterial
          color="#0B0F1C"
          emissive="#0EA5E9"
          emissiveIntensity={0.05}
        />
      </Box>

      {/* Glow effect */}
      <Box ref={glowRef} args={[2.2, 1.4, 0.4]} position={[0, 0, 0]}>
        <meshStandardMaterial
          color="#0EA5E9"
          transparent
          opacity={0.2}
          emissive="#0EA5E9"
          emissiveIntensity={0.1}
        />
      </Box>

      {/* Accent lines */}
      <Cylinder args={[0.02, 0.02, 1.2]} position={[-0.9, 0, 0.16]}>
        <meshStandardMaterial color="#0EA5E9" emissive="#0EA5E9" emissiveIntensity={0.3} />
      </Cylinder>
      <Cylinder args={[0.02, 0.02, 1.2]} position={[0.9, 0, 0.16]}>
        <meshStandardMaterial color="#0EA5E9" emissive="#0EA5E9" emissiveIntensity={0.3} />
      </Cylinder>
    </group>
  );
}

