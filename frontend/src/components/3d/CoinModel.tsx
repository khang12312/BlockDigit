'use client';

import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Cylinder, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { CoinPrice } from '@/lib/blockchain/alchemy';

interface CoinModelProps {
  coin: CoinPrice;
  position: [number, number, number];
  scale?: number;
  onClick?: () => void;
  isSelected?: boolean;
}

export function CoinModel({ coin, position, scale = 1, onClick, isSelected = false }: CoinModelProps) {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  
  // Animation state
  const [rotationSpeed, setRotationSpeed] = useState(0.01);
  const [floatOffset, setFloatOffset] = useState(Math.random() * Math.PI * 2);

  useFrame((state) => {
    if (meshRef.current) {
      // Rotation animation
      meshRef.current.rotation.y += rotationSpeed;
      
      // Floating animation
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime + floatOffset) * 0.1;
      
      // Scale animation on hover/selection
      const targetScale = (hovered || isSelected) ? scale * 1.2 : scale;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    }
  });

  // Color based on price change
  const getCoinColor = () => {
    if (coin.change24h > 0) return '#10B981'; // Green for positive
    if (coin.change24h < 0) return '#EF4444'; // Red for negative
    return '#6B7280'; // Gray for neutral
  };

  // Get coin symbol color
  const getSymbolColor = () => {
    switch (coin.symbol) {
      case 'BTC': return '#F7931A';
      case 'ETH': return '#627EEA';
      case 'BNB': return '#F3BA2F';
      case 'ADA': return '#0033AD';
      case 'SOL': return '#9945FF';
      default: return '#6B7280';
    }
  };

  return (
    <group
      ref={meshRef}
      position={position}
      onClick={onClick}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Main coin cylinder */}
      <Cylinder
        args={[1, 1, 0.2, 32]}
        scale={[scale, scale, scale]}
      >
        <meshStandardMaterial
          color={getSymbolColor()}
          metalness={0.8}
          roughness={0.2}
          emissive={hovered ? getSymbolColor() : '#000000'}
          emissiveIntensity={hovered ? 0.1 : 0}
        />
      </Cylinder>

      {/* Coin symbol text */}
      <Text
        position={[0, 0, 0.11]}
        fontSize={0.3 * scale}
        color="white"
        anchorX="center"
        anchorY="middle"
        font="/fonts/Inter-Bold.woff"
      >
        {coin.symbol}
      </Text>

      {/* Price change indicator */}
      <Sphere
        args={[0.1]}
        position={[0.8 * scale, 0.8 * scale, 0]}
      >
        <meshStandardMaterial
          color={getCoinColor()}
          emissive={getCoinColor()}
          emissiveIntensity={0.3}
        />
      </Sphere>

      {/* Glow effect for selected coin */}
      {isSelected && (
        <Cylinder
          args={[1.2, 1.2, 0.25, 32]}
          scale={[scale, scale, scale]}
        >
          <meshStandardMaterial
            color={getSymbolColor()}
            transparent
            opacity={0.2}
            emissive={getSymbolColor()}
            emissiveIntensity={0.5}
          />
        </Cylinder>
      )}

      {/* Floating price text */}
      {(hovered || isSelected) && (
        <Text
          position={[0, 1.5 * scale, 0]}
          fontSize={0.2 * scale}
          color="white"
          anchorX="center"
          anchorY="middle"
          font="/fonts/Inter-Medium.woff"
        >
          ${coin.price.toLocaleString()}
        </Text>
      )}

      {/* Change percentage */}
      {(hovered || isSelected) && (
        <Text
          position={[0, 1.2 * scale, 0]}
          fontSize={0.15 * scale}
          color={getCoinColor()}
          anchorX="center"
          anchorY="middle"
          font="/fonts/Inter-Medium.woff"
        >
          {coin.change24h > 0 ? '+' : ''}{coin.change24h.toFixed(2)}%
        </Text>
      )}
    </group>
  );
}
