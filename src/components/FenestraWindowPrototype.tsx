import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import roomsAtlasUrl from "three-fenestra/starter/rooms.webp";
import { InteriorMappingMaterial } from "three-fenestra";

/**
 * One isolated facade bay for comparing Fenestra's parallax interior and
 * glass-edge Fresnel with VAEL's existing architectural glazing.
 */
export default function FenestraWindowPrototype() {
  const roomsAtlas = useLoader(THREE.TextureLoader, roomsAtlasUrl);

  const material = useMemo(() => {
    roomsAtlas.colorSpace = THREE.SRGBColorSpace;
    roomsAtlas.wrapS = roomsAtlas.wrapT = THREE.ClampToEdgeWrapping;
    roomsAtlas.anisotropy = 2;

    return new InteriorMappingMaterial({
      backAtlas: roomsAtlas,
      backAtlasCols: 4,
      backAtlasRows: 4,
      planeSize: new THREE.Vector2(2.5, 2.02),
      windowId: new THREE.Vector3(3.75, 7.58, 0.5),
      depth: 0.82,
      backScale: 0.68,
      interiorEmissive: new THREE.Color(0.82, 0.76, 0.64),
      roughness: 0.18,
      metalness: 0,
      side: THREE.DoubleSide,
      glassThickness: 0.025,
      glassFresnelStrength: 0.42,
      glassFresnelColor: new THREE.Color(0.72, 0.82, 0.88),
      glassDirtStrength: 0.08,
    });
  }, [roomsAtlas]);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh position={[3.75, 7.58, 0.592]} renderOrder={3}>
      <planeGeometry args={[2.5, 2.02]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
