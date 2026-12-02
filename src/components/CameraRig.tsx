import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import {
	CAMERA_EXTERIOR_POS,
	CAMERA_EXTERIOR_TARGET,
	CAMERA_INTERIOR_POS,
	CAMERA_INTERIOR_TARGET,
	CAMERA_THRESHOLD_POS,
	CAMERA_THRESHOLD_TARGET,
	DOOR_OPEN_DELAY_FOR_DOLLY,
	ENTRY_TRANSITION_DURATION,
} from "../lib/consts";
import { ScenePhase } from "../lib/models";

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(...CAMERA_EXTERIOR_TARGET);
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3(...CAMERA_THRESHOLD_POS);
const _p2 = new THREE.Vector3(...CAMERA_INTERIOR_POS);
const _t0 = new THREE.Vector3(...CAMERA_EXTERIOR_TARGET);
const _t1 = new THREE.Vector3(...CAMERA_THRESHOLD_TARGET);
const _t2 = new THREE.Vector3(...CAMERA_INTERIOR_TARGET);

function easeInOutCubic(t: number): number {
	return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function evalQuadraticBezier(
	out: THREE.Vector3,
	a: THREE.Vector3,
	b: THREE.Vector3,
	c: THREE.Vector3,
	t: number
): THREE.Vector3 {
	const inv = 1 - t;
	out
		.set(0, 0, 0)
		.addScaledVector(a, inv * inv)
		.addScaledVector(b, 2 * inv * t)
		.addScaledVector(c, t * t);
	return out;
}

export default function CameraRig({
	phase,
	freezeLook = false,
	onEnterComplete,
}: {
	phase: ScenePhase;
	freezeLook?: boolean;
	onEnterComplete: () => void;
}) {
	const { camera, size, pointer, gl } = useThree();
	const transitionStartRef = useRef<number | null>(null);
	const completedRef = useRef(false);
	const lastPointerRef = useRef({ x: 0, y: 0 });
	const portraitPanRef = useRef(0);
	const onEnterCompleteRef = useRef(onEnterComplete);
	onEnterCompleteRef.current = onEnterComplete;

	useEffect(() => {
		if (phase === "entering") {
			transitionStartRef.current = performance.now();
			completedRef.current = false;
			portraitPanRef.current = 0;
		} else {
			transitionStartRef.current = null;
			completedRef.current = false;
			if (phase === "exterior") {
				portraitPanRef.current = 0;
			}
		}
	}, [phase]);

	useEffect(() => {
		if (phase !== "interior" || freezeLook) return;
		const dom = gl.domElement;
		let dragging = false;
		let lastX = 0;

		const onDown = (e: PointerEvent) => {
			if (size.width / Math.max(1, size.height) >= 0.95) return;
			dragging = true;
			lastX = e.clientX;
		};
		const onMove = (e: PointerEvent) => {
			if (!dragging) return;
			const dx = e.clientX - lastX;
			lastX = e.clientX;
			// Dragging finger left reveals racks to the right (+X) and vice versa
			portraitPanRef.current = THREE.MathUtils.clamp(
				portraitPanRef.current - (dx / Math.max(1, size.width)) * 11,
				-6.2,
				6.2
			);
		};
		const onUp = () => {
			dragging = false;
		};

		dom.addEventListener("pointerdown", onDown);
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onUp);
		return () => {
			dom.removeEventListener("pointerdown", onDown);
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onUp);
		};
	}, [freezeLook, gl, phase, size.height, size.width]);

	useFrame((_, rawDelta) => {
		const delta = Math.min(rawDelta, 0.15);
		const aspect = size.width / Math.max(1, size.height);
		const isPortrait = aspect < 0.95;

		// Keep storefront & signage cleanly framed on narrow portrait viewports
		const exteriorZ = isPortrait ? 20.5 : CAMERA_EXTERIOR_POS[2];
		// Lower the portrait look target to trade empty sky for more storefront in frame.
		const exteriorTargetY = isPortrait ? 3.5 : CAMERA_EXTERIOR_TARGET[1];
		// Tighter exterior framing gives the architecture more vertical presence without changing the interior composition.
		const targetFov =
			phase === "interior" ? (isPortrait ? 56 : 48) : isPortrait ? 50 : 42;
		if (
			camera instanceof THREE.PerspectiveCamera &&
			Math.abs(camera.fov - targetFov) > 0.05
		) {
			camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, delta);
			camera.updateProjectionMatrix();
		}

		if (phase === "exterior") {
			const px = THREE.MathUtils.clamp(pointer.x, -1, 1) * 0.24;
			const py = THREE.MathUtils.clamp(pointer.y, -1, 1) * 0.08;

			_desiredPos.set(
				CAMERA_EXTERIOR_POS[0] + px,
				CAMERA_EXTERIOR_POS[1] + py,
				exteriorZ
			);
			_desiredTarget.set(
				CAMERA_EXTERIOR_TARGET[0],
				exteriorTargetY,
				CAMERA_EXTERIOR_TARGET[2]
			);

			camera.position.x = THREE.MathUtils.damp(
				camera.position.x,
				_desiredPos.x,
				4,
				delta
			);
			camera.position.y = THREE.MathUtils.damp(
				camera.position.y,
				_desiredPos.y,
				4,
				delta
			);
			camera.position.z = THREE.MathUtils.damp(
				camera.position.z,
				_desiredPos.z,
				4,
				delta
			);

			_currentLookAt.x = THREE.MathUtils.damp(
				_currentLookAt.x,
				_desiredTarget.x,
				4,
				delta
			);
			_currentLookAt.y = THREE.MathUtils.damp(
				_currentLookAt.y,
				_desiredTarget.y,
				4,
				delta
			);
			_currentLookAt.z = THREE.MathUtils.damp(
				_currentLookAt.z,
				_desiredTarget.z,
				4,
				delta
			);
			camera.lookAt(_currentLookAt);
			return;
		}

		if (phase === "entering") {
			_t0.y = exteriorTargetY;
			const startMs = transitionStartRef.current ?? performance.now();
			const elapsed = (performance.now() - startMs) / 1000;
			const dollyElapsed = Math.max(0, elapsed - DOOR_OPEN_DELAY_FOR_DOLLY);
			const dollyDuration =
				ENTRY_TRANSITION_DURATION - DOOR_OPEN_DELAY_FOR_DOLLY;
			const rawT = THREE.MathUtils.clamp(dollyElapsed / dollyDuration, 0, 1);
			const t = easeInOutCubic(rawT);

			_p0.set(CAMERA_EXTERIOR_POS[0], CAMERA_EXTERIOR_POS[1], exteriorZ);
			evalQuadraticBezier(_desiredPos, _p0, _p1, _p2, t);
			evalQuadraticBezier(_desiredTarget, _t0, _t1, _t2, t);

			camera.position.x = THREE.MathUtils.damp(
				camera.position.x,
				_desiredPos.x,
				16,
				delta
			);
			camera.position.y = THREE.MathUtils.damp(
				camera.position.y,
				_desiredPos.y,
				16,
				delta
			);
			camera.position.z = THREE.MathUtils.damp(
				camera.position.z,
				_desiredPos.z,
				16,
				delta
			);

			_currentLookAt.x = THREE.MathUtils.damp(
				_currentLookAt.x,
				_desiredTarget.x,
				14,
				delta
			);
			_currentLookAt.y = THREE.MathUtils.damp(
				_currentLookAt.y,
				_desiredTarget.y,
				14,
				delta
			);
			_currentLookAt.z = THREE.MathUtils.damp(
				_currentLookAt.z,
				_desiredTarget.z,
				14,
				delta
			);
			camera.lookAt(_currentLookAt);

			if (
				rawT >= 1 &&
				camera.position.distanceTo(_p2) < 0.08 &&
				!completedRef.current
			) {
				camera.position.copy(_p2);
				_currentLookAt.copy(_t2);
				camera.lookAt(_currentLookAt);
				completedRef.current = true;
				onEnterCompleteRef.current();
			}
			return;
		}

		// phase === "interior": stable composed architectural viewpoint with subtle parallax
		if (!freezeLook && !isPortrait) {
			lastPointerRef.current.x = THREE.MathUtils.clamp(pointer.x, -1, 1);
			lastPointerRef.current.y = THREE.MathUtils.clamp(pointer.y, -1, 1);
		}
		const ix = isPortrait ? 0 : lastPointerRef.current.x * 0.28;
		const iy = isPortrait ? 0 : lastPointerRef.current.y * 0.08;
		const lookOffsetX = isPortrait ? portraitPanRef.current : ix * 1.1;

		_desiredPos.set(
			CAMERA_INTERIOR_POS[0] + ix * 0.5,
			CAMERA_INTERIOR_POS[1] + iy * 0.5,
			CAMERA_INTERIOR_POS[2]
		);
		_desiredTarget.set(
			CAMERA_INTERIOR_TARGET[0] + lookOffsetX,
			CAMERA_INTERIOR_TARGET[1] + iy * 0.6,
			CAMERA_INTERIOR_TARGET[2]
		);

		camera.position.x = THREE.MathUtils.damp(
			camera.position.x,
			_desiredPos.x,
			3.5,
			delta
		);
		camera.position.y = THREE.MathUtils.damp(
			camera.position.y,
			_desiredPos.y,
			3.5,
			delta
		);
		camera.position.z = THREE.MathUtils.damp(
			camera.position.z,
			_desiredPos.z,
			3.5,
			delta
		);

		_currentLookAt.x = THREE.MathUtils.damp(
			_currentLookAt.x,
			_desiredTarget.x,
			3.5,
			delta
		);
		_currentLookAt.y = THREE.MathUtils.damp(
			_currentLookAt.y,
			_desiredTarget.y,
			3.5,
			delta
		);
		_currentLookAt.z = THREE.MathUtils.damp(
			_currentLookAt.z,
			_desiredTarget.z,
			3.5,
			delta
		);
		camera.lookAt(_currentLookAt);
	});

	return null;
}
