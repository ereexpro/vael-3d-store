import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import {
	DOOR_HEIGHT,
	DOOR_OPEN_ANGLE,
	DOOR_PIVOT_X,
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
	const doorPivotRef = useRef<THREE.Group>(null);
	const handleMatRef = useRef<THREE.MeshStandardMaterial>(null);
	const [doorHovered, setDoorHovered] = useState(false);

	const materials = useMemo(() => {
		const facadeConcrete = new THREE.MeshStandardMaterial({
			map: concreteWall,
			bumpMap: concreteBump,
			bumpScale: 0.026,
			color: "#d0d0ce",
			roughness: 0.93,
			metalness: 0.015,
		});

		const blackSteel = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.black,
			roughness: 0.43,
			metalness: 0.78,
		});

		const darkTrim = new THREE.MeshStandardMaterial({
			color: "#1b1c1f",
			roughness: 0.56,
			metalness: 0.52,
		});

		const goldSign = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.gold,
			roughness: 0.28,
			metalness: 0.9,
			emissive: new THREE.Color("#4a3712"),
			emissiveIntensity: 0.16,
		});

		const glassDoor = new THREE.MeshPhysicalMaterial({
			color: "#eef2f3",
			roughness: 0.035,
			metalness: 0,
			ior: 1.48,
			thickness: 0.12,
			transmission: 0.94,
			attenuationColor: new THREE.Color("#d8e0e4"),
			attenuationDistance: 8,
			envMapIntensity: 1.25,
			clearcoat: 1.0,
			clearcoatRoughness: 0.035,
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

		const plazaMat = new THREE.MeshStandardMaterial({
			map: plazaStone,
			bumpMap: stoneBump,
			bumpScale: 0.016,
			color: "#85878b",
			roughness: 0.91,
			metalness: 0.025,
		});

		return {
			facadeConcrete,
			blackSteel,
			darkTrim,
			goldSign,
			glassDoor,
			warmCove,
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
		if (doorPivotRef.current) {
			if (phase === "exterior") {
				const targetRotation = doorHovered ? 0.03 : 0;
				doorPivotRef.current.rotation.y = THREE.MathUtils.damp(
					doorPivotRef.current.rotation.y,
					targetRotation,
					5.5,
					delta
				);
			} else {
				const startMs = doorOpenStartRef.current ?? performance.now();
				const t = THREE.MathUtils.clamp(
					(performance.now() - startMs) / 1050,
					0,
					1
				);
				const eased = 1 - Math.pow(1 - t, 3);
				doorPivotRef.current.rotation.y = eased * DOOR_OPEN_ANGLE;
			}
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

	const pierWidth = (FACADE_WIDTH - PORTAL_WIDTH) / 2;
	const pierCenterX = PORTAL_WIDTH / 2 + pierWidth / 2;
	const lintelHeight = FACADE_HEIGHT - PORTAL_HEIGHT;
	const sidelightWidth = (PORTAL_WIDTH - 0.14 - DOOR_WIDTH) / 2;

	return (
		<group>
			{/* Exterior Dark Stone Plaza */}
			<mesh
				position={[0, -0.005, 16]}
				rotation={[-Math.PI / 2, 0, 0]}
				receiveShadow
				material={materials.plazaMat}
			>
				<planeGeometry args={[48, 32]} />
			</mesh>

			{/* Stone approach apron — same mineral finish as the plaza, with precise expansion joints */}
			<mesh
				position={[0, 0.008, 1.85]}
				receiveShadow
				material={materials.plazaMat}
			>
				<boxGeometry args={[4.8, 0.016, 3.2]} />
			</mesh>
			{/* Fine recessed joints divide the approach into large architectural stone slabs */}
			{[-1.2, 0, 1.2].map((x) => (
				<mesh key={"apron-joint-x-" + x} position={[x, 0.017, 1.85]} material={materials.darkTrim}>
					<boxGeometry args={[0.012, 0.002, 3.16]} />
				</mesh>
			))}
			{[1.05, 1.85, 2.65].map((z) => (
				<mesh key={"apron-joint-z-" + z} position={[0, 0.017, z]} material={materials.darkTrim}>
					<boxGeometry args={[4.76, 0.002, 0.012]} />
				</mesh>
			))}
			{/* Narrow linear drainage channel set just beyond the entrance threshold */}
			<mesh position={[0, 0.019, 0.58]} material={materials.blackSteel}>
				<boxGeometry args={[PORTAL_WIDTH - 0.18, 0.004, 0.045]} />
			</mesh>

			{/* Brushed Steel & Gold Threshold Sill */}
			<mesh position={[0, 0.018, 0.02]} material={materials.blackSteel}>
				<boxGeometry args={[PORTAL_WIDTH, 0.022, 0.62]} />
			</mesh>
			<mesh position={[0, 0.029, 0.32]} material={materials.goldSign}>
				<boxGeometry args={[PORTAL_WIDTH, 0.004, 0.03]} />
			</mesh>

			{/* Monolithic Concrete Facade Piers & Lintel */}
			<mesh
				position={[-pierCenterX, FACADE_HEIGHT / 2, 0]}
				castShadow
				receiveShadow
				material={materials.facadeConcrete}
			>
				<boxGeometry args={[pierWidth, FACADE_HEIGHT, FACADE_DEPTH]} />
			</mesh>
			<mesh
				position={[pierCenterX, FACADE_HEIGHT / 2, 0]}
				castShadow
				receiveShadow
				material={materials.facadeConcrete}
			>
				<boxGeometry args={[pierWidth, FACADE_HEIGHT, FACADE_DEPTH]} />
			</mesh>
			<mesh
				position={[0, PORTAL_HEIGHT + lintelHeight / 2, 0]}
				castShadow
				receiveShadow
				material={materials.facadeConcrete}
			>
				<boxGeometry args={[PORTAL_WIDTH, lintelHeight, FACADE_DEPTH]} />
			</mesh>

			{/* Architectural Black Steel Parapet Coping & Vertical Fin Channels */}
			<mesh
				position={[0, FACADE_HEIGHT + 0.06, 0]}
				material={materials.blackSteel}
			>
				<boxGeometry args={[FACADE_WIDTH + 0.16, 0.12, FACADE_DEPTH + 0.12]} />
			</mesh>
			{[-5.2, -1.68, 1.68, 5.2].map((x) => (
				<mesh
					key={`fin-${x}`}
					position={[x, FACADE_HEIGHT / 2, FACADE_DEPTH / 2 + 0.02]}
					material={materials.blackSteel}
				>
					<boxGeometry args={[0.06, FACADE_HEIGHT, 0.04]} />
				</mesh>
			))}

			{/* Flanking Recessed Warm Architectural Light Slits */}
			{[-3.45, 3.45].map((x) => (
				<group key={`slit-${x}`} position={[x, 1.85, FACADE_DEPTH / 2 + 0.01]}>
					<mesh material={materials.blackSteel}>
						<boxGeometry args={[0.24, 3.3, 0.03]} />
					</mesh>
					<mesh position={[0, 0, 0.012]} material={materials.warmCove}>
						<boxGeometry args={[0.045, 3.1, 0.015]} />
					</mesh>
				</group>
			))}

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

			{/* Interactive Glass Pivot Door (Hinged at Left Pivot) */}
			<group ref={doorPivotRef} position={[DOOR_PIVOT_X, 0.02, 0]}>
				{/* Top & Bottom Black Steel Pivot Clamp Rails */}
				<mesh
					position={[DOOR_WIDTH / 2, 0.045, 0]}
					material={materials.blackSteel}
				>
					<boxGeometry args={[DOOR_WIDTH, 0.09, DOOR_THICKNESS + 0.015]} />
				</mesh>
				<mesh
					position={[DOOR_WIDTH / 2, DOOR_HEIGHT - 0.045, 0]}
					material={materials.blackSteel}
				>
					<boxGeometry args={[DOOR_WIDTH, 0.09, DOOR_THICKNESS + 0.015]} />
				</mesh>
				{/* Slim Vertical Lock Edge Stile */}
				<mesh
					position={[DOOR_WIDTH - 0.02, DOOR_HEIGHT / 2, 0]}
					material={materials.blackSteel}
				>
					<boxGeometry args={[0.04, DOOR_HEIGHT, DOOR_THICKNESS + 0.01]} />
				</mesh>
				{/* Hinge Pin Caps (Gold Accent) */}
				<mesh position={[0.06, 0.095, 0]} material={materials.goldSign}>
					<cylinderGeometry args={[0.025, 0.025, 0.02, 16]} />
				</mesh>
				<mesh
					position={[0.06, DOOR_HEIGHT - 0.095, 0]}
					material={materials.goldSign}
				>
					<cylinderGeometry args={[0.025, 0.025, 0.02, 16]} />
				</mesh>

				{/* Main Transparent Glass Panel */}
				<mesh
					position={[DOOR_WIDTH / 2, DOOR_HEIGHT / 2, 0]}
					material={materials.glassDoor}
					renderOrder={2}
				>
					<boxGeometry
						args={[DOOR_WIDTH - 0.04, DOOR_HEIGHT - 0.18, 0.028]}
					/>
				</mesh>

				{/* Brushed-Gold Architectural Pull Handle (Exterior + Interior) */}
				{[0.075, -0.075].map((zOff, idx) => (
					<group
						key={`handle-${idx}`}
						position={[DOOR_WIDTH - 0.2, 1.38, zOff]}
					>
						<mesh>
							<cylinderGeometry args={[0.018, 0.018, 1.18, 16]} />
							<meshStandardMaterial
								ref={idx === 0 ? handleMatRef : undefined}
								color={VAEL_COLORS.gold}
								roughness={0.22}
								metalness={0.92}
								emissive={VAEL_COLORS.gold}
								emissiveIntensity={0.2}
							/>
						</mesh>
						{/* Top & bottom handle standoffs */}
						<mesh
							position={[0, 0.42, -zOff * 0.5]}
							rotation={[Math.PI / 2, 0, 0]}
							material={materials.goldSign}
						>
							<cylinderGeometry args={[0.014, 0.014, Math.abs(zOff), 12]} />
						</mesh>
						<mesh
							position={[0, -0.42, -zOff * 0.5]}
							rotation={[Math.PI / 2, 0, 0]}
							material={materials.goldSign}
						>
							<cylinderGeometry args={[0.014, 0.014, Math.abs(zOff), 12]} />
						</mesh>
					</group>
				))}

				{/* Generous Invisible Hit Target for Easy Mouse & Touch Clicking */}
				<mesh
					position={[DOOR_WIDTH / 2, DOOR_HEIGHT / 2, 0]}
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
			</group>

			{/* Reserved exterior brand panel — intentionally blank until the official logo is supplied */}
			<group position={[0, 4.62, FACADE_DEPTH / 2 + 0.025]}>
				<mesh material={materials.blackSteel}>
					<boxGeometry args={[4.8, 1.28, 0.12]} />
				</mesh>
				{[
					{ position: [0, 0.61, 0.066], size: [4.66, 0.012, 0.012] },
					{ position: [0, -0.61, 0.066], size: [4.66, 0.012, 0.012] },
					{ position: [-2.34, 0, 0.066], size: [0.012, 1.22, 0.012] },
					{ position: [2.34, 0, 0.066], size: [0.012, 1.22, 0.012] },
				].map((edge, index) => (
					<mesh key={index} position={edge.position as [number, number, number]} material={materials.goldSign}>
						<boxGeometry args={edge.size as [number, number, number]} />
					</mesh>
				))}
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
