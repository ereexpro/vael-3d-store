import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { VAEL_COLORS } from "../lib/consts";
import type { GarmentCategory, GarmentSpec } from "../lib/models";

type TorsoParams = {
	height: number;
	topY: number;
	shoulderHalfW: number;
	waistHalfW: number;
	hemHalfW: number;
	chestHalfD: number;
	hemHalfD: number;
	shoulderDrop: number;
	neckScoop: number;
	drapeAmp: number;
	ribbedHem: boolean;
};

const TORSO_PRESETS: Record<GarmentCategory, TorsoParams> = {
	tshirt: {
		height: 0.75,
		topY: -0.09,
		shoulderHalfW: 0.278,
		waistHalfW: 0.268,
		hemHalfW: 0.274,
		chestHalfD: 0.088,
		hemHalfD: 0.074,
		shoulderDrop: 0.078,
		neckScoop: 0.052,
		drapeAmp: 0.011,
		ribbedHem: false,
	},
	hoodie: {
		height: 0.71,
		topY: -0.09,
		shoulderHalfW: 0.268,
		waistHalfW: 0.256,
		hemHalfW: 0.236,
		chestHalfD: 0.104,
		hemHalfD: 0.084,
		shoulderDrop: 0.072,
		neckScoop: 0.036,
		drapeAmp: 0.01,
		ribbedHem: true,
	},
	jacket: {
		height: 0.68,
		topY: -0.088,
		shoulderHalfW: 0.266,
		waistHalfW: 0.256,
		hemHalfW: 0.252,
		chestHalfD: 0.098,
		hemHalfD: 0.082,
		shoulderDrop: 0.068,
		neckScoop: 0.044,
		drapeAmp: 0.005,
		ribbedHem: false,
	},
	sweatshirt: {
		height: 0.7,
		topY: -0.09,
		shoulderHalfW: 0.266,
		waistHalfW: 0.254,
		hemHalfW: 0.234,
		chestHalfD: 0.098,
		hemHalfD: 0.08,
		shoulderDrop: 0.072,
		neckScoop: 0.046,
		drapeAmp: 0.009,
		ribbedHem: true,
	},
};

function smoothstep(edge0: number, edge1: number, x: number): number {
	const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
	return t * t * (3 - 2 * t);
}

