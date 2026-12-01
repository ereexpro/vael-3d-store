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

function createVaelLetterGeometries(): THREE.ExtrudeGeometry[] {
	const t = 0.085; // stroke thickness
	const h = 0.56; // letter height
	const extrudeSettings: THREE.ExtrudeGeometryOptions = {
		depth: 0.045,
		bevelEnabled: true,
		bevelThickness: 0.008,
		bevelSize: 0.006,
		bevelSegments: 2,
	};

	// V
	const vShape = new THREE.Shape();
	vShape.moveTo(-0.26, h);
	vShape.lineTo(-0.16, h);
	vShape.lineTo(0, 0.13);
	vShape.lineTo(0.16, h);
	vShape.lineTo(0.26, h);
	vShape.lineTo(0.05, 0);
	vShape.lineTo(-0.05, 0);
	vShape.closePath();

	// A (architectural open-bar A)
	const aShape = new THREE.Shape();
	aShape.moveTo(-0.26, 0);
	aShape.lineTo(-0.16, 0);
	aShape.lineTo(-0.09, 0.2);
	aShape.lineTo(0.09, 0.2);
	aShape.lineTo(0.16, 0);
	aShape.lineTo(0.26, 0);
	aShape.lineTo(0.055, h);
	aShape.lineTo(-0.055, h);
	aShape.closePath();
	const aHole = new THREE.Path();
	aHole.moveTo(-0.06, 0.28);
	aHole.lineTo(0.06, 0.28);
	aHole.lineTo(0, 0.46);
	aHole.closePath();
	aShape.holes.push(aHole);

	// E
	const eShape = new THREE.Shape();
	eShape.moveTo(-0.2, 0);
	eShape.lineTo(0.2, 0);
	eShape.lineTo(0.2, t);
	eShape.lineTo(-0.2 + t, t);
	eShape.lineTo(-0.2 + t, h * 0.5 - t * 0.5);
	eShape.lineTo(0.14, h * 0.5 - t * 0.5);
	eShape.lineTo(0.14, h * 0.5 + t * 0.5);
	eShape.lineTo(-0.2 + t, h * 0.5 + t * 0.5);
	eShape.lineTo(-0.2 + t, h - t);
	eShape.lineTo(0.2, h - t);
	eShape.lineTo(0.2, h);
	eShape.lineTo(-0.2, h);
	eShape.closePath();

	// L
	const lShape = new THREE.Shape();
	lShape.moveTo(-0.18, 0);
	lShape.lineTo(0.19, 0);
	lShape.lineTo(0.19, t);
	lShape.lineTo(-0.18 + t, t);
	lShape.lineTo(-0.18 + t, h);
	lShape.lineTo(-0.18, h);
	lShape.closePath();

	return [vShape, aShape, eShape, lShape].map(
		(shape) => new THREE.ExtrudeGeometry(shape, extrudeSettings)
	);
}

export default function ExteriorStorefront({
	phase,
	onDoorClick,
}: {
	phase: ScenePhase;
	onDoorClick: () => void;
}) {
	const { concreteWall, plazaStone } = useTextures();
	const doorPivotRef = useRef<THREE.Group>(null);
	const handleMatRef = useRef<THREE.MeshStandardMaterial>(null);
	const [doorHovered, setDoorHovered] = useState(false);

	const letterGeometries = useMemo(() => createVaelLetterGeometries(), []);

	const materials = useMemo(() => {
		const facadeConcrete = new THREE.MeshStandardMaterial({
			map: concreteWall,
			color: "#9a9a9e",
			roughness: 0.86,
			metalness: 0.06,
		});

		const blackSteel = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.black,
			roughness: 0.34,
			metalness: 0.86,
		});

		const darkTrim = new THREE.MeshStandardMaterial({
			color: "#161618",
			roughness: 0.45,
			metalness: 0.72,
		});

		const goldSign = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.gold,
			roughness: 0.24,
			metalness: 0.92,
			emissive: new THREE.Color("#6b5322"),
			emissiveIntensity: 0.25,
		});

		const glassDoor = new THREE.MeshPhysicalMaterial({
			color: "#dce3e6",
			roughness: 0.08,
			metalness: 0.1,
			clearcoat: 1.0,
			clearcoatRoughness: 0.08,
			transparent: true,
			opacity: 0.24,
			depthWrite: false,
			side: THREE.DoubleSide,
		});

		const warmCove = new THREE.MeshStandardMaterial({
			color: VAEL_COLORS.warmWhite,
			emissive: new THREE.Color(VAEL_COLORS.warmLight),
			emissiveIntensity: 1.8,
			roughness: 0.3,
		});

		const plazaMat = new THREE.MeshStandardMaterial({
			map: plazaStone,
			color: "#808084",
			roughness: 0.88,
			metalness: 0.08,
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
	}, [concreteWall, plazaStone]);

	useEffect(() => {
		return () => {
			letterGeometries.forEach((g) => g.dispose());
			Object.values(materials).forEach((m) => m.dispose());
		};
	}, [letterGeometries, materials]);

	useEffect(() => {
		if (phase !== "exterior") {
			setDoorHovered(false);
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
			const targetRotation =
				phase === "exterior" ? (doorHovered ? 0.03 : 0) : DOOR_OPEN_ANGLE;
			doorPivotRef.current.rotation.y = THREE.MathUtils.damp(
				doorPivotRef.current.rotation.y,
				targetRotation,
				4.2,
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

	const pierWidth = (FACADE_WIDTH - PORTAL_WIDTH) / 2;
	const pierCenterX = PORTAL_WIDTH / 2 + pierWidth / 2;
	const lintelHeight = FACADE_HEIGHT - PORTAL_HEIGHT;
	const sidelightWidth = (PORTAL_WIDTH - 0.14 - DOOR_WIDTH) / 2;
	const letterOffsets = [-1.05, -0.35, 0.35, 1.05];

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

			{/* Entrance Approach Threshold Apron */}
			<mesh
				position={[0, 0.008, 1.85]}
				receiveShadow
				material={materials.darkTrim}
			>
				<boxGeometry args={[4.8, 0.016, 3.2]} />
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

			{/* Brushed-Gold VAEL Architectural Signage */}
			<group position={[0, 4.34, FACADE_DEPTH / 2 + 0.02]}>
				{/* Recessed dark backing strip */}
				<mesh position={[0, 0.28, -0.01]} material={materials.blackSteel}>
					<boxGeometry args={[3.1, 0.88, 0.02]} />
				</mesh>
				{letterGeometries.map((geom, i) => (
					<mesh
						key={`vael-letter-${i}`}
						geometry={geom}
						position={[letterOffsets[i], 0, 0]}
						material={materials.goldSign}
						castShadow
					/>
				))}
			</group>

			{/* Warm Architectural Exterior Lighting */}
			{/* Entrance portal warm wash */}
			<pointLight
				position={[0, 3.35, 1.35]}
				color={VAEL_COLORS.warmLight}
				intensity={6.5}
				distance={9}
				decay={2}
			/>
			{/* Facade signage grazing light */}
			<pointLight
				position={[0, 5.2, 2.2]}
				color="#f6dfb8"
				intensity={8}
				distance={12}
				decay={2}
			/>
		</group>
	);
}
