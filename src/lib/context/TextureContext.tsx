// TextureContext.tsx
import { createContext, useContext, useEffect, useMemo, ReactNode } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";

interface Textures {
	concreteWall: THREE.Texture;
	concreteNormal: THREE.Texture;
	plazaStone: THREE.CanvasTexture;
	interiorStone: THREE.CanvasTexture;
	stoneBump: THREE.CanvasTexture;
}

const TextureContext = createContext<Textures | null>(null);

export const useTextures = () => {
	const ctx = useContext(TextureContext);
	if (!ctx) throw new Error("useTextures must be used inside TextureProvider");
	return ctx;
};

function makePrng(initialSeed: number) {
	let seed = initialSeed;
	return () => {
		seed = (seed * 16807) % 2147483647;
		return (seed - 1) / 2147483646;
	};
}

function createDarkStoneSlabTextures(
	repeatX: number,
	repeatY: number,
	size = 1024
): { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
	const colorCanvas = document.createElement("canvas");
	colorCanvas.width = size;
	colorCanvas.height = size;
	const cctx = colorCanvas.getContext("2d");

	const bumpCanvas = document.createElement("canvas");
	bumpCanvas.width = 512;
	bumpCanvas.height = 512;
	const bctx = bumpCanvas.getContext("2d");

	const rand = makePrng(8421);
	const rows = 4;
	const cols = 2;
	const tileW = size / cols;
	const tileH = size / rows;

	if (cctx) {
		cctx.fillStyle = "#3f4146";
		cctx.fillRect(0, 0, size, size);

		// Per-slab natural tonal variation (running bond layout)
		for (let r = 0; r < rows; r++) {
			const stagger = r % 2 === 1 ? tileW * 0.5 : 0;
			for (let c = -1; c <= cols; c++) {
				const x = c * tileW + stagger;
				const y = r * tileH;
				const base = Math.floor(60 + rand() * 14);
				cctx.fillStyle = `rgb(${base}, ${base + 1}, ${base + 4})`;
				cctx.fillRect(x, y, tileW, tileH);

				// Subtle natural mineral clouds inside each stone slab
				for (let k = 0; k < 4; k++) {
					const cx = x + rand() * tileW;
					const cy = y + rand() * tileH;
					const rad = 40 + rand() * 110;
					const shade = rand() > 0.5 ? 118 : 28;
					const grad = cctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
					grad.addColorStop(0, `rgba(${shade},${shade},${shade + 3},0.06)`);
					grad.addColorStop(1, `rgba(${shade},${shade},${shade + 3},0)`);
					cctx.fillStyle = grad;
					cctx.fillRect(x, y, tileW, tileH);
				}

				// Soft diagonal stone vein trace
				cctx.strokeStyle = `rgba(170, 174, 182, ${0.03 + rand() * 0.035})`;
				cctx.lineWidth = 1.2 + rand() * 1.6;
				cctx.beginPath();
				const vx0 = x + rand() * tileW * 0.4;
				const vy0 = y + rand() * tileH;
				cctx.moveTo(vx0, vy0);
				cctx.quadraticCurveTo(
					x + tileW * 0.5,
					y + rand() * tileH,
					x + tileW * (0.65 + rand() * 0.35),
					y + rand() * tileH
				);
				cctx.stroke();
			}
		}

		// Fine micro-pitting mineral grain
		for (let i = 0; i < 11000; i++) {
			const x = rand() * size;
			const y = rand() * size;
			const shade = rand() > 0.5 ? 150 : 20;
			cctx.fillStyle = `rgba(${shade},${shade},${shade},0.035)`;
			cctx.fillRect(x, y, 1.8, 1.8);
		}

		// Recessed dark grout joints
		cctx.strokeStyle = "rgba(18, 19, 22, 0.72)";
		cctx.lineWidth = 3;
		for (let r = 0; r < rows; r++) {
			const y = r * tileH;
			cctx.beginPath();
			cctx.moveTo(0, y);
			cctx.lineTo(size, y);
			cctx.stroke();

			const stagger = r % 2 === 1 ? tileW * 0.5 : 0;
			for (let c = 0; c <= cols; c++) {
				const x = (c * tileW + stagger) % size;
				cctx.beginPath();
				cctx.moveTo(x, y);
				cctx.lineTo(x, y + tileH);
				cctx.stroke();
			}
		}
	}

	if (bctx) {
		bctx.fillStyle = "#888888";
		bctx.fillRect(0, 0, 512, 512);
		for (let i = 0; i < 7000; i++) {
			const x = rand() * 512;
			const y = rand() * 512;
			const v = Math.floor(118 + rand() * 28);
			bctx.fillStyle = `rgb(${v},${v},${v})`;
			bctx.fillRect(x, y, 2, 2);
		}
		bctx.strokeStyle = "#262626";
		bctx.lineWidth = 2;
		const bTileW = 512 / cols;
		const bTileH = 512 / rows;
		for (let r = 0; r < rows; r++) {
			const y = r * bTileH;
			bctx.beginPath();
			bctx.moveTo(0, y);
			bctx.lineTo(512, y);
			bctx.stroke();
			const stagger = r % 2 === 1 ? bTileW * 0.5 : 0;
			for (let c = 0; c <= cols; c++) {
				const x = (c * bTileW + stagger) % 512;
				bctx.beginPath();
				bctx.moveTo(x, y);
				bctx.lineTo(x, y + bTileH);
				bctx.stroke();
			}
		}
	}

	const colorMap = new THREE.CanvasTexture(colorCanvas);
	colorMap.colorSpace = THREE.SRGBColorSpace;
	colorMap.wrapS = colorMap.wrapT = THREE.RepeatWrapping;
	colorMap.repeat.set(repeatX, repeatY);
	colorMap.anisotropy = 4;

	const bumpMap = new THREE.CanvasTexture(bumpCanvas);
	bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
	bumpMap.repeat.set(repeatX, repeatY);
	bumpMap.anisotropy = 4;

	return { colorMap, bumpMap };
}

export const TextureProvider = ({ children }: { children: ReactNode }) => {
	const [concreteWall, concreteNormal] = useLoader(THREE.TextureLoader, [
		"/textures/brushed_concrete_04_diff_1k.jpg",
		"/textures/brushed_concrete_04_nor_gl_1k.jpg",
	]);

	const textures = useMemo<Textures>(() => {
		for (const texture of [concreteWall, concreteNormal]) {
			texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
			texture.repeat.set(3, 2);
			texture.anisotropy = 4;
		}
		concreteWall.colorSpace = THREE.SRGBColorSpace;

		const stone = createDarkStoneSlabTextures(4, 5, 1024);
		const plaza = createDarkStoneSlabTextures(8, 6, 512);

		return {
			concreteWall,
			concreteNormal,
			interiorStone: stone.colorMap,
			stoneBump: stone.bumpMap,
			plazaStone: plaza.colorMap,
		};
	}, [concreteNormal, concreteWall]);

	useEffect(() => {
		return () => {
			textures.interiorStone.dispose();
			textures.stoneBump.dispose();
			textures.plazaStone.dispose();
		};
	}, [textures]);

	return (
		<TextureContext.Provider value={textures}>
			{children}
		</TextureContext.Provider>
	);
};