function buildLoftedTorso(params: TorsoParams): THREE.BufferGeometry {
	const uSegs = 28;
	const vSegs = 14;
	const positions: number[] = [];
	const uvs: number[] = [];
	const indices: number[] = [];

	const {
		height,
		topY,
		shoulderHalfW,
		waistHalfW,
		hemHalfW,
		chestHalfD,
		hemHalfD,
		shoulderDrop,
		neckScoop,
		drapeAmp,
		ribbedHem,
	} = params;

	const bottomY = topY - height;

	for (let j = 0; j <= vSegs; j++) {
		const v = j / vSegs; // 0 = hem, 1 = shoulder/collar top
		const baseY = THREE.MathUtils.lerp(bottomY, topY, v);

		// Width profile: hem -> subtle waist -> broad chest/shoulder
		let rx: number;
		if (v < 0.5) {
			rx = THREE.MathUtils.lerp(hemHalfW, waistHalfW, v / 0.5);
		} else {
			rx = THREE.MathUtils.lerp(waistHalfW, shoulderHalfW, (v - 0.5) / 0.5);
		}
		if (ribbedHem && v < 0.08) {
			rx *= THREE.MathUtils.lerp(0.94, 1.0, v / 0.08);
		}

		// Depth profile: fuller through chest (v ~ 0.72), softer at hem
		const chestWeight = Math.sin(v * Math.PI * 0.85);
		let rz = THREE.MathUtils.lerp(hemHalfD, chestHalfD, chestWeight);
		if (ribbedHem && v < 0.08) {
			rz *= THREE.MathUtils.lerp(0.92, 1.0, v / 0.08);
		}

		// Top ring tucks inward toward collar opening
		const collarTuck = v > 0.9 ? smoothstep(0.9, 1.0, v) : 0;
		const effectiveRx = THREE.MathUtils.lerp(rx, 0.086, collarTuck);
		const effectiveRz = THREE.MathUtils.lerp(rz, 0.056, collarTuck);

		for (let i = 0; i <= uSegs; i++) {
			const u = (i / uSegs) * Math.PI * 2;
			const cosU = Math.cos(u);
			const sinU = Math.sin(u);

			// Slight boxy squaring of torso cross-section
			const sqFactor = 0.08;
			const x =
				cosU * effectiveRx * (1 + sqFactor * Math.sin(u * 2) * Math.sin(u * 2));
			let z =
				sinU * effectiveRz * (1 + sqFactor * Math.cos(u * 2) * Math.cos(u * 2));

			// Vertical gravity drape pleats stronger toward lower hem
			const drape =
				(Math.sin(u * 3 + 0.4) * 0.65 + Math.cos(u * 5 - 0.3) * 0.35) *
				drapeAmp *
				(1 - v * 0.85);
			z += drape * Math.sign(sinU || 1);

			// Natural shoulder slope + front neckline scoop
			let y = baseY;
			if (v > 0.75) {
				const topInfluence = smoothstep(0.75, 1.0, v);
				const lateralT = smoothstep(0.28, 1.0, Math.abs(cosU));
				y -= shoulderDrop * lateralT * topInfluence * (1 - collarTuck * 0.85);

				// Front crew neckline scoop (+Z is sinU > 0)
				if (sinU > 0) {
					const frontCenter = Math.pow(sinU, 1.6);
					const neckZone = 1 - smoothstep(0.25, 0.65, Math.abs(cosU));
					y -= neckScoop * frontCenter * neckZone * smoothstep(0.84, 1.0, v);
				}
			}

			positions.push(x, y, z);
			uvs.push((i / uSegs) * 2, v * 1.4);
		}
	}

	const rowStride = uSegs + 1;
	for (let j = 0; j < vSegs; j++) {
		for (let i = 0; i < uSegs; i++) {
			const a = j * rowStride + i;
			const b = a + 1;
			const c = a + rowStride;
			const d = c + 1;
			// Outward-facing winding
			indices.push(a, c, b);
			indices.push(c, d, b);
		}
	}

	// Dark inner collar well & bottom hem closure for solid silhouette from any angle
	const topInnerCenterIdx = positions.length / 3;
	positions.push(0, topY - 0.105, 0);
	uvs.push(0.5, 1);
	const topRingStart = vSegs * rowStride;
	for (let i = 0; i < uSegs; i++) {
		indices.push(topRingStart + i, topInnerCenterIdx, topRingStart + i + 1);
	}

	const bottomCenterIdx = positions.length / 3;
	positions.push(0, bottomY + 0.02, 0);
	uvs.push(0.5, 0);
	for (let i = 0; i < uSegs; i++) {
		indices.push(i, i + 1, bottomCenterIdx);
	}

	const geo = new THREE.BufferGeometry();
	geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
	geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
	geo.setIndex(indices);
	geo.computeVertexNormals();
	return geo;
}

