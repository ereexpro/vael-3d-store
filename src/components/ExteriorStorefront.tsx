import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Text } from "@react-three/drei";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import {
	DOOR_HEIGHT,
	DOOR_OPEN_ANGLE,
	DOOR_THICKNESS,
	DOOR_WIDTH,
	FACADE_DEPTH,
	FACADE_HEIGHT,
	FACADE_WIDTH,
	PORTAL_HEIGHT,
	PORTAL_WIDTH,
	VAEL_COLORS,
} from "../lib/consts";
import { useTextures } from "../lib/context/TextureContext";
import { ScenePhase } from "../lib/models";

export default function ExteriorStorefront({
	phase,
	onDoorClick,
}: {
	phase: ScenePhase;
	onDoorClick: () => void;
}) {
	const { concreteWall, concreteBump, plazaStone, stoneBump } = useTextures();
	const leftDoorPivotRef = useRef<THREE.Group>(null);
	const rightDoorPivotRef = useRef<THREE.Group>(null);
	const handleMatRef = useRef<THREE.MeshStandardMaterial>(null);
	const [doorHovered, setDoorHovered] = useState(false);

	const materials = useMemo(() => {
		const facadeConcrete = new THREE.MeshStandardMaterial({
			map: concreteWall,
			bumpMap: concreteBump,
			bumpScale: 0.038,
			// Keep the albedo tint close to neutral: the procedural concrete map already carries the dark graphite tone.
			// Multiplying it by near-black would crush its mineral detail into a flat silhouette.
			color: "#c8c2b8",
			roughness: 0.84,
			metalness: 0.12,
		});

		const blackSteel = new THREE.MeshStandardMaterial({
			color: "#08090A",
			roughness: 0.3,
			metalness: 0.72,
		});

		const darkTrim = new THREE.MeshStandardMaterial({
			color: "#121212",
			roughness: 0.48,
			metalness: 0.58,
		});

		const goldSign = new THREE.MeshStandardMaterial({
			color: "#C6A45A",
			roughness: 0.28,
			metalness: 0.88,
		});

		// Smoked architectural glazing: darker body, crisp reflections and controlled transparency.
		const glassDoor = new THREE.MeshPhysicalMaterial({
			color: "#9da69f",
			roughness: 0.16,
			metalness: 0,
			ior: 1.48,
			thickness: 0.018,
			transmission: 0.68,
			attenuationColor: new THREE.Color("#d2d8cf"),
			attenuationDistance: 16,
			envMapIntensity: 0.72,
			clearcoat: 0.72,
			clearcoatRoughness: 0.07,
			transparent: false,
			opacity: 1,
			depthWrite: true,
			side: THREE.DoubleSide,
		});

		// Clear entrance glazing: keep the interior visible while retaining subtle reflections.
		const clearDoorGlass = new THREE.MeshPhysicalMaterial({
			color: "#eef0e9",
			roughness: 0.1,
			metalness: 0,
			ior: 1.48,
			thickness: 0.01,
			transmission: 0.92,
			attenuationColor: new THREE.Color("#f1eee3"),
			attenuationDistance: 28,
			envMapIntensity: 0.62,
			clearcoat: 0.7,
			clearcoatRoughness: 0.055,
			transparent: false,
			opacity: 1,
			depthWrite: true,
			side: THREE.DoubleSide,
		});

		const warmCove = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.warmWhite,
			emissive: new THREE.Color(VAEL_COLORS.warmLight),
			emissiveIntensity: 1.75,
			roughness: 0.3,
		});

		const springLeaf = new THREE.MeshStandardMaterial({
			color: "#526b49",
			roughness: 0.92,
		});
		const springPetal = new THREE.MeshStandardMaterial({
			color: "#e6c3b2",
			roughness: 0.86,
		});
		const springCream = new THREE.MeshStandardMaterial({
			color: "#eee3c8",
			roughness: 0.88,
		});
		const planterStone = new THREE.MeshStandardMaterial({
			color: "#242320",
			roughness: 0.82,
			metalness: 0.08,
		});

		const plazaMat = new THREE.MeshStandardMaterial({
			map: plazaStone,
			bumpMap: stoneBump,
			bumpScale: 0.016,
			// The generated stone map is already dark; a neutral tint preserves its slab grain and joints.
			color: "#c8c8c8",
			roughness: 0.88,
			metalness: 0.08,
		});

		return {
			facadeConcrete,
			blackSteel,
			darkTrim,
			goldSign,
			glassDoor,
			clearDoorGlass,
			warmCove,
			springLeaf,
			springPetal,
			springCream,
			planterStone,
			plazaMat,
		};
	}, [concreteBump, concreteWall, plazaStone, stoneBump]);

	useEffect(() => {
		return () => {
			Object.values(materials).forEach((m) => m.dispose());
		};
	}, [materials]);

	const doorOpenStartRef = useRef<number | null>(null);

	useEffect(() => {
		if (phase !== "exterior") {
			setDoorHovered(false);
			if (doorOpenStartRef.current === null) {
				doorOpenStartRef.current = performance.now();
			}
		} else {
			doorOpenStartRef.current = null;
		}
	}, [phase]);

	useEffect(() => {
		document.body.style.cursor =
			doorHovered && phase === "exterior" ? "pointer" : "auto";
		return () => {
			document.body.style.cursor = "auto";
		};
	}, [doorHovered, phase]);

	useFrame((_, rawDelta) => {
		const delta = Math.min(rawDelta, 0.15);
		const doorPivots = [
			{ ref: leftDoorPivotRef, direction: 1 },
			{ ref: rightDoorPivotRef, direction: -1 },
		];
		for (const door of doorPivots) {
			if (!door.ref.current) continue;
			const targetRotation =
				phase === "exterior"
					? (doorHovered ? door.direction * 0.025 : 0)
					: door.direction *
						DOOR_OPEN_ANGLE *
						(1 -
							Math.pow(
								1 -
									THREE.MathUtils.clamp(
										(performance.now() -
											(doorOpenStartRef.current ?? performance.now())) /
											1050,
										0,
										1
									),
								3
							));
			door.ref.current.rotation.y = THREE.MathUtils.damp(
				door.ref.current.rotation.y,
				targetRotation,
				phase === "exterior" ? 5.5 : 12,
				delta
			);
		}
		if (handleMatRef.current) {
			const targetEmissive = doorHovered && phase === "exterior" ? 0.55 : 0.2;
			handleMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
				handleMatRef.current.emissiveIntensity,
				targetEmissive,
				8,
				delta
			);
		}
	});

	const handleTriggerDoor = (e: ThreeEvent<MouseEvent>) => {
		e.stopPropagation();
		if (phase === "exterior") {
			onDoorClick();
		}
	};

	const outerPierWidth = 1.12;
	const outerPierCenter = FACADE_WIDTH / 2 - outerPierWidth / 2;
	const innerPierWidth = 0.42;
	const innerPierCenter = PORTAL_WIDTH / 2 + innerPierWidth / 2;
	const displayGlassWidth = 3.88;
	const displayGlassCenter = 3.98;
	const displayGlassHeight = 4.18;
	const displayGlassY = 2.42;
	const sidelightWidth = (PORTAL_WIDTH - 0.14 - DOOR_WIDTH) / 2;

	return (
		<group>
			{/* Grounded stone podium: a projecting base gives the facade a believable street-level weight */}
			<mesh position={[0, 0.16, 0.035]} castShadow receiveShadow material={materials.facadeConcrete}>
				<boxGeometry args={[14.36, 0.32, 0.78]} />
			</mesh>
			<mesh position={[0, 0.335, 0.075]} material={materials.blackSteel}>
				<boxGeometry args={[14.12, 0.035, 0.82]} />
			</mesh>
			{/* VAEL flagship massing: a second architectural volume rises above the retail level */}
			{/* Split stone massing leaves a real recessed aperture behind the upper glazing. */}
			{([-1, 1] as const).map((side) => (
				<mesh key={`upper-window-side-mass-${side}`} position={[side * 7.42, 7.48, -0.72]} castShadow receiveShadow material={materials.facadeConcrete}>
					<boxGeometry args={[2.36, 3.76, 2.45]} />
				</mesh>
			))}
			<mesh position={[0, 6.085, -0.72]} castShadow receiveShadow material={materials.facadeConcrete}>
				<boxGeometry args={[12.48, 0.97, 2.45]} />
			</mesh>
			<mesh position={[0, 8.975, -0.72]} castShadow receiveShadow material={materials.facadeConcrete}>
				<boxGeometry args={[12.48, 0.77, 2.45]} />
			</mesh>
			{/* A projecting upper cornice and shadow reveal separate the building's architectural levels */}
			<mesh position={[0, 9.42, -0.69]} castShadow material={materials.facadeConcrete}>
				<boxGeometry args={[17.62, 0.18, 2.82]} />
			</mesh>
			<mesh position={[0, 5.66, 0.12]} material={materials.blackSteel}>
				<boxGeometry args={[17.42, 0.055, 2.58]} />
			</mesh>
			<mesh position={[0, 5.78, -0.72]} material={materials.facadeConcrete}>
				<boxGeometry args={[17.36, 0.16, 2.62]} />
			</mesh>
			{/* Deep stone cheeks make the upper window read as a recessed architectural opening */}
			{([-1, 1] as const).map((side) => (
				<mesh key={`upper-window-cheek-${side}`} position={[side * 6.48, 7.48, 0.56]} castShadow material={materials.facadeConcrete}>
					<boxGeometry args={[0.28, 3.42, 0.62]} />
				</mesh>
			))}
			{/* Deep upper-level glazing, set back into the stone mass */}
			<mesh position={[0, 7.58, 0.525]} material={materials.blackSteel}>
				<boxGeometry args={[12.8, 2.35, 0.055]} />
			</mesh>
			<mesh position={[0, 7.58, 0.565]} material={materials.glassDoor} renderOrder={2}>
				<boxGeometry args={[12.48, 2.02, 0.025]} />
			</mesh>
			{/* Slim curtain-wall mullions give the upper glazing a buildable architectural scale. */}
			{[-5, -2.5, 2.5, 5].map((x) => (
				<mesh key={`upper-glass-mullion-${x}`} position={[x, 7.58, 0.615]} material={materials.blackSteel}>
					<boxGeometry args={[0.045, 2.02, 0.075]} />
				</mesh>
			))}
			<mesh position={[0, 7.58, 0.615]} material={materials.blackSteel}>
				<boxGeometry args={[12.48, 0.045, 0.075]} />
			</mesh>
			{/* Vertical stone fins give the upper facade scale and a strong architectural rhythm */}
			{[-7.65, -5.15, -2.65, 0, 2.65, 5.15, 7.65].map((x) => (
				<mesh key={`upper-facade-fin-${x}`} position={[x, 7.48, 0.64]} castShadow material={materials.facadeConcrete}>
					<boxGeometry args={[0.19, 3.76, 0.38]} />
				</mesh>
			))}
			{/* Attached mixed-height city blocks: continuous party walls remove exposed white gaps */}
			{([-1, 1] as const).map((side) => (
				<group key={`context-building-${side}`} position={[side * 12.05, 0, -0.82]}>
					<mesh position={[0, 6.3, -0.05]} castShadow receiveShadow material={materials.facadeConcrete}>
						<boxGeometry args={[10.1, 12.6, 2.2]} />
					</mesh>
					<mesh position={[0, 6.45, 1.08]} material={materials.blackSteel}>
						<boxGeometry args={[8.95, 10.4, 0.06]} />
					</mesh>
					{[3.45, 5.85, 8.25, 10.65].map((y) => (
						<mesh key={`context-window-${side}-${y}`} position={[0, y, 1.125]} material={materials.glassDoor}>
							<boxGeometry args={[8.72, 1.62, 0.025]} />
						</mesh>
					))}
					{[-3.1, -1.05, 1.05, 3.1].map((x) => (
						<mesh key={`context-pier-${side}-${x}`} position={[x, 6.3, 1.16]} material={materials.facadeConcrete}>
							<boxGeometry args={[0.16, 12.6, 0.22]} />
						</mesh>
					))}
					<mesh position={[0, 12.62, 0.04]} material={materials.blackSteel}>
						<boxGeometry args={[10.28, 0.16, 2.45]} />
					</mesh>
				</group>
			))}
			{/* Continuous street edge: curb, asphalt carriageway and pedestrian paving */}
			<mesh position={[0, 0.025, 5.25]} material={materials.blackSteel}>
				<boxGeometry args={[52, 0.05, 0.22]} />
			</mesh>
			<mesh position={[0, 0.012, 8.9]} material={materials.darkTrim}>
				<boxGeometry args={[52, 0.018, 7.0]} />
			</mesh>
			{[-18, -12, -6, 0, 6, 12, 18].map((x) => (
				<mesh key={`street-mark-${x}`} position={[x, 0.024, 9.0]} material={materials.warmCove}>
					<boxGeometry args={[2.4, 0.008, 0.075]} />
				</mesh>
			))}
			{/* Street lamps anchor the building to the public realm */}
			{[-19, 19].map((x) => (
				<group key={`street-lamp-${x}`} position={[x, 0, 4.6]}>
					<mesh position={[0, 3.15, 0]} material={materials.blackSteel}>
						<cylinderGeometry args={[0.075, 0.11, 6.3, 8]} />
					</mesh>
					<mesh position={[0, 6.35, 0]} material={materials.warmCove}>
						<boxGeometry args={[0.42, 0.12, 0.42]} />
					</mesh>
				</group>
			))}
			{/* Spring street planting: restrained planters and blossom trees, kept outside the entrance sightline */}
			{([-1, 1] as const).map((side) => (
				<group key={`spring-planter-${side}`} position={[side * 9.45, 0, 3.55]}>
					<mesh position={[0, 0.24, 0]} castShadow receiveShadow material={materials.planterStone}>
						<boxGeometry args={[3.25, 0.48, 1.05]} />
					</mesh>
					<mesh position={[0, 0.49, 0]} material={materials.springLeaf}>
						<boxGeometry args={[3.02, 0.06, 0.82]} />
					</mesh>
					{[-1.05, -0.35, 0.35, 1.05].map((x, i) => (
						<group key={`shrub-${side}-${i}`} position={[x, 0.72 + (i % 2) * 0.08, 0]}>
							<mesh material={materials.springLeaf}>
								<sphereGeometry args={[0.38, 7, 6]} />
							</mesh>
							<mesh position={[0.14, 0.22, 0.16]} material={i % 2 ? materials.springPetal : materials.springCream}>
								<sphereGeometry args={[0.075, 6, 5]} />
							</mesh>
						</group>
					))}
				</group>
			))}
			{([-1, 1] as const).map((side) => (
				<group key={`spring-tree-${side}`} position={[side * 16.25, 0, 3.7]}>
					<mesh position={[0, 1.65, 0]} castShadow material={materials.darkTrim}>
						<cylinderGeometry args={[0.16, 0.24, 3.3, 7]} />
					</mesh>
					{[
						[-0.62, 3.2, 0],
						[0.12, 3.65, 0.12],
						[0.68, 3.12, -0.08],
						[0, 4.18, -0.12],
					].map(([x, y, z], i) => (
						<group key={`canopy-${side}-${i}`} position={[x, y, z]}>
							<mesh castShadow material={materials.springLeaf}>
								<sphereGeometry args={[0.92, 8, 7]} />
							</mesh>
							<mesh position={[0.48, 0.28, 0.18]} material={i % 2 ? materials.springCream : materials.springPetal}>
								<sphereGeometry args={[0.12, 6, 5]} />
							</mesh>
						</group>
					))}
				</group>
			))}

			{/* Exterior Dark Stone Plaza */}
			<mesh
				position={[0, -0.005, 16]}
				rotation={[-Math.PI / 2, 0, 0]}
				receiveShadow
				material={materials.plazaMat}
			>
				<planeGeometry args={[48, 32]} />
			</mesh>

			{/* Broad mineral-stone approach apron with restrained construction joints */}
			<mesh position={[0, 0.008, 1.85]} receiveShadow material={materials.plazaMat}>
				<boxGeometry args={[8.8, 0.016, 3.6]} />
			</mesh>
			{[-2.2, 0, 2.2].map((x) => (
				<mesh key={"apron-joint-x-" + x} position={[x, 0.017, 1.85]} material={materials.darkTrim}>
					<boxGeometry args={[0.008, 0.002, 3.56]} />
				</mesh>
			))}
			{[0.95, 2.05, 3.15].map((z) => (
				<mesh key={"apron-joint-z-" + z} position={[0, 0.017, z]} material={materials.darkTrim}>
					<boxGeometry args={[8.76, 0.002, 0.008]} />
				</mesh>
			))}
			{/* Recessed dark-stone threshold and flush drainage slot */}
			<mesh position={[0, 0.018, 0.02]} material={materials.blackSteel}>
				<boxGeometry args={[PORTAL_WIDTH + 0.18, 0.022, 0.58]} />
			</mesh>
			<mesh position={[0, 0.019, 0.56]} material={materials.blackSteel}>
				<boxGeometry args={[FACADE_WIDTH - 2.2, 0.004, 0.035]} />
			</mesh>

			{/* Rebuilt facade: solid end piers, slim portal returns and a continuous upper stone beam */}
			{[-1, 1].map((side) => (
				<mesh key={`outer-stone-pier-${side}`} position={[side * outerPierCenter, FACADE_HEIGHT / 2, 0]} castShadow receiveShadow material={materials.facadeConcrete}>
					<boxGeometry args={[outerPierWidth, FACADE_HEIGHT, FACADE_DEPTH]} />
				</mesh>
			))}
			{[-1, 1].map((side) => (
				<mesh key={`inner-stone-return-${side}`} position={[side * innerPierCenter, 2.38, 0]} castShadow receiveShadow material={materials.facadeConcrete}>
					<boxGeometry args={[innerPierWidth, 4.76, FACADE_DEPTH]} />
				</mesh>
			))}
			<mesh position={[0, 5.18, 0]} castShadow receiveShadow material={materials.facadeConcrete}>
				<boxGeometry args={[FACADE_WIDTH, 0.84, FACADE_DEPTH]} />
			</mesh>

			{/* Full-height fixed display glazing: the storefront is now visibly a fashion boutique */}
			{[-1, 1].map((side) => (
				<group key={`showcase-glazing-${side}`}>
					<mesh position={[side * displayGlassCenter, displayGlassY, 0.012]} material={materials.glassDoor} renderOrder={2}>
						<boxGeometry args={[displayGlassWidth, displayGlassHeight, 0.035]} />
					</mesh>
					{[-1, 1].map((edge) => (
						<mesh key={`showcase-edge-${side}-${edge}`} position={[side * displayGlassCenter + edge * (displayGlassWidth / 2), displayGlassY, 0.045]} material={materials.blackSteel}>
							<boxGeometry args={[0.045, displayGlassHeight + 0.06, 0.07]} />
						</mesh>
					))}
					<mesh position={[side * displayGlassCenter, 0.31, 0.055]} material={materials.blackSteel}>
						<boxGeometry args={[displayGlassWidth, 0.12, 0.12]} />
					</mesh>
					<mesh position={[side * displayGlassCenter, 4.53, 0.045]} material={materials.blackSteel}>
						<boxGeometry args={[displayGlassWidth, 0.045, 0.07]} />
					</mesh>
					<mesh position={[side * displayGlassCenter, displayGlassY, 0.052]} material={materials.blackSteel}>
						<boxGeometry args={[0.035, displayGlassHeight, 0.065]} />
					</mesh>
				</group>
			))}
			{[-1, 1].map((side) => (
				<mesh key={`showcase-sill-${side}`} position={[side * displayGlassCenter, 0.13, 0.035]} material={materials.blackSteel}>
					<boxGeometry args={[displayGlassWidth + 0.08, 0.22, 0.16]} />
				</mesh>
			))}
			{/* Minimal dark canopy edge creates a real shadow line */}
			<mesh position={[0, 5.57, 0.015]} material={materials.blackSteel}>
				<boxGeometry args={[FACADE_WIDTH + 0.08, 0.06, FACADE_DEPTH + 0.08]} />
			</mesh>

			{/* Black Steel Entrance Portal Surround */}
			{/* Left Jamb */}
			<mesh
				position={[-PORTAL_WIDTH / 2 + 0.04, PORTAL_HEIGHT / 2, 0]}
				castShadow
				material={materials.blackSteel}
			>
				<boxGeometry args={[0.08, PORTAL_HEIGHT, FACADE_DEPTH + 0.08]} />
			</mesh>
			{/* Right Jamb */}
			<mesh
				position={[PORTAL_WIDTH / 2 - 0.04, PORTAL_HEIGHT / 2, 0]}
				castShadow
				material={materials.blackSteel}
			>
				<boxGeometry args={[0.08, PORTAL_HEIGHT, FACADE_DEPTH + 0.08]} />
			</mesh>
			{/* Portal Header & Canopy Soffit */}
			<mesh
				position={[0, PORTAL_HEIGHT - 0.04, 0.08]}
				castShadow
				material={materials.blackSteel}
			>
				<boxGeometry args={[PORTAL_WIDTH + 0.16, 0.1, FACADE_DEPTH + 0.28]} />
			</mesh>
			{/* Transom Horizontal Bar */}
			<mesh
				position={[0, DOOR_HEIGHT + 0.04, 0]}
				material={materials.blackSteel}
			>
				<boxGeometry args={[PORTAL_WIDTH - 0.12, 0.06, 0.12]} />
			</mesh>

			{/* Warm Recessed Portal Soffit LED Strip */}
			<mesh
				position={[0, PORTAL_HEIGHT - 0.095, 0.24]}
				material={materials.warmCove}
			>
				<boxGeometry args={[PORTAL_WIDTH - 0.24, 0.018, 0.04]} />
			</mesh>

			{/* Fixed Glass Transom & Narrow Sidelights */}
			<mesh
				position={[0, DOOR_HEIGHT + 0.3, 0]}
				material={materials.glassDoor}
				renderOrder={2}
			>
				<boxGeometry args={[PORTAL_WIDTH - 0.16, 0.44, 0.025]} />
			</mesh>
			{[-1, 1].map((side) => (
				<mesh
					key={`sidelight-${side}`}
					position={[
						side * (DOOR_WIDTH / 2 + sidelightWidth / 2),
						DOOR_HEIGHT / 2,
						0,
					]}
					material={materials.glassDoor}
					renderOrder={2}
				>
					<boxGeometry
						args={[Math.max(0.05, sidelightWidth - 0.01), DOOR_HEIGHT, 0.025]}
					/>
				</mesh>
			))}

			{/* Symmetrical double-leaf glass entrance — both leaves open inward */}
			{([-1, 1] as const).map((side) => {
				const leafWidth = DOOR_WIDTH / 2;
				const isLeft = side === -1;
				const pivotX = side * leafWidth;
				const localCenterX = isLeft ? leafWidth / 2 : -leafWidth / 2;
				const pivotRef = isLeft ? leftDoorPivotRef : rightDoorPivotRef;
				return (
					<group
						key={`glass-door-leaf-${side}`}
						ref={pivotRef}
						position={[pivotX, 0.02, 0]}
					>
						{/* Slim black-metal perimeter frame */}
						<mesh position={[localCenterX, 0.045, 0]} material={materials.blackSteel}>
							<boxGeometry args={[leafWidth, 0.09, DOOR_THICKNESS + 0.015]} />
						</mesh>
						<mesh position={[localCenterX, DOOR_HEIGHT - 0.045, 0]} material={materials.blackSteel}>
							<boxGeometry args={[leafWidth, 0.09, DOOR_THICKNESS + 0.015]} />
						</mesh>
						<mesh
							position={[isLeft ? leafWidth - 0.02 : -leafWidth + 0.02, DOOR_HEIGHT / 2, 0]}
							material={materials.blackSteel}
						>
							<boxGeometry args={[0.04, DOOR_HEIGHT, DOOR_THICKNESS + 0.01]} />
						</mesh>
						{/* Fine gold hinge caps */}
						{[0.095, DOOR_HEIGHT - 0.095].map((y) => (
							<mesh key={y} position={[0, y, 0]} material={materials.goldSign}>
								<cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
							</mesh>
						))}
						{/* Full-height clear glass leaf */}
						<mesh position={[localCenterX, DOOR_HEIGHT / 2, 0]} material={materials.clearDoorGlass} renderOrder={2}>
							<boxGeometry args={[leafWidth - 0.055, DOOR_HEIGHT - 0.18, 0.028]} />
						</mesh>
						{/* One elegant brushed-gold pull on each leaf, mirrored around the centre */}
						<group
							position={[isLeft ? leafWidth - 0.2 : -leafWidth + 0.2, 1.38, 0.075]}
						>
							<mesh>
								<cylinderGeometry args={[0.018, 0.018, 1.18, 12]} />
								<meshStandardMaterial
									ref={isLeft ? handleMatRef : undefined}
									color={VAEL_COLORS.gold}
									roughness={0.24}
									metalness={0.9}
									emissive={VAEL_COLORS.gold}
									emissiveIntensity={0.18}
								/>
							</mesh>
							{[-0.42, 0.42].map((y) => (
								<mesh key={y} position={[0, y, -0.075]} rotation={[Math.PI / 2, 0, 0]} material={materials.goldSign}>
									<cylinderGeometry args={[0.014, 0.014, 0.15, 10]} />
								</mesh>
							))}
						</group>
					</group>
				);
			})}

			{/* Narrow central meeting stile creates a crisp architectural double-door seam */}
			<mesh position={[0, DOOR_HEIGHT / 2, 0.018]} material={materials.blackSteel}>
				<boxGeometry args={[0.035, DOOR_HEIGHT - 0.02, 0.065]} />
			</mesh>

			{/* Generous invisible hit area spans both leaves for easy touch and mouse entry */}
			<mesh
				position={[0, DOOR_HEIGHT / 2, 0]}
				onClick={handleTriggerDoor}
				onPointerOver={(e) => {
					e.stopPropagation();
					if (phase === "exterior") setDoorHovered(true);
				}}
				onPointerOut={() => setDoorHovered(false)}
			>
				<boxGeometry args={[DOOR_WIDTH + 0.15, DOOR_HEIGHT, 0.24]} />
				<meshBasicMaterial transparent opacity={0} depthWrite={false} />
			</mesh>

			{/* Flush dark floor joint at the entrance */}
			<mesh position={[0, 0.031, 0.78]} material={materials.darkTrim}>
				<boxGeometry args={[PORTAL_WIDTH - 0.42, 0.004, 0.012]} />
			</mesh>

			{/* VAEL temporary wordmark preview — replace with the official logo artwork later */}
			<group position={[0, 4.38, FACADE_DEPTH / 2 + 0.035]}>
				<mesh material={materials.blackSteel}>
					<boxGeometry args={[4.5, 0.72, 0.09]} />
				</mesh>
				<mesh position={[0, 0, 0.05]} material={materials.darkTrim}>
					<boxGeometry args={[4.42, 0.64, 0.012]} />
				</mesh>
				<Text
					position={[0, 0, 0.067]}
					fontSize={0.43}
					letterSpacing={0.19}
					maxWidth={4.1}
					anchorX="center"
					anchorY="middle"
					color="#c2a77c"
				>
					VAEL
				</Text>
			</group>

			{/* Layered warm architectural lighting — restrained, camera-facing and mobile-conscious */}
			{/* Soft grazing washes reveal the concrete facade without flattening its texture */}
			<spotLight
				position={[-4.7, 5.8, 4.6]}
				color="#f5dfbd"
				intensity={22}
				distance={18}
				angle={0.72}
				penumbra={0.82}
				decay={2}
			/>
			<spotLight
				position={[4.7, 5.8, 4.6]}
				color="#f5dfbd"
				intensity={22}
				distance={18}
				angle={0.72}
				penumbra={0.82}
				decay={2}
			/>
			{/* Gentle canopy pool keeps the glass entrance legible */}
			<spotLight
				position={[0, 4.6, 3.2]}
				color={VAEL_COLORS.warmLight}
				intensity={14}
				distance={11}
				angle={0.58}
				penumbra={0.9}
				decay={2}
			/>
			{/* Low-level portal glow; kept subtle to avoid clipped highlights */}
			<pointLight
				position={[0, 3.35, 1.45]}
				color={VAEL_COLORS.warmLight}
				intensity={4.5}
				distance={9}
				decay={2}
			/>
			{/* Soft grazing light above the reserved logo panel */}
			<pointLight
				position={[0, 5.35, 2.35]}
				color="#fae4be"
				intensity={5.5}
				distance={11}
				decay={2}
			/>
		</group>
	);
}
