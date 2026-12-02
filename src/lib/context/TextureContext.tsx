// TextureContext.tsx
import { createContext, useContext, useEffect, useMemo, ReactNode } from "react";
import * as THREE from "three";

interface Textures {
	concreteWall: THREE.CanvasTexture;
	concreteBump: THREE.CanvasTexture;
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

function createArchitecturalConcreteTextures(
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

	const rand = makePrng(2027);

	if (cctx) {
		cctx.fillStyle = "#343538";
		cctx.fillRect(0, 0, size, size);

		// Large soft troweled concrete clouds to break up repetition
		for (let i = 0; i < 42; i++) {
			const x = rand() * size;
			const y = rand() * size;
			const r = size * (0.14 + rand() * 0.22);
			const tone = rand() > 0.5 ? 220 : 18;
			const alpha = 0.018 + rand() * 0.025;
			const grad = cctx.createRadialGradient(x, y, 0, x, y, r);
			grad.addColorStop(0, `rgba(${tone},${tone},${tone},${alpha})`);
			grad.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
			cctx.fillStyle = grad;
			cctx.fillRect(0, 0, size, size);
		}

		// Fine mineral aggregate speckle
		for (let i = 0; i < 14000; i++) {
			const x = rand() * size;
			const y = rand() * size;
			const shade = rand() > 0.45 ? 235 : 14;
			const alpha = 0.012 + rand() * 0.028;
			cctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha})`;
			const w = 1 + rand() * 2.4;
			cctx.fillRect(x, y, w, w);
		}

		// Architectural panel reveal divisions (asymmetric luxury slab layout)
		const cols = [0, size * 0.5];
		const rows = [0, size * 0.34, size * 0.68];
		cctx.strokeStyle = "rgba(10, 10, 12, 0.42)";
		cctx.lineWidth = 2.5;
		for (const x of cols) {
			if (x === 0) continue;
			cctx.beginPath();
			cctx.moveTo(x, 0);
			cctx.lineTo(x, size);
			cctx.stroke();
		}
		for (const y of rows) {
			if (y === 0) continue;
			cctx.beginPath();
			cctx.moveTo(0, y);
			cctx.lineTo(size, y);
			cctx.stroke();
		}

		// Subtle architectural form-tie recesses near panel corners
		cctx.fillStyle = "rgba(12, 12, 14, 0.42)";
		const inset = 34;
		for (const xBase of [0, size * 0.5]) {
			for (const yBase of [0, size * 0.34, size * 0.68]) {
				const wPanel = size * 0.5;
				const hPanel =
					yBase === size * 0.68 ? size * 0.32 : size * 0.34;
				const ties = [
					[xBase + inset, yBase + inset],
					[xBase + wPanel - inset, yBase + inset],
					[xBase + inset, yBase + hPanel - inset],
					[xBase + wPanel - inset, yBase + hPanel - inset],
				];
				for (const [tx, ty] of ties) {
					cctx.beginPath();
					cctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
					cctx.fill();
				}
			}
		}
	}

	if (bctx) {
		bctx.fillStyle = "#808080";
		bctx.fillRect(0, 0, 512, 512);
		for (let i = 0; i < 9000; i++) {
			const x = rand() * 512;
			const y = rand() * 512;
			const v = Math.floor(110 + rand() * 38);
			bctx.fillStyle = `rgb(${v},${v},${v})`;
			bctx.fillRect(x, y, 2, 2);
		}
		bctx.strokeStyle = "#363636";
		bctx.lineWidth = 2;
		bctx.beginPath();
		bctx.moveTo(256, 0);
		bctx.lineTo(256, 512);
		bctx.moveTo(0, 174);
		bctx.lineTo(512, 174);
		bctx.moveTo(0, 348);
		bctx.lineTo(512, 348);
		bctx.stroke();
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
	const textures = useMemo<Textures>(() => {
		const concrete = createArchitecturalConcreteTextures(3, 2, 1024);
		const stone = createDarkStoneSlabTextures(4, 5, 1024);
		const plaza = createDarkStoneSlabTextures(8, 6, 512);

		return {
			concreteWall: concrete.colorMap,
			concreteBump: concrete.bumpMap,
			interiorStone: stone.colorMap,
			stoneBump: stone.bumpMap,
			plazaStone: plaza.colorMap,
		};
	}, []);

	useEffect(() => {
		return () => {
			textures.concreteWall.dispose();
			textures.concreteBump.dispose();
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
