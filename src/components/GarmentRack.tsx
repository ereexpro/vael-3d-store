import { ReactNode, useEffect, useMemo } from "react";
import * as THREE from "three";
import { VAEL_COLORS } from "../lib/consts";

type SharedRackResources = {
	unitBox: THREE.BoxGeometry;
	unitCylinder: THREE.CylinderGeometry;
	steelMaterial: THREE.MeshStandardMaterial;
	goldAccentMaterial: THREE.MeshStandardMaterial;
};

let rackResourceRefCount = 0;
let sharedRackResources: SharedRackResources | null = null;

function acquireRackResources(): SharedRackResources {
	if (!sharedRackResources) {
		sharedRackResources = {
			unitBox: new THREE.BoxGeometry(1, 1, 1),
			unitCylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
			steelMaterial: new THREE.MeshStandardMaterial({
				color: "#111114",
				roughness: 0.34,
				metalness: 0.86,
			}),
			goldAccentMaterial: new THREE.MeshStandardMaterial({
				color: VAEL_COLORS.gold,
				roughness: 0.24,
				metalness: 0.92,
				emissive: new THREE.Color("#523e16"),
				emissiveIntensity: 0.16,
			}),
		};
	}
	rackResourceRefCount += 1;
	return sharedRackResources;
}

function releaseRackResources() {
	rackResourceRefCount = Math.max(0, rackResourceRefCount - 1);
	if (rackResourceRefCount === 0 && sharedRackResources) {
		sharedRackResources.unitBox.dispose();
		sharedRackResources.unitCylinder.dispose();
		sharedRackResources.steelMaterial.dispose();
		sharedRackResources.goldAccentMaterial.dispose();
		sharedRackResources = null;
	}
}

export type GarmentRackProps = {
	position?: [number, number, number];
	rotationY?: number;
	length?: number;
	barHeight?: number;
	children?: ReactNode;
};

export default function GarmentRack({
	position = [0, 0, 0],
	rotationY = 0,
	length = 2.4,
	barHeight = 1.58,
	children,
}: GarmentRackProps) {
	const res = useMemo(() => acquireRackResources(), []);

	useEffect(() => {
		return () => {
			releaseRackResources();
		};
	}, []);

	const postOffsetX = length / 2 - 0.05;
	const barRadius = 0.015;
	const barOverhang = 0.07;
	const totalBarLength = length + barOverhang * 2;
	const postHeight = barHeight - 0.015;

	return (
		<group position={position} rotation={[0, rotationY, 0]}>
			{/* Left & Right Minimal Matte-Black Steel Sled Bases */}
			{[-1, 1].map((side) => (
				<group key={`leg-${side}`} position={[side * postOffsetX, 0, 0]}>
					{/* Floor sled foot */}
					<mesh
						geometry={res.unitBox}
						material={res.steelMaterial}
						position={[0, 0.009, 0]}
						scale={[0.038, 0.018, 0.5]}
						castShadow
						receiveShadow
					/>
					{/* Slim vertical steel upright */}
					<mesh
						geometry={res.unitBox}
						material={res.steelMaterial}
						position={[0, 0.018 + postHeight / 2, 0]}
						scale={[0.028, postHeight, 0.028]}
						castShadow
					/>
					{/* Architectural top T-sleeve joint */}
					<mesh
						geometry={res.unitBox}
						material={res.steelMaterial}
						position={[0, barHeight, 0]}
						scale={[0.044, 0.044, 0.044]}
					/>
					{/* Subtle brushed-gold base collar */}
					<mesh
						geometry={res.unitBox}
						material={res.goldAccentMaterial}
						position={[0, 0.022, 0]}
						scale={[0.034, 0.006, 0.034]}
					/>
				</group>
			))}

			{/* Recessed Rear Floor Stabilizer Bar */}
			<mesh
				geometry={res.unitBox}
				material={res.steelMaterial}
				position={[0, 0.038, -0.17]}
				scale={[length - 0.1, 0.018, 0.018]}
			/>

			{/* Horizontal Hanging Rail Bar */}
			<mesh
				geometry={res.unitCylinder}
				material={res.steelMaterial}
				position={[0, barHeight, 0]}
				rotation={[0, 0, Math.PI / 2]}
				scale={[barRadius, totalBarLength, barRadius]}
				castShadow
			/>

			{/* Brushed-Gold Collar Rings & Matte-Black End Caps */}
			{[-1, 1].map((side) => (
				<group
					key={`cap-${side}`}
					position={[side * (totalBarLength / 2), barHeight, 0]}
				>
					<mesh
						geometry={res.unitCylinder}
						material={res.goldAccentMaterial}
						position={[-side * 0.008, 0, 0]}
						rotation={[0, 0, Math.PI / 2]}
						scale={[barRadius * 1.12, 0.01, barRadius * 1.12]}
					/>
					<mesh
						geometry={res.unitCylinder}
						material={res.steelMaterial}
						position={[side * 0.004, 0, 0]}
						rotation={[0, 0, Math.PI / 2]}
						scale={[barRadius * 1.06, 0.008, barRadius * 1.06]}
					/>
				</group>
			))}

			{/* Garments hung directly from the rail bar height */}
			<group position={[0, barHeight, 0]}>{children}</group>
		</group>
	);
}
