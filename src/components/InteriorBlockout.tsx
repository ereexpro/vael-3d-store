import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
	DISPLAY_RACKS,
	INITIAL_GARMENTS,
	INTERIOR_DEPTH,
	INTERIOR_HEIGHT,
	INTERIOR_WIDTH,
	PORTAL_WIDTH,
	VAEL_COLORS,
} from "../lib/consts";
import { useTextures } from "../lib/context/TextureContext";
import GarmentItem from "./GarmentItem";
import GarmentRack from "./GarmentRack";

export type InteriorBlockoutProps = {
	interactive?: boolean;
	onSelectGarment?: (garmentId: string) => void;
};

export default function InteriorBlockout({
	interactive = false,
	onSelectGarment,
}: InteriorBlockoutProps) {
	const { concreteWall, concreteBump, interiorStone, stoneBump } = useTextures();

	const materials = useMemo(() => {
		const stoneFloor = new THREE.MeshStandardMaterial({
			map: interiorStone,
			bumpMap: stoneBump,
			bumpScale: 0.008,
			color: "#9a9ca2",
			roughness: 0.66,
			metalness: 0.06,
		});

		const charcoalConcrete = new THREE.MeshStandardMaterial({
			map: concreteWall,
			bumpMap: concreteBump,
			bumpScale: 0.01,
			color: "#c8c9ce",
			roughness: 0.88,
			metalness: 0.03,
		});

		const matteBlack = new THREE.MeshStandardMaterial({
			color: "#111215",
			roughness: 0.42,
			metalness: 0.8,
		});

		const matteCeiling = new THREE.MeshStandardMaterial({
			color: "#222327",
			roughness: 0.98,
			metalness: 0.0,
		});

		const rearFeatureConcrete = new THREE.MeshStandardMaterial({
			map: concreteWall,
			bumpMap: concreteBump,
			bumpScale: 0.012,
			color: "#a2a4aa",
			roughness: 0.84,
			metalness: 0.04,
		});

		const darkPlinth = new THREE.MeshStandardMaterial({
			map: interiorStone,
			color: "#6a6c72",
			roughness: 0.68,
			metalness: 0.08,
		});

		const benchCushion = new THREE.MeshStandardMaterial({
			color: "#232429",
			bumpMap: concreteBump,
			bumpScale: 0.004,
			roughness: 0.94,
			metalness: 0.0,
		});

		const mirrorGlass = new THREE.MeshPhysicalMaterial({
			color: "#9aa2ab",
			roughness: 0.07,
			metalness: 0.94,
			clearcoat: 1.0,
			clearcoatRoughness: 0.05,
			envMapIntensity: 1.35,
		});

		const goldInlay = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.gold,
			roughness: 0.28,
			metalness: 0.9,
			emissive: new THREE.Color("#4a3712"),
			emissiveIntensity: 0.14,
		});

		const warmLightBar = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.warmWhite,
			emissive: new THREE.Color(VAEL_COLORS.warmLight),
			emissiveIntensity: 1.7,
			roughness: 0.3,
		});

		return {
			stoneFloor,
			charcoalConcrete,
			matteBlack,
			matteCeiling,
			rearFeatureConcrete,
			darkPlinth,
			benchCushion,
			mirrorGlass,
			goldInlay,
			warmLightBar,
		};
	}, [concreteBump, concreteWall, interiorStone, stoneBump]);

	const spotCanGeometry = useMemo(
		() => new THREE.CylinderGeometry(0.042, 0.048, 0.13, 12),
		[]
	);
	const spotLensGeometry = useMemo(
		() => new THREE.CylinderGeometry(0.033, 0.033, 0.012, 12),
		[]
	);
	const recessedBezelGeo = useMemo(
		() => new THREE.CylinderGeometry(0.068, 0.068, 0.014, 16),
		[]
	);
	const recessedCoreGeo = useMemo(
		() => new THREE.CylinderGeometry(0.044, 0.044, 0.016, 16),
		[]
	);

	useEffect(() => {
		return () => {
			spotCanGeometry.dispose();
			spotLensGeometry.dispose();
			recessedBezelGeo.dispose();
			recessedCoreGeo.dispose();
			Object.values(materials).forEach((m) => m.dispose());
		};
	}, [
		materials,
		recessedBezelGeo,
		recessedCoreGeo,
		spotCanGeometry,
		spotLensGeometry,
	]);

	const centerZ = -INTERIOR_DEPTH / 2 - 0.28;
	const backZ = -INTERIOR_DEPTH - 0.28;
	const halfW = INTERIOR_WIDTH / 2;
	const returnWallWidth = (INTERIOR_WIDTH - PORTAL_WIDTH) / 2;
	const portalRibs = [-4.2, -9.2, -13.8];

	// Display zone architectural plinths aligned with left, right, and rear racks
	const railBays: { pos: [number, number, number]; size: [number, number] }[] =
		[
			{ pos: [-3.85, 0.02, -8.2], size: [1.55, 3.2] },
			{ pos: [3.85, 0.02, -8.2], size: [1.55, 3.2] },
			{ pos: [0, 0.02, -12.6], size: [4.7, 1.55] },
		];

	// Track spotlight cans & ceiling recessed downlight grid
	const sideTrackCanOffsets = [-0.95, 0, 0.95];
	const rearTrackCanOffsets = [-1.45, -0.5, 0.5, 1.45];
	const recessedCeilingZ = [-3.0, -6.5, -10.2];

	return (
		<group>
			{/* Natural Dark Architectural Stone Floor */}
			<mesh
				position={[0, 0, centerZ]}
				rotation={[-Math.PI / 2, 0, 0]}
				receiveShadow
				material={materials.stoneFloor}
			>
				<planeGeometry args={[INTERIOR_WIDTH, INTERIOR_DEPTH]} />
			</mesh>

			{/* Perspective floor inlays subtly pull the eye toward the rear feature wall */}
			{[-5.15, 5.15].map((x) => (
				<mesh
					key={`gallery-perspective-inlay-${x}`}
					position={[x, 0.012, centerZ]}
					material={materials.goldInlay}
				>
					<boxGeometry args={[0.012, 0.003, INTERIOR_DEPTH - 1.1]} />
				</mesh>
			))}
			{/* Dark central circulation runner creates a quiet runway-like axis */}
			<mesh position={[0, 0.009, centerZ]} material={materials.matteBlack}>
				<boxGeometry args={[0.018, 0.002, INTERIOR_DEPTH - 1.1]} />
			</mesh>

			{/* Matte Industrial Ceiling */}
			<mesh
				position={[0, INTERIOR_HEIGHT, centerZ]}
				rotation={[Math.PI / 2, 0, 0]}
				material={materials.matteCeiling}
			>
				<planeGeometry args={[INTERIOR_WIDTH, INTERIOR_DEPTH]} />
			</mesh>

			{/* Longitudinal Ceiling Architectural Linear Light Coves */}
			{[-2.1, 2.1].map((x) => (
				<group
					key={`ceiling-cove-${x}`}
					position={[x, INTERIOR_HEIGHT - 0.025, -7.6]}
				>
					<mesh material={materials.matteBlack}>
						<boxGeometry args={[0.14, 0.04, 12.0]} />
					</mesh>
					<mesh position={[0, -0.022, 0]} material={materials.warmLightBar}>
						<boxGeometry args={[0.055, 0.012, 11.7]} />
					</mesh>
				</group>
			))}

			{/* Carefully Placed Recessed Architectural Ceiling Spotlights */}
			{recessedCeilingZ.map((z) =>
				[-1.35, 1.35].map((x) => (
					<group
						key={`recessed-${x}-${z}`}
						position={[x, INTERIOR_HEIGHT - 0.008, z]}
					>
						<mesh geometry={recessedBezelGeo} material={materials.matteBlack} />
						<mesh
							position={[0, -0.002, 0]}
							geometry={recessedCoreGeo}
							material={materials.warmLightBar}
						/>
					</group>
				))
			)}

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
			{/* Side-Wall Vertical Gallery Light Blades — subtle depth cues without extra lights */}
			{[-4.35, -10.75].map((z) =>
				[-1, 1].map((side) => (
					<group
						key={`side-gallery-blade-${side}-${z}`}
						position={[side * (halfW - 0.035), 2.25, z]}
					>
						<mesh material={materials.matteBlack}>
							<boxGeometry args={[0.055, 2.45, 0.18]} />
						</mesh>
						<mesh
							position={[-side * 0.031, 0, 0.094]}
						material={materials.warmLightBar}
						>
							<boxGeometry args={[0.012, 2.28, 0.012]} />
						</mesh>
						<mesh
							position={[-side * 0.032, 0, 0.102]}
							material={materials.goldInlay}
						>
							<boxGeometry args={[0.006, 2.34, 0.008]} />
						</mesh>
					</group>
				))
			)}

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

			{/* Architectural Matte-Black Steel Baseboard Skirting & Shadow-Gap Trims */}
			<mesh
				position={[-halfW + 0.012, 0.04, centerZ]}
				material={materials.matteBlack}
			>
				<boxGeometry args={[0.024, 0.08, INTERIOR_DEPTH]} />
			</mesh>
			<mesh
				position={[halfW - 0.012, 0.04, centerZ]}
				material={materials.matteBlack}
			>
				<boxGeometry args={[0.024, 0.08, INTERIOR_DEPTH]} />
			</mesh>
			<mesh
				position={[0, 0.04, backZ + 0.012]}
				material={materials.matteBlack}
			>
				<boxGeometry args={[INTERIOR_WIDTH, 0.08, 0.024]} />
			</mesh>
			{/* Corner Steel Angle Reveals at Rear Wall Intersections */}
			{[-1, 1].map((side) => (
				<mesh
					key={`corner-trim-${side}`}
					position={[side * (halfW - 0.02), INTERIOR_HEIGHT / 2, backZ + 0.02]}
					material={materials.matteBlack}
				>
					<boxGeometry args={[0.04, INTERIOR_HEIGHT, 0.04]} />
				</mesh>
			))}

			{/* Black Steel Architectural Rib Frames with Subtle Gold Reveal Trim */}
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
					{/* Restrained brushed-gold hairline reveal on column inside faces */}
					<mesh
						position={[-halfW + 0.265, INTERIOR_HEIGHT / 2, 0]}
						material={materials.goldInlay}
					>
						<boxGeometry args={[0.008, INTERIOR_HEIGHT - 0.36, 0.022]} />
					</mesh>
					<mesh
						position={[halfW - 0.265, INTERIOR_HEIGHT / 2, 0]}
						material={materials.goldInlay}
					>
						<boxGeometry args={[0.008, INTERIOR_HEIGHT - 0.36, 0.022]} />
					</mesh>
				</group>
			))}

			{/* Suspended Black Track Lighting Rails + Warm Linear Diffusers + Spot Cans */}
			{[-3.85, 3.85].map((x) => (
				<group key={`track-${x}`} position={[x, INTERIOR_HEIGHT - 0.36, -8.2]}>
					<mesh material={materials.matteBlack}>
						<boxGeometry args={[0.1, 0.08, 3.8]} />
					</mesh>
					<mesh position={[0, -0.045, 0]} material={materials.warmLightBar}>
						<boxGeometry args={[0.04, 0.015, 3.5]} />
					</mesh>
					{sideTrackCanOffsets.map((zOff) => (
						<group
							key={`side-can-${x}-${zOff}`}
							position={[0, -0.09, zOff]}
							rotation={[0, 0, x < 0 ? -0.28 : 0.28]}
						>
							<mesh geometry={spotCanGeometry} material={materials.matteBlack} />
							<mesh
								position={[0, -0.068, 0]}
								geometry={spotLensGeometry}
								material={materials.warmLightBar}
							/>
						</group>
					))}
				</group>
			))}
			{/* Rear Feature Track Light + Spot Cans */}
			<group position={[0, INTERIOR_HEIGHT - 0.36, -12.6]}>
				<mesh material={materials.matteBlack}>
					<boxGeometry args={[5.2, 0.08, 0.1]} />
				</mesh>
				<mesh position={[0, -0.045, 0]} material={materials.warmLightBar}>
					<boxGeometry args={[4.9, 0.015, 0.04]} />
				</mesh>
				{rearTrackCanOffsets.map((xOff) => (
					<group
						key={`rear-can-${xOff}`}
						position={[xOff, -0.09, 0]}
						rotation={[-0.24, 0, 0]}
					>
						<mesh geometry={spotCanGeometry} material={materials.matteBlack} />
						<mesh
							position={[0, -0.068, 0]}
							geometry={spotLensGeometry}
							material={materials.warmLightBar}
						/>
					</group>
				))}
			</group>

			{/* Refined Display Zone Floor Plinths + Full Brushed-Gold Perimeter Trim */}
			{railBays.map((bay, idx) => (
				<group key={`bay-${idx}`} position={bay.pos}>
					<mesh receiveShadow material={materials.darkPlinth}>
						<boxGeometry args={[bay.size[0], 0.04, bay.size[1]]} />
					</mesh>
					{/* Matte-black bevel edge curb */}
					<mesh position={[0, -0.008, 0]} material={materials.matteBlack}>
						<boxGeometry args={[bay.size[0] + 0.03, 0.022, bay.size[1] + 0.03]} />
					</mesh>
					{/* Front & back perimeter gold hairline inlays */}
					<mesh
						position={[0, 0.021, bay.size[1] / 2 - 0.03]}
						material={materials.goldInlay}
					>
						<boxGeometry args={[bay.size[0] - 0.04, 0.004, 0.014]} />
					</mesh>
					<mesh
						position={[0, 0.021, -bay.size[1] / 2 + 0.03]}
						material={materials.goldInlay}
					>
						<boxGeometry args={[bay.size[0] - 0.04, 0.004, 0.014]} />
					</mesh>
					{/* Left & right perimeter gold hairline inlays */}
					<mesh
						position={[-bay.size[0] / 2 + 0.03, 0.021, 0]}
						material={materials.goldInlay}
					>
						<boxGeometry args={[0.014, 0.004, bay.size[1] - 0.04]} />
					</mesh>
					<mesh
						position={[bay.size[0] / 2 - 0.03, 0.021, 0]}
						material={materials.goldInlay}
					>
						<boxGeometry args={[0.014, 0.004, bay.size[1] - 0.04]} />
					</mesh>
				</group>
			))}

			{/* Clothing Rails & Interactive Streetwear Garments */}
			{DISPLAY_RACKS.map((rack) => {
				const rackGarments = INITIAL_GARMENTS.filter(
					(g) => g.rackId === rack.id
				);
				return (
					<GarmentRack
						key={rack.id}
						position={rack.position}
						rotationY={rack.rotationY}
						length={rack.length}
						barHeight={rack.barHeight}
					>
						{rackGarments.map((garment) => (
							<GarmentItem
								key={garment.id}
								garment={garment}
								position={[garment.offsetX, 0, 0]}
								interactive={interactive}
								onSelect={onSelectGarment}
							/>
						))}
					</GarmentRack>
				);
			})}

			{/* Premium Rear Feature Brand Wall */}
			<group position={[0, 0, backZ + 0.08]}>
				{/* Refined charcoal concrete feature monolith */}
				<mesh
					position={[0, 2.25, 0]}
					receiveShadow
					material={materials.rearFeatureConcrete}
				>
					<boxGeometry args={[6.4, 3.85, 0.08]} />
				</mesh>

				{/* Matte-black steel framing pilasters & top cornice */}
				<mesh position={[-3.25, 2.25, 0.02]} material={materials.matteBlack}>
					<boxGeometry args={[0.1, 3.9, 0.12]} />
				</mesh>
				<mesh position={[3.25, 2.25, 0.02]} material={materials.matteBlack}>
					<boxGeometry args={[0.1, 3.9, 0.12]} />
				</mesh>
				<mesh position={[0, 4.18, 0.02]} material={materials.matteBlack}>
					<boxGeometry args={[6.6, 0.08, 0.12]} />
				</mesh>

				{/* Restrained brushed-gold architectural framing inlays */}
				<mesh position={[-3.18, 2.25, 0.045]} material={materials.goldInlay}>
					<boxGeometry args={[0.014, 3.78, 0.012]} />
				</mesh>
				<mesh position={[3.18, 2.25, 0.045]} material={materials.goldInlay}>
					<boxGeometry args={[0.014, 3.78, 0.012]} />
				</mesh>
				<mesh position={[0, 4.12, 0.045]} material={materials.goldInlay}>
					<boxGeometry args={[6.36, 0.014, 0.012]} />
				</mesh>
				<mesh position={[0, 0.34, 0.045]} material={materials.goldInlay}>
					<boxGeometry args={[6.36, 0.012, 0.012]} />
				</mesh>

				{/* Warm architectural grazing coves */}
				<mesh position={[0, 4.07, 0.045]} material={materials.warmLightBar}>
					<boxGeometry args={[5.8, 0.024, 0.024]} />
				</mesh>
				<mesh position={[0, 0.3, 0.045]} material={materials.warmLightBar}>
					<boxGeometry args={[5.8, 0.016, 0.02]} />
				</mesh>

				{/* Reserved interior brand panel — intentionally blank until the official logo is supplied */}
				<group position={[0, 2.92, 0.06]}>
					<mesh material={materials.matteBlack}>
						<boxGeometry args={[4.25, 1.55, 0.08]} />
					</mesh>
					{[
						{ position: [0, 0.74, 0.046], size: [4.12, 0.012, 0.012] },
						{ position: [0, -0.74, 0.046], size: [4.12, 0.012, 0.012] },
						{ position: [-2.07, 0, 0.046], size: [0.012, 1.48, 0.012] },
						{ position: [2.07, 0, 0.046], size: [0.012, 1.48, 0.012] },
					].map((edge, index) => (
						<mesh key={index} position={edge.position as [number, number, number]} material={materials.goldInlay}>
							<boxGeometry args={edge.size as [number, number, number]} />
						</mesh>
					))}
				</group>
			</group>

			{/* Premium Retail Detail 1: One Full-Height Architectural Fitting Mirror (Rear-Right) */}
			<group position={[4.58, 0, backZ + 0.12]}>
				{/* Stone plinth base */}
				<mesh
					position={[0, 0.03, 0.06]}
					receiveShadow
					material={materials.darkPlinth}
				>
					<boxGeometry args={[1.28, 0.06, 0.24]} />
				</mesh>
				{/* Matte-black outer steel frame */}
				<mesh
					position={[0, 1.54, 0]}
					castShadow
					material={materials.matteBlack}
				>
					<boxGeometry args={[1.2, 2.96, 0.06]} />
				</mesh>
				{/* Subtle brushed-gold inner fillet */}
				<mesh position={[0, 1.54, 0.018]} material={materials.goldInlay}>
					<boxGeometry args={[1.12, 2.88, 0.028]} />
				</mesh>
				{/* Mirror glass pane */}
				<mesh position={[0, 1.54, 0.036]} material={materials.mirrorGlass}>
					<boxGeometry args={[1.08, 2.84, 0.012]} />
				</mesh>
				{/* Subtle vertical warm backlit edge glow */}
				<mesh position={[-0.615, 1.54, -0.015]} material={materials.warmLightBar}>
					<boxGeometry args={[0.014, 2.86, 0.012]} />
				</mesh>
				<mesh position={[0.615, 1.54, -0.015]} material={materials.warmLightBar}>
					<boxGeometry args={[0.014, 2.86, 0.012]} />
				</mesh>
			</group>

			{/* Small Environmental Detail: Monolithic Stone Pedestal & Brushed-Gold Valet Tray beside Mirror */}
			<group position={[5.62, 0, backZ + 0.44]}>
				<mesh
					position={[0, 0.29, 0]}
					castShadow
					receiveShadow
					material={materials.darkPlinth}
				>
					<boxGeometry args={[0.38, 0.58, 0.38]} />
				</mesh>
				<mesh position={[0, 0.583, 0]} material={materials.matteBlack}>
					<boxGeometry args={[0.4, 0.01, 0.4]} />
				</mesh>
				<mesh position={[0, 0.594, 0]} material={materials.goldInlay}>
					<boxGeometry args={[0.22, 0.01, 0.14]} />
				</mesh>
			</group>

			{/* Premium Retail Detail 2: One Refined Architectural Seating Bench (Rear-Left) */}
			<group position={[-4.65, 0, backZ + 1.05]}>
				{/* Matte-black steel sled leg frames */}
				{[-0.66, 0.66].map((xLeg) => (
					<group key={`bench-leg-${xLeg}`} position={[xLeg, 0, 0]}>
						<mesh
							position={[0, 0.012, 0]}
							receiveShadow
							material={materials.matteBlack}
						>
							<boxGeometry args={[0.04, 0.024, 0.46]} />
						</mesh>
						<mesh position={[0, 0.16, -0.18]} material={materials.matteBlack}>
							<boxGeometry args={[0.036, 0.3, 0.036]} />
						</mesh>
						<mesh position={[0, 0.16, 0.18]} material={materials.matteBlack}>
							<boxGeometry args={[0.036, 0.3, 0.036]} />
						</mesh>
					</group>
				))}
				{/* Longitudinal steel stretcher bar */}
				<mesh position={[0, 0.14, 0]} material={materials.matteBlack}>
					<boxGeometry args={[1.34, 0.026, 0.036]} />
				</mesh>
				{/* Honed stone structural seat plinth */}
				<mesh
					position={[0, 0.33, 0]}
					castShadow
					receiveShadow
					material={materials.darkPlinth}
				>
					<boxGeometry args={[1.64, 0.055, 0.48]} />
				</mesh>
				{/* Restrained brushed-gold reveal trim */}
				<mesh position={[0, 0.36, 0.236]} material={materials.goldInlay}>
					<boxGeometry args={[1.62, 0.008, 0.008]} />
				</mesh>
				{/* Tailored dark charcoal matte fabric cushion */}
				<mesh
					position={[0, 0.405, 0]}
					castShadow
					receiveShadow
					material={materials.benchCushion}
				>
					<boxGeometry args={[1.56, 0.09, 0.44]} />
				</mesh>
			</group>

			{/* Bright & Balanced Warm-White Luxury Gallery Lighting */}
			{/* 1. Central gallery ceiling fill */}
			<pointLight
				position={[0, 3.9, -5.2]}
				color="#fff2df"
				intensity={22}
				distance={19}
				decay={1.45}
			/>
			{/* 2. Front entrance foyer fill */}
			<pointLight
				position={[0, 3.5, -2.0]}
				color="#ffe9cb"
				intensity={12}
				distance={13}
				decay={1.55}
			/>
			{/* 3. Left display rack key spotlight */}
			<pointLight
				position={[-2.15, 3.45, -7.8]}
				color="#fff1d8"
				intensity={15}
				distance={11.5}
				decay={1.5}
			/>
			{/* 4. Right display rack key spotlight */}
			<pointLight
				position={[2.15, 3.45, -7.8]}
				color="#fff1d8"
				intensity={15}
				distance={11.5}
				decay={1.5}
			/>
			{/* 5. Rear showcase & feature brand wall key */}
			<pointLight
				position={[0, 3.55, -10.8]}
				color="#ffecd2"
				intensity={24}
				distance={16}
				decay={1.45}
			/>
		</group>
	);
}
