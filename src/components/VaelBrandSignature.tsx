import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { VAEL_COLORS } from "../lib/consts";
import {
	createVaelLetterGeometries,
	VAEL_LETTER_OFFSETS,
} from "../lib/vaelWordmark";

export const VAEL_EMBLEM_ASSET_PATH = "/branding/vael-emblem.jpg";

type SharedWordmarkPool = {
	letterGeometries: THREE.ExtrudeGeometry[];
	goldMaterial: THREE.MeshStandardMaterial;
	backingMaterial: THREE.MeshStandardMaterial;
	goldRuleMaterial: THREE.MeshStandardMaterial;
	haloMaterial: THREE.MeshStandardMaterial;
};

let wordmarkRefCount = 0;
let sharedWordmarkPool: SharedWordmarkPool | null = null;

function acquireWordmarkPool(): SharedWordmarkPool {
	if (!sharedWordmarkPool) {
		sharedWordmarkPool = {
			letterGeometries: createVaelLetterGeometries(),
			goldMaterial: new THREE.MeshStandardMaterial({
				color: VAEL_COLORS.gold,
				roughness: 0.28,
				metalness: 0.9,
				emissive: new THREE.Color("#4a3712"),
				emissiveIntensity: 0.16,
			}),
			backingMaterial: new THREE.MeshStandardMaterial({
				color: "#151619",
				roughness: 0.62,
				metalness: 0.35,
			}),
			goldRuleMaterial: new THREE.MeshStandardMaterial({
				color: VAEL_COLORS.gold,
				roughness: 0.3,
				metalness: 0.88,
				emissive: new THREE.Color("#402f10"),
				emissiveIntensity: 0.12,
			}),
			haloMaterial: new THREE.MeshStandardMaterial({
				color: VAEL_COLORS.warmWhite,
				emissive: new THREE.Color(VAEL_COLORS.warmLight),
				emissiveIntensity: 1.25,
				roughness: 0.35,
			}),
		};
	}
	wordmarkRefCount += 1;
	return sharedWordmarkPool;
}

function releaseWordmarkPool() {
	wordmarkRefCount = Math.max(0, wordmarkRefCount - 1);
	if (wordmarkRefCount === 0 && sharedWordmarkPool) {
		sharedWordmarkPool.letterGeometries.forEach((g) => g.dispose());
		sharedWordmarkPool.goldMaterial.dispose();
		sharedWordmarkPool.backingMaterial.dispose();
		sharedWordmarkPool.goldRuleMaterial.dispose();
		sharedWordmarkPool.haloMaterial.dispose();
		sharedWordmarkPool = null;
	}
}

type LoadedEmblemState = {
	texture: THREE.Texture;
	aspect: number;
} | null;

let emblemProbePromise: Promise<LoadedEmblemState> | null = null;

/**
 * Probes `/branding/vael-emblem.jpg` once cleanly without triggering broken-image
 * states or aborted requests when the owner-supplied JPEG is absent.
 */
function probeOptionalVaelEmblemOnce(): Promise<LoadedEmblemState> {
	if (!emblemProbePromise) {
		emblemProbePromise = (async () => {
			try {
				const res = await fetch(VAEL_EMBLEM_ASSET_PATH);
				const contentType = res.headers.get("content-type") ?? "";
				if (!res.ok || !contentType.startsWith("image/")) {
					await res.text().catch(() => {});
					return null;
				}
				const blob = await res.blob();
				const objectUrl = URL.createObjectURL(blob);
				return await new Promise<LoadedEmblemState>((resolve) => {
					const img = new Image();
					img.onload = () => {
						URL.revokeObjectURL(objectUrl);
						const tex = new THREE.Texture(img);
						tex.colorSpace = THREE.SRGBColorSpace;
						tex.anisotropy = 4;
						tex.needsUpdate = true;
						resolve({
							texture: tex,
							aspect: img.naturalWidth / Math.max(1, img.naturalHeight),
						});
					};
					img.onerror = () => {
						URL.revokeObjectURL(objectUrl);
						resolve(null);
					};
					img.src = objectUrl;
				});
			} catch {
				return null;
			}
		})();
	}
	return emblemProbePromise;
}

function useOptionalVaelEmblem(): LoadedEmblemState {
	const [emblem, setEmblem] = useState<LoadedEmblemState>(null);

	useEffect(() => {
		let cancelled = false;
		probeOptionalVaelEmblemOnce().then((result) => {
			if (!cancelled && result) {
				setEmblem(result);
			}
		});
		return () => {
			cancelled = true;
		};
	}, []);

	return emblem;
}