function buildSleeve(
	category: GarmentCategory,
	side: -1 | 1,
	shoulderHalfW: number
): THREE.BufferGeometry {
	const isShort = category === "tshirt";
	const tSegs = 10;
	const uSegs = 16;

	// Start cleanly inside the torso shoulder seam so the armhole blends without steps
	const startX = side * (shoulderHalfW - 0.056);
	const curve = isShort
		? new THREE.CatmullRomCurve3([
				new THREE.Vector3(startX, -0.244, 0.004),
				new THREE.Vector3(startX + side * 0.075, -0.325, 0.008),
				new THREE.Vector3(startX + side * 0.142, -0.455, 0.012),
			])
		: new THREE.CatmullRomCurve3([
				new THREE.Vector3(startX, -0.236, 0.004),
				new THREE.Vector3(startX + side * 0.072, -0.34, 0.01),
				new THREE.Vector3(startX + side * 0.118, -0.535, 0.018),
				new THREE.Vector3(startX + side * 0.136, -0.735, 0.022),
			]);

	const positions: number[] = [];
	const uvs: number[] = [];
	const indices: number[] = [];
	const zAxis = new THREE.Vector3(0, 0, 1);
	const verticalUp = new THREE.Vector3(0, 1, 0);

	for (let j = 0; j <= tSegs; j++) {
		const t = j / tSegs;
		const pt = curve.getPoint(t);
		const tangent = curve.getTangent(t).normalize();
		const rawBinormal = new THREE.Vector3()
			.crossVectors(zAxis, tangent)
			.normalize();
		// Ensure binormal points upward along +Y for the top of the sleeve
		if (rawBinormal.y < 0) rawBinormal.negate();

		// At t=0 blend from pure vertical armhole ring into natural sleeve binormal
		const blend = smoothstep(0, 0.35, t);
		const ringUp = verticalUp.clone().lerp(rawBinormal, blend).normalize();

		const startR = isShort ? 0.078 : 0.076;
		const midR = isShort ? 0.084 : 0.074;
		const endR = isShort ? 0.078 : 0.053;
		const rx =
			t < 0.35
				? THREE.MathUtils.lerp(startR, midR, t / 0.35)
				: THREE.MathUtils.lerp(midR, endR, (t - 0.35) / 0.65);
		const rz = rx * 0.84;

		for (let i = 0; i <= uSegs; i++) {
			const u = (i / uSegs) * Math.PI * 2;
			const cosU = Math.cos(u);
			const sinU = Math.sin(u);

			const crease = Math.sin(u * 2) * 0.003 * t;
			// Match outward winding consistency regardless of side
			const upOffset = ringUp.clone().multiplyScalar(cosU * (rx + crease));
			const depthOffset = zAxis
				.clone()
				.multiplyScalar(sinU * rz * (side === 1 ? 1 : -1));
			const p = pt.clone().add(upOffset).add(depthOffset);
			positions.push(p.x, p.y, p.z);
			uvs.push(i / uSegs, t);
		}
	}

	const rowStride = uSegs + 1;
	for (let j = 0; j < tSegs; j++) {
		for (let i = 0; i < uSegs; i++) {
			const a = j * rowStride + i;
			const b = a + 1;
			const c = a + rowStride;
			const d = c + 1;
			if (side === 1) {
				indices.push(a, b, c);
				indices.push(b, d, c);
			} else {
				indices.push(a, c, b);
				indices.push(c, d, b);
			}
		}
	}

	// Cuff recess cap so sleeve opening looks finished
	const endPt = curve.getPoint(1);
	const endTan = curve.getTangent(1).normalize();
	const cuffCenterIdx = positions.length / 3;
	const tucked = endPt.clone().addScaledVector(endTan, -0.025);
	positions.push(tucked.x, tucked.y, tucked.z);
	uvs.push(0.5, 1);
	const lastRing = tSegs * rowStride;
	for (let i = 0; i < uSegs; i++) {
		if (side === 1) {
			indices.push(lastRing + i, lastRing + i + 1, cuffCenterIdx);
		} else {
			indices.push(lastRing + i, cuffCenterIdx, lastRing + i + 1);
		}
	}

	const geo = new THREE.BufferGeometry();
	geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
	geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
	geo.setIndex(indices);
	geo.computeVertexNormals();
	return geo;
}

function buildHoodGeometry(): THREE.BufferGeometry {
	// Sculpted 3D hood resting naturally behind the collar onto the upper back
	const vSegs = 10;
	const uSegs = 14;
	const positions: number[] = [];
	const indices: number[] = [];

	for (let j = 0; j <= vSegs; j++) {
		const v = j / vSegs; // 0 = front collar rim, 1 = back drape tip
		const archHeight = Math.sin(v * Math.PI * 0.85) * 0.115;
		const centerY = -0.105 + archHeight - v * 0.135;
		const centerZ = THREE.MathUtils.lerp(-0.025, -0.132, Math.pow(v, 0.85));
		const width = THREE.MathUtils.lerp(0.112, 0.088, v);
		const depth = THREE.MathUtils.lerp(0.052, 0.028, v);

		for (let i = 0; i <= uSegs; i++) {
			const u = (i / uSegs) * Math.PI; // 0 -> PI across back arch
			const x = Math.cos(u) * width;
			const zOff = -Math.sin(u) * depth;
			const yOff = Math.sin(u) * 0.032 * (1 - v * 0.6);
			positions.push(x, centerY + yOff, centerZ + zOff);
		}
	}

	const rowStride = uSegs + 1;
	for (let j = 0; j < vSegs; j++) {
		for (let i = 0; i < uSegs; i++) {
			const a = j * rowStride + i;
			const b = a + 1;
			const c = a + rowStride;
			const d = c + 1;
			indices.push(a, c, b);
			indices.push(c, d, b);
		}
	}

	const geo = new THREE.BufferGeometry();
	geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
	geo.setIndex(indices);
	geo.computeVertexNormals();
	return geo;
}

