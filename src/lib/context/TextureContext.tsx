// TextureContext.tsx
import { createContext, useContext, useEffect, useMemo, ReactNode } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";

interface Textures {
	concreteWall: THREE.CanvasTexture;
	plazaStone: THREE.CanvasTexture;
	interiorStone: THREE.Texture;
}

const TextureContext = createContext<Textures | null>(null);

export const useTextures = () => {
	const ctx = useContext(TextureContext);
	if (!ctx) throw new Error("useTextures must be used inside TextureProvider");
	return ctx;
};

function createConcreteTexture(
	baseHex: string,
	seamHex: string,
	repeatX: number,
	repeatY: number,
	size = 512
): THREE.CanvasTexture {
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");

	if (ctx) {
		ctx.fillStyle = baseHex;
		ctx.fillRect(0, 0, size, size);

		// Subtle mineral grain
		let seed = 1337;
		const rand = () => {
			seed = (seed * 16807) % 2147483647;
			return (seed - 1) / 2147483646;
		};

		for (let i = 0; i < 4200; i++) {
			const x = rand() * size;
			const y = rand() * size;
			const alpha = 0.015 + rand() * 0.035;
			const shade = rand() > 0.5 ? 255 : 0;
			ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha})`;
			const w = 1 + rand() * 3;
			ctx.fillRect(x, y, w, w);
		}

		// Architectural panel reveal seams
		ctx.strokeStyle = seamHex;
		ctx.lineWidth = 2;
		const step = size / 2;
		for (let p = step; p < size; p += step) {
			ctx.beginPath();
			ctx.moveTo(p, 0);
			ctx.lineTo(p, size);
			ctx.stroke();

			ctx.beginPath();
			ctx.moveTo(0, p);
			ctx.lineTo(size, p);
			ctx.stroke();
		}
	}

	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.repeat.set(repeatX, repeatY);
	tex.anisotropy = 4;
	return tex;
}

export const TextureProvider = ({ children }: { children: ReactNode }) => {
	const interiorStone = useLoader(
		THREE.TextureLoader,
		"/textures/floor-stone.jpeg"
	);

	const textures = useMemo<Textures>(() => {
		interiorStone.colorSpace = THREE.SRGBColorSpace;
		interiorStone.wrapS = interiorStone.wrapT = THREE.RepeatWrapping;
		interiorStone.repeat.set(4, 5);
		interiorStone.anisotropy = 4;

		const concreteWall = createConcreteTexture(
			"#2c2c2e",
			"rgba(9, 9, 9, 0.35)",
			3,
			2
		);

		const plazaStone = createConcreteTexture(
			"#1c1c1e",
			"rgba(9, 9, 9, 0.55)",
			10,
			10
		);

		return { concreteWall, plazaStone, interiorStone };
	}, [interiorStone]);

	useEffect(() => {
		return () => {
			textures.concreteWall.dispose();
			textures.plazaStone.dispose();
		};
	}, [textures]);

	return (
		<TextureContext.Provider value={textures}>
			{children}
		</TextureContext.Provider>
	);
};
