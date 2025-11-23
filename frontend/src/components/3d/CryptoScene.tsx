'use client';

import { Suspense, useState, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Stars, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { CoinModel } from './CoinModel';
import { mockCoinPrices, CoinPrice } from '@/lib/blockchain/alchemy';

interface CryptoSceneProps {
  onCoinSelect?: (coin: CoinPrice) => void;
  selectedCoin?: string;
  className?: string;
}

function FloatingParticles() {
  const particlesRef = useRef<THREE.Points>(null);
  
  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y += 0.001;
      particlesRef.current.rotation.x += 0.0005;
    }
  });

  // Create particle geometry
  const particleCount = 100;
  const positions = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
  }

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particleCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        color="#64FFDA"
        transparent
        opacity={0.6}
        sizeAttenuation={true}
      />
    </points>
  );
}

function CoinArrangement({ onCoinSelect, selectedCoin }: { onCoinSelect?: (coin: CoinPrice) => void, selectedCoin?: string }) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.002;
    }
  });

  // Arrange coins in a circle
  const radius = 4;
  const coinPositions = mockCoinPrices.map((_, index) => {
    const angle = (index / mockCoinPrices.length) * Math.PI * 2;
    return [
      Math.cos(angle) * radius,
      Math.sin(index * 0.5) * 0.5, // Slight vertical variation
      Math.sin(angle) * radius
    ] as [number, number, number];
  });

  return (
    <group ref={groupRef}>
      {mockCoinPrices.map((coin, index) => (
        <CoinModel
          key={coin.symbol}
          coin={coin}
          position={coinPositions[index]}
          scale={selectedCoin === coin.symbol ? 1.5 : 1}
          isSelected={selectedCoin === coin.symbol}
          onClick={() => onCoinSelect?.(coin)}
        />
      ))}
    </group>
  );
}

function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#64FFDA" />
      <spotLight
        position={[0, 15, 0]}
        angle={0.3}
        penumbra={1}
        intensity={0.5}
        color="#FFD700"
      />
    </>
  );
}

export function CryptoScene({ onCoinSelect, selectedCoin, className = "" }: CryptoSceneProps) {
  const [cameraPosition, setCameraPosition] = useState<[number, number, number]>([0, 5, 10]);

  return (
    <div className={`w-full h-full ${className}`}>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: cameraPosition, fov: 60 }}
      >
        <Suspense fallback={null}>
          {/* Camera */}
          <PerspectiveCamera makeDefault position={cameraPosition} />
          
          {/* Controls */}
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={5}
            maxDistance={20}
            autoRotate={false}
            autoRotateSpeed={0.5}
          />

          {/* Environment */}
          <Environment preset="night" />
          <Stars
            radius={100}
            depth={50}
            count={5000}
            factor={4}
            saturation={0}
            fade
            speed={1}
          />

          {/* Lighting */}
          <SceneLighting />

          {/* Floating particles */}
          <FloatingParticles />

          {/* Main coin arrangement */}
          <CoinArrangement onCoinSelect={onCoinSelect} selectedCoin={selectedCoin} />

          {/* Background grid */}
          <gridHelper args={[20, 20, '#333333', '#333333']} position={[0, -3, 0]} />
        </Suspense>
      </Canvas>
    </div>
  );
}