function buildPocketGeometry(): THREE.ExtrudeGeometry {
	// Beveled kangaroo pocket silhouette
	const shape = new THREE.Shape();
	shape.moveTo(-0.135, -0.065);
	shape.lineTo(0.135, -0.065);
	shape.lineTo(0.128, 0.005);
	shape.lineTo(0.088, 0.065);
	shape.lineTo(-0.088, 0.065);
	shape.lineTo(-0.128, 0.005);
	shape.closePath();

	return new THREE.ExtrudeGeometry(shape, {
		depth: 0.012,
		bevelEnabled: true,
		bevelThickness: 0.004,
		bevelSize: 0.004,
		bevelSegments: 2,
	});
}

function buildLapelGeometry(side: -1 | 1): THREE.ExtrudeGeometry {
	const shape = new THREE.Shape();
	shape.moveTo(0, 0);
	shape.lineTo(side * 0.055, -0.025);
	shape.lineTo(side * 0.042, -0.14);
	shape.lineTo(0, -0.175);
	shape.closePath();

	return new THREE.ExtrudeGeometry(shape, {
		depth: 0.01,
		bevelEnabled: true,
		bevelThickness: 0.003,
		bevelSize: 0.003,
		bevelSegments: 1,
	});
}

type CategoryGeometrySet = {
	torso: THREE.BufferGeometry;
	leftSleeve: THREE.BufferGeometry;
	rightSleeve: THREE.BufferGeometry;
	collarRing: THREE.TorusGeometry;
	ribBand?: THREE.CylinderGeometry;
	cuffRing?: THREE.TorusGeometry;
	hood?: THREE.BufferGeometry;
	pocket?: THREE.ExtrudeGeometry;
	drawstring?: THREE.TubeGeometry;
	placket?: THREE.BoxGeometry;
	zipperPull?: THREE.BoxGeometry;
	leftLapel?: THREE.ExtrudeGeometry;
	rightLapel?: THREE.ExtrudeGeometry;
	weltPocket?: THREE.BoxGeometry;
	vStitch?: THREE.BoxGeometry;
};

type SharedHangerResources = {
	hookGeo: THREE.TubeGeometry;
	shoulderGeo: THREE.TubeGeometry;
	strutGeo: THREE.CylinderGeometry;
	neckGeo: THREE.CylinderGeometry;
	hitBoxGeo: THREE.BoxGeometry;
	fabricBumpMap: THREE.CanvasTexture;
	hangerMat: THREE.MeshStandardMaterial;
	cavityMat: THREE.MeshStandardMaterial;
	goldZipMat: THREE.MeshStandardMaterial;
	hitMat: THREE.MeshBasicMaterial;
};

const categoryGeometryCache = new Map<
	GarmentCategory,
	{ count: number; geos: CategoryGeometrySet }
>();

let hangerRefCount = 0;
let sharedHanger: SharedHangerResources | null = null;
let activeHoveredGarmentId: string | null = null;