export type VaelBrandSignatureProps = {
	position?: [number, number, number];
	scale?: number;
	showBacking?: boolean;
	showBacklight?: boolean;
	castShadow?: boolean;
};

export default function VaelBrandSignature({
	position = [0, 0, 0],
	scale = 1,
	showBacking = true,
	showBacklight = false,
	castShadow = false,
}: VaelBrandSignatureProps) {
	const pool = useMemo(() => acquireWordmarkPool(), []);
	const emblem = useOptionalVaelEmblem();

	useEffect(() => {
		return () => {
			releaseWordmarkPool();
		};
	}, []);

	const emblemMaterial = useMemo(() => {
		if (!emblem) return null;
		return new THREE.MeshStandardMaterial({
			map: emblem.texture,
			roughness: 0.35,
			metalness: 0.12,
		});
	}, [emblem]);

	useEffect(() => {
		return () => {
			emblemMaterial?.dispose();
		};
	}, [emblemMaterial]);

	const plateWidth = 3.24;
	const plateHeight = 1.44;
	const emblemBoxW = 1.24;
	const emblemBoxH = 0.56;

	// Aspect-preserving containment so the supplied JPEG renders without cropping or distortion
	const emblemAspect = emblem?.aspect ?? 1;
	const boxAspect = emblemBoxW / emblemBoxH;
	const renderW =
		emblemAspect >= boxAspect ? emblemBoxW : emblemBoxH * emblemAspect;
	const renderH =
		emblemAspect >= boxAspect ? emblemBoxW / emblemAspect : emblemBoxH;

	return (
		<group position={position} scale={scale}>
			{/* Subtle architectural warm halo backlighting tucked behind plaque */}
			{showBacklight && (
				<>
					<mesh
						position={[0, plateHeight / 2 - 0.01, -0.032]}
						material={pool.haloMaterial}
					>
						<boxGeometry args={[plateWidth - 0.14, 0.016, 0.012]} />
					</mesh>
					<mesh
						position={[0, -plateHeight / 2 + 0.01, -0.032]}
						material={pool.haloMaterial}
					>
						<boxGeometry args={[plateWidth - 0.14, 0.016, 0.012]} />
					</mesh>
				</>
			)}

			{/* Architectural backing plaque + restrained gold hairline framing */}
			{showBacking && (
				<>
					<mesh position={[0, 0, -0.015]} material={pool.backingMaterial}>
						<boxGeometry args={[plateWidth, plateHeight, 0.024]} />
					</mesh>
					<mesh
						position={[0, plateHeight / 2 - 0.008, 0.0]}
						material={pool.goldRuleMaterial}
					>
						<boxGeometry args={[plateWidth - 0.06, 0.006, 0.006]} />
					</mesh>
					<mesh
						position={[0, -plateHeight / 2 + 0.008, 0.0]}
						material={pool.goldRuleMaterial}
					>
						<boxGeometry args={[plateWidth - 0.06, 0.006, 0.006]} />
					</mesh>
				</>
			)}

			{/* Reserved Central Emblem Zone above the VAEL wordmark */}
			<group position={[0, 0.34, 0.01]}>
				{emblem && emblemMaterial ? (
					<mesh material={emblemMaterial}>
						<planeGeometry args={[renderW, renderH]} />
					</mesh>
				) : (
					/* Reserved architectural recess with restrained gold hairline divider (no invented emblem) */
					<group>
						<mesh position={[0, 0, -0.004]} material={pool.backingMaterial}>
							<boxGeometry args={[0.92, 0.44, 0.008]} />
						</mesh>
						<mesh position={[0, -0.24, 0.002]} material={pool.goldRuleMaterial}>
							<boxGeometry args={[0.52, 0.005, 0.005]} />
						</mesh>
					</group>
				)}
			</group>

			{/* Original 3D Extruded Metallic-Gold VAEL Wordmark */}
			<group position={[0, -0.49, 0.005]} scale={[0.84, 0.84, 0.84]}>
				{pool.letterGeometries.map((geom, i) => (
					<mesh
						key={`vael-letter-${i}`}
						geometry={geom}
						position={[VAEL_LETTER_OFFSETS[i], 0, 0]}
						material={pool.goldMaterial}
						castShadow={castShadow}
					/>
				))}
			</group>
		</group>
	);
}
