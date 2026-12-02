import * as THREE from "three";

export const VAEL_LETTER_OFFSETS = [-1.05, -0.35, 0.35, 1.05] as const;

export function createVaelLetterGeometries(): THREE.ExtrudeGeometry[] {
	const t = 0.085; // stroke thickness
	const h = 0.56; // letter height
	const extrudeSettings: THREE.ExtrudeGeometryOptions = {
		depth: 0.048,
		bevelEnabled: true,
		bevelThickness: 0.009,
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