function createCottonWeaveBumpTexture(): THREE.CanvasTexture {
	const size = 256;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	if (ctx) {
		ctx.fillStyle = "#808080";
		ctx.fillRect(0, 0, size, size);
		for (let y = 0; y < size; y += 2) {
			for (let x = 0; x < size; x += 2) {
				const checker = ((x + y) >> 1) & 1;
				const v = checker ? 148 : 108;
				ctx.fillStyle = `rgb(${v},${v},${v})`;
				ctx.fillRect(x, y, 2, 2);
			}
		}
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.repeat.set(14, 14);
	tex.anisotropy = 4;
	return tex;
}

function acquireHangerResources(): SharedHangerResources {
	if (!sharedHanger) {
		const hookCurve = new THREE.CatmullRomCurve3([
			new THREE.Vector3(0, 0.002, -0.02),
			new THREE.Vector3(0, 0.019, -0.012),
			new THREE.Vector3(0, 0.021, 0.002),
			new THREE.Vector3(0, 0.012, 0.018),
			new THREE.Vector3(0, -0.016, 0.006),
			new THREE.Vector3(0, -0.064, 0),
		]);
		const shoulderCurve = new THREE.CatmullRomCurve3([
			new THREE.Vector3(-0.212, -0.152, 0),
			new THREE.Vector3(-0.11, -0.104, 0),
			new THREE.Vector3(0, -0.066, 0),
			new THREE.Vector3(0.11, -0.104, 0),
			new THREE.Vector3(0.212, -0.152, 0),
		]);
		sharedHanger = {
			hookGeo: new THREE.TubeGeometry(hookCurve, 18, 0.0034, 8, false),
			shoulderGeo: new THREE.TubeGeometry(shoulderCurve, 18, 0.0062, 8, false),
			strutGeo: new THREE.CylinderGeometry(0.0032, 0.0032, 0.35, 8),
			neckGeo: new THREE.CylinderGeometry(0.007, 0.007, 0.018, 10),
			hitBoxGeo: new THREE.BoxGeometry(0.74, 0.88, 0.28),
			fabricBumpMap: createCottonWeaveBumpTexture(),
			hangerMat: new THREE.MeshStandardMaterial({
				color: "#121215",
				roughness: 0.38,
				metalness: 0.68,
			}),
			cavityMat: new THREE.MeshStandardMaterial({
				color: "#09090b",
				roughness: 0.96,
				metalness: 0.0,
			}),
			goldZipMat: new THREE.MeshStandardMaterial({
				color: VAEL_COLORS.gold,
				roughness: 0.28,
				metalness: 0.9,
			}),
			hitMat: new THREE.MeshBasicMaterial({
				transparent: true,
				opacity: 0,
				depthWrite: false,
			}),
		};
	}
	hangerRefCount += 1;
	return sharedHanger;
}

function releaseHangerResources() {
	hangerRefCount = Math.max(0, hangerRefCount - 1);
	if (hangerRefCount === 0 && sharedHanger) {
		sharedHanger.hookGeo.dispose();
		sharedHanger.shoulderGeo.dispose();
		sharedHanger.strutGeo.dispose();
		sharedHanger.neckGeo.dispose();
		sharedHanger.hitBoxGeo.dispose();
		sharedHanger.fabricBumpMap.dispose();
		sharedHanger.hangerMat.dispose();
		sharedHanger.cavityMat.dispose();
		sharedHanger.goldZipMat.dispose();
		sharedHanger.hitMat.dispose();
		sharedHanger = null;
	}
}

function acquireCategoryGeometries(
	category: GarmentCategory
): CategoryGeometrySet {
	const existing = categoryGeometryCache.get(category);
	if (existing) {
		existing.count += 1;
		return existing.geos;
	}

	const params = TORSO_PRESETS[category];
	const geos: CategoryGeometrySet = {
		torso: buildLoftedTorso(params),
		leftSleeve: buildSleeve(category, -1, params.shoulderHalfW),
		rightSleeve: buildSleeve(category, 1, params.shoulderHalfW),
		collarRing: new THREE.TorusGeometry(0.088, 0.013, 10, 22),
	};

	if (category === "hoodie") {
		geos.hood = buildHoodGeometry();
		geos.pocket = buildPocketGeometry();
		geos.ribBand = new THREE.CylinderGeometry(0.224, 0.22, 0.056, 22, 1, false);
		geos.cuffRing = new THREE.TorusGeometry(0.051, 0.011, 8, 14);
		const stringCurve = new THREE.CatmullRomCurve3([
			new THREE.Vector3(0, 0, 0),
			new THREE.Vector3(0.002, -0.07, 0.006),
			new THREE.Vector3(0, -0.145, 0.004),
		]);
		geos.drawstring = new THREE.TubeGeometry(stringCurve, 8, 0.0028, 6, false);
	} else if (category === "sweatshirt") {
		geos.ribBand = new THREE.CylinderGeometry(0.222, 0.218, 0.054, 22, 1, false);
		geos.cuffRing = new THREE.TorusGeometry(0.051, 0.011, 8, 14);
		geos.vStitch = new THREE.BoxGeometry(0.044, 0.036, 0.008);
	} else if (category === "jacket") {
		geos.placket = new THREE.BoxGeometry(0.026, 0.61, 0.016);
		geos.zipperPull = new THREE.BoxGeometry(0.012, 0.026, 0.012);
		geos.leftLapel = buildLapelGeometry(-1);
		geos.rightLapel = buildLapelGeometry(1);
		geos.weltPocket = new THREE.BoxGeometry(0.11, 0.016, 0.012);
		geos.cuffRing = new THREE.TorusGeometry(0.052, 0.009, 8, 14);
	}

	categoryGeometryCache.set(category, { count: 1, geos });
	return geos;
}

function releaseCategoryGeometries(category: GarmentCategory) {
	const entry = categoryGeometryCache.get(category);
	if (!entry) return;
	entry.count = Math.max(0, entry.count - 1);
	if (entry.count === 0) {
		Object.values(entry.geos).forEach((g) => g?.dispose());
		categoryGeometryCache.delete(category);
	}
}

export type GarmentItemProps = {
	garment: GarmentSpec;
	position?: [number, number, number];
	interactive?: boolean;
	onSelect?: (garmentId: string) => void;
};

export default function GarmentItem({
	garment,
	position = [0, 0, 0],
	interactive = false,
	onSelect,
}: GarmentItemProps) {
	const { id, category, color, trimColor, roughness } = garment;
	const { invalidate } = useThree();
	const groupRef = useRef<THREE.Group>(null);
	const hoveredRef = useRef(false);

	const hanger = useMemo(() => acquireHangerResources(), []);
	const geos = useMemo(() => acquireCategoryGeometries(category), [category]);

	const materials = useMemo(() => {
		const baseColor = new THREE.Color(color);
		const trimBase = new THREE.Color(trimColor);
		const fabric = new THREE.MeshPhysicalMaterial({
			color: baseColor,
			roughness,
			metalness: 0.0,
			bumpMap: hanger.fabricBumpMap,
			bumpScale: category === "jacket" ? 0.0042 : 0.003,
			sheen: category === "jacket" ? 0.1 : 0.16,
			sheenRoughness: category === "jacket" ? 0.75 : 0.92,
			sheenColor: baseColor.clone().multiplyScalar(1.28),
			emissive: new THREE.Color("#2b2418"),
			emissiveIntensity: 0,
			side: THREE.DoubleSide,
		});

		const trim = new THREE.MeshPhysicalMaterial({
			color: trimBase,
			roughness: Math.min(0.96, roughness + 0.03),
			metalness: 0.0,
			bumpMap: hanger.fabricBumpMap,
			bumpScale: 0.0025,
			sheen: 0.12,
			sheenRoughness: 0.9,
			sheenColor: trimBase.clone().multiplyScalar(1.2),
			side: THREE.DoubleSide,
		});

		return { fabric, trim };
	}, [category, color, hanger.fabricBumpMap, roughness, trimColor]);

	useEffect(() => {
		return () => {
			materials.fabric.dispose();
			materials.trim.dispose();
		};
	}, [materials]);

	useEffect(() => {
		return () => {
			releaseHangerResources();
		};
	}, []);

	useEffect(() => {
		return () => {
			releaseCategoryGeometries(category);
		};
	}, [category]);

	useEffect(() => {
		if (!interactive) {
			hoveredRef.current = false;
			if (activeHoveredGarmentId === id) {
				activeHoveredGarmentId = null;
				document.body.style.cursor = "auto";
			}
		}
		return () => {
			if (activeHoveredGarmentId === id) {
				activeHoveredGarmentId = null;
				document.body.style.cursor = "auto";
			}
		};
	}, [id, interactive]);

	useFrame((_, rawDelta) => {
		const delta = Math.min(rawDelta, 0.15);
		const isHover = interactive && hoveredRef.current;

		if (groupRef.current) {
			const targetScale = isHover ? 1.028 : 1;
			const nextScale = THREE.MathUtils.damp(
				groupRef.current.scale.x,
				targetScale,
				12,
				delta
			);
			groupRef.current.scale.setScalar(nextScale);
		}

		const targetEmissive = isHover ? 0.24 : 0;
		materials.fabric.emissiveIntensity = THREE.MathUtils.damp(
			materials.fabric.emissiveIntensity,
			targetEmissive,
			12,
			delta
		);
	});

	const handleSelect = (e: ThreeEvent<MouseEvent>) => {
		if (!interactive) return;
		e.stopPropagation();
		if (e.delta > 12) return;
		onSelect?.(id);
	};

	const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
		if (!interactive) return;
		e.stopPropagation();
		hoveredRef.current = true;
		activeHoveredGarmentId = id;
		document.body.style.cursor = "pointer";
		invalidate();
	};

	const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
		e.stopPropagation();
		hoveredRef.current = false;
		if (activeHoveredGarmentId === id) {
			activeHoveredGarmentId = null;
			document.body.style.cursor = "auto";
		}
		invalidate();
	};

	const preset = TORSO_PRESETS[category];
	const fullSleeveCuffPosX = preset.shoulderHalfW + 0.08;

	return (
		<group ref={groupRef} position={position}>
			{/* Generous invisible hit target for reliable mouse clicks and mobile touch */}
			<mesh
				geometry={hanger.hitBoxGeo}
				material={hanger.hitMat}
				position={[0, -0.44, 0.01]}
				onClick={handleSelect}
				onPointerOver={handlePointerOver}
				onPointerOut={handlePointerOut}
			/>

			{/* Matte-Black Hanger */}
			<mesh geometry={hanger.hookGeo} material={hanger.hangerMat} />
			<mesh geometry={hanger.shoulderGeo} material={hanger.hangerMat} />
			<mesh
				geometry={hanger.neckGeo}
				material={hanger.hangerMat}
				position={[0, -0.064, 0]}
			/>
			<mesh
				geometry={hanger.strutGeo}
				material={hanger.hangerMat}
				position={[0, -0.142, 0]}
				rotation={[0, 0, Math.PI / 2]}
			/>

			{/* Main Sculpted 3D Garment Torso & Sleeves */}
			<mesh
				geometry={geos.torso}
				material={materials.fabric}
				castShadow
				receiveShadow
			/>
			<mesh
				geometry={geos.leftSleeve}
				material={materials.fabric}
				castShadow
				receiveShadow
			/>
			<mesh
				geometry={geos.rightSleeve}
				material={materials.fabric}
				castShadow
				receiveShadow
			/>

			{/* Ribbed Crew Collar (T-Shirts & Sweatshirt) */}
			{(category === "tshirt" || category === "sweatshirt") && (
				<mesh
					geometry={geos.collarRing}
					material={materials.trim}
					position={[0, -0.104, 0.008]}
					rotation={[Math.PI / 2 + 0.32, 0, 0]}
					scale={[1.0, 0.68, 1.0]}
				/>
			)}

			{/* Charcoal Hoodie Details: 3D Hood, Drawstrings, Kangaroo Pocket, Ribbed Hem & Cuffs */}
			{category === "hoodie" && (
				<>
					{geos.hood && (
						<mesh
							geometry={geos.hood}
							material={materials.fabric}
							castShadow
						/>
					)}
					{geos.pocket && (
						<mesh
							geometry={geos.pocket}
							material={materials.fabric}
							position={[0, -0.62, 0.072]}
							rotation={[-0.04, 0, 0]}
						/>
					)}
					{geos.drawstring && (
						<>
							<mesh
								geometry={geos.drawstring}
								material={materials.trim}
								position={[-0.028, -0.125, 0.068]}
							/>
							<mesh
								geometry={geos.drawstring}
								material={materials.trim}
								position={[0.028, -0.125, 0.068]}
							/>
						</>
					)}
					{geos.ribBand && (
						<mesh
							geometry={geos.ribBand}
							material={materials.trim}
							position={[0, -0.772, 0]}
							scale={[1.0, 1.0, 0.34]}
						/>
					)}
					{geos.cuffRing && (
						<>
							<mesh
								geometry={geos.cuffRing}
								material={materials.trim}
								position={[-fullSleeveCuffPosX, -0.735, 0.022]}
								rotation={[Math.PI / 2, 0.14, 0]}
								scale={[1.0, 0.84, 1.0]}
							/>
							<mesh
								geometry={geos.cuffRing}
								material={materials.trim}
								position={[fullSleeveCuffPosX, -0.735, 0.022]}
								rotation={[Math.PI / 2, -0.14, 0]}
								scale={[1.0, 0.84, 1.0]}
							/>
						</>
					)}
				</>
			)}

			{/* Black Streetwear Jacket Details: Collar/Lapels, Storm Placket, Gold Zipper Pull, Welt Pockets */}
			{category === "jacket" && (
				<>
					<mesh
						geometry={geos.collarRing}
						material={materials.trim}
						position={[0, -0.095, 0.004]}
						rotation={[Math.PI / 2 + 0.18, 0, 0]}
						scale={[1.04, 0.72, 1.35]}
					/>
					{geos.leftLapel && (
						<mesh
							geometry={geos.leftLapel}
							material={materials.trim}
							position={[-0.016, -0.098, 0.076]}
							rotation={[0.14, -0.18, 0]}
						/>
					)}
					{geos.rightLapel && (
						<mesh
							geometry={geos.rightLapel}
							material={materials.trim}
							position={[0.016, -0.098, 0.076]}
							rotation={[0.14, 0.18, 0]}
						/>
					)}
					{geos.placket && (
						<mesh
							geometry={geos.placket}
							material={materials.trim}
							position={[0, -0.455, 0.088]}
							rotation={[-0.03, 0, 0]}
						/>
					)}
					{geos.zipperPull && (
						<mesh
							geometry={geos.zipperPull}
							material={hanger.goldZipMat}
							position={[0, -0.165, 0.098]}
						/>
					)}
					{geos.weltPocket && (
						<>
							<mesh
								geometry={geos.weltPocket}
								material={materials.trim}
								position={[-0.135, -0.585, 0.074]}
								rotation={[-0.05, -0.22, 0.18]}
							/>
							<mesh
								geometry={geos.weltPocket}
								material={materials.trim}
								position={[0.135, -0.585, 0.074]}
								rotation={[-0.05, 0.22, -0.18]}
							/>
						</>
					)}
					{geos.cuffRing && (
						<>
							<mesh
								geometry={geos.cuffRing}
								material={materials.trim}
								position={[-fullSleeveCuffPosX, -0.732, 0.022]}
								rotation={[Math.PI / 2, 0.14, 0]}
								scale={[1.0, 0.84, 1.0]}
							/>
							<mesh
								geometry={geos.cuffRing}
								material={materials.trim}
								position={[fullSleeveCuffPosX, -0.732, 0.022]}
								rotation={[Math.PI / 2, -0.14, 0]}
								scale={[1.0, 0.84, 1.0]}
							/>
						</>
					)}
				</>
			)}

			{/* Grey Sweatshirt Details: Ribbed Hem, Cuffs, and Collar V-Gusset */}
			{category === "sweatshirt" && (
				<>
					{geos.ribBand && (
						<mesh
							geometry={geos.ribBand}
							material={materials.trim}
							position={[0, -0.764, 0]}
							scale={[1.0, 1.0, 0.34]}
						/>
					)}
					{geos.vStitch && (
						<mesh
							geometry={geos.vStitch}
							material={materials.trim}
							position={[0, -0.155, 0.076]}
							rotation={[0.24, 0, Math.PI / 4]}
						/>
					)}
					{geos.cuffRing && (
						<>
							<mesh
								geometry={geos.cuffRing}
								material={materials.trim}
								position={[-fullSleeveCuffPosX, -0.732, 0.022]}
								rotation={[Math.PI / 2, 0.14, 0]}
								scale={[1.0, 0.84, 1.0]}
							/>
							<mesh
								geometry={geos.cuffRing}
								material={materials.trim}
								position={[fullSleeveCuffPosX, -0.732, 0.022]}
								rotation={[Math.PI / 2, -0.14, 0]}
								scale={[1.0, 0.84, 1.0]}
							/>
						</>
					)}
				</>
			)}
		</group>
	);
}
