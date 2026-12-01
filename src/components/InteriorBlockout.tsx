import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
	INTERIOR_DEPTH,
	INTERIOR_HEIGHT,
	INTERIOR_WIDTH,
	PORTAL_WIDTH,
	VAEL_COLORS,
} from "../lib/consts";
import { useTextures } from "../lib/context/TextureContext";

export default function InteriorBlockout() {
	const { concreteWall, interiorStone } = useTextures();

	const materials = useMemo(() => {
		const stoneFloor = new THREE.MeshStandardMaterial({
			map: interiorStone,
			color: "#98989c",
			roughness: 0.78,
			metalness: 0.08,
		});

		const charcoalConcrete = new THREE.MeshStandardMaterial({
			map: concreteWall,
			color: "#8e8e94",
			roughness: 0.88,
			metalness: 0.05,
		});

		const matteBlack = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.black,
			roughness: 0.42,
			metalness: 0.82,
		});

		const darkPlinth = new THREE.MeshStandardMaterial({
			color: "#1e1e20",
			roughness: 0.72,
			metalness: 0.18,
		});

		const goldInlay = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.gold,
			roughness: 0.25,
			metalness: 0.9,
			emissive: new THREE.Color("#5a4419"),
			emissiveIntensity: 0.2,
		});

		const warmLightBar = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.warmWhite,
			emissive: new THREE.Color(VAEL_COLORS.warmLight),
			emissiveIntensity: 1.75,
			roughness: 0.25,
		});

		return {
			stoneFloor,
			charcoalConcrete,
			matteBlack,
			darkPlinth,
			goldInlay,
			warmLightBar,
		};
	}, [concreteWall, interiorStone]);

	useEffect(() => {
		return () => {
			Object.values(materials).forEach((m) => m.dispose());
		};
	}, [materials]);

	const centerZ = -INTERIOR_DEPTH / 2 - 0.28;
	const backZ = -INTERIOR_DEPTH - 0.28;
	const halfW = INTERIOR_WIDTH / 2;
	const returnWallWidth = (INTERIOR_WIDTH - PORTAL_WIDTH) / 2;
	const portalRibs = [-4.2, -9.2, -13.8];

	// Reserved architectural bays for Stage 2 clothing rails
	const railBays: { pos: [number, number, number]; size: [number, number] }[] =
		[
			{ pos: [-3.9, 0.02, -7.2], size: [1.5, 4.6] },
			{ pos: [3.9, 0.02, -7.2], size: [1.5, 4.6] },
			{ pos: [0, 0.02, -12.6], size: [4.6, 1.5] },
		];

	return (
		<group>
			{/* Grey Stone Floor */}
			<mesh
				position={[0, 0, centerZ]}
				rotation={[-Math.PI / 2, 0, 0]}
				receiveShadow
				material={materials.stoneFloor}
			>
				<planeGeometry args={[INTERIOR_WIDTH, INTERIOR_DEPTH]} />
			</mesh>

			{/* Matte Black Ceiling */}
			<mesh
				position={[0, INTERIOR_HEIGHT, centerZ]}
				rotation={[Math.PI / 2, 0, 0]}
				material={materials.matteBlack}
			>
				<planeGeometry args={[INTERIOR_WIDTH, INTERIOR_DEPTH]} />
			</mesh>

			{/* Charcoal Concrete Walls (Left, Right, Back, Interior Front Returns) */}
			<mesh
				position={[-halfW, INTERIOR_HEIGHT / 2, centerZ]}
				rotation={[0, Math.PI / 2, 0]}
				receiveShadow
				material={materials.charcoalConcrete}
			>
				<planeGeometry args={[INTERIOR_DEPTH, INTERIOR_HEIGHT]} />
			</mesh>
			<mesh
				position={[halfW, INTERIOR_HEIGHT / 2, centerZ]}
				rotation={[0, -Math.PI / 2, 0]}
				receiveShadow
				material={materials.charcoalConcrete}
			>
				<planeGeometry args={[INTERIOR_DEPTH, INTERIOR_HEIGHT]} />
			</mesh>
			<mesh
				position={[0, INTERIOR_HEIGHT / 2, backZ]}
				receiveShadow
				material={materials.charcoalConcrete}
			>
				<planeGeometry args={[INTERIOR_WIDTH, INTERIOR_HEIGHT]} />
			</mesh>
			{/* Interior Front Return Walls Flanking Doorway */}
			{[-1, 1].map((side) => (
				<mesh
					key={`return-${side}`}
					position={[
						side * (PORTAL_WIDTH / 2 + returnWallWidth / 2),
						INTERIOR_HEIGHT / 2,
						-0.29,
					]}
					rotation={[0, Math.PI, 0]}
					material={materials.charcoalConcrete}
				>
					<planeGeometry args={[returnWallWidth, INTERIOR_HEIGHT]} />
				</mesh>
			))}

			{/* Black Steel Architectural Rib Frames */}
			{portalRibs.map((z) => (
				<group key={`rib-${z}`} position={[0, 0, z]}>
					{/* Left column */}
					<mesh
						position={[-halfW + 0.14, INTERIOR_HEIGHT / 2, 0]}
						material={materials.matteBlack}
					>
						<boxGeometry args={[0.24, INTERIOR_HEIGHT, 0.24]} />
					</mesh>
					{/* Right column */}
					<mesh
						position={[halfW - 0.14, INTERIOR_HEIGHT / 2, 0]}
						material={materials.matteBlack}
					>
						<boxGeometry args={[0.24, INTERIOR_HEIGHT, 0.24]} />
					</mesh>
					{/* Overhead steel crossbeam */}
					<mesh
						position={[0, INTERIOR_HEIGHT - 0.14, 0]}
						material={materials.matteBlack}
					>
						<boxGeometry args={[INTERIOR_WIDTH, 0.24, 0.24]} />
					</mesh>
				</group>
			))}

			{/* Suspended Black Track Lighting Rails + Warm Linear Diffusers */}
			{[-3.9, 3.9].map((x) => (
				<group key={`track-${x}`} position={[x, INTERIOR_HEIGHT - 0.36, -7.2]}>
					<mesh material={materials.matteBlack}>
						<boxGeometry args={[0.1, 0.08, 5.4]} />
					</mesh>
					<mesh position={[0, -0.045, 0]} material={materials.warmLightBar}>
						<boxGeometry args={[0.04, 0.015, 5.1]} />
					</mesh>
				</group>
			))}
			{/* Rear Feature Track Light */}
			<group position={[0, INTERIOR_HEIGHT - 0.36, -12.6]}>
				<mesh material={materials.matteBlack}>
					<boxGeometry args={[5.2, 0.08, 0.1]} />
				</mesh>
				<mesh position={[0, -0.045, 0]} material={materials.warmLightBar}>
					<boxGeometry args={[4.9, 0.015, 0.04]} />
				</mesh>
			</group>

			{/* Reserved Display Zones for Clothing Rails (Floor Plinths + Gold Hairline Inlay) */}
			{railBays.map((bay, idx) => (
				<group key={`bay-${idx}`} position={bay.pos}>
					<mesh receiveShadow material={materials.darkPlinth}>
						<boxGeometry args={[bay.size[0], 0.04, bay.size[1]]} />
					</mesh>
					{/* Subtle recessed gold inlay border */}
					<mesh position={[0, 0.022, 0]} material={materials.goldInlay}>
						<boxGeometry args={[bay.size[0] - 0.16, 0.004, 0.02]} />
					</mesh>
				</group>
			))}

			{/* Rear Architectural Feature Backdrop Wall Accent */}
			<group position={[0, 2.2, backZ + 0.08]}>
				<mesh material={materials.matteBlack}>
					<boxGeometry args={[5.6, 3.4, 0.08]} />
				</mesh>
				<mesh position={[0, 1.72, 0.02]} material={materials.warmLightBar}>
					<boxGeometry args={[5.2, 0.03, 0.03]} />
				</mesh>
			</group>

			{/* Warm Architectural Interior Lighting */}
			{/* Central foyer & rail bay wash (visible through glass door from outside) */}
			<pointLight
				position={[0, 3.85, -5.2]}
				color={VAEL_COLORS.warmLight}
				intensity={22}
				distance={16}
				decay={1.6}
			/>
			{/* Rear showcase feature light */}
			<pointLight
				position={[0, 3.85, -12.4]}
				color="#ffe2b8"
				intensity={20}
				distance={15}
				decay={1.6}
			/>
		</group>
	);
}
