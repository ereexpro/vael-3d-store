import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Sky } from "@react-three/drei";
import { Sky as SkyObject } from "three/examples/jsm/objects/Sky.js";
import { CAMERA_EXTERIOR_POS, VAEL_COLORS } from "../lib/consts";
import { isSoftwareWebGL } from "../lib/functions";
import { VAEL_PRODUCTS_BY_ID } from "../lib/products";
import { Cart, Product, ScenePhase } from "../lib/models";
import { TextureProvider } from "../lib/context/TextureContext";
import { Loader } from "./Loader";
import CameraRig from "./CameraRig";
import ExteriorStorefront from "./ExteriorStorefront";

// Keep the initial exterior route lean: interior geometry and product UI are
// downloaded only when the visitor enters the store or opens a product.
const InteriorBlockout = lazy(() => import("./InteriorBlockout"));
const ProductDetailPanel = lazy(() => import("./ProductDetailPanel"));

export type VirtualShopProps = {
	products?: Product[];
	cart?: Cart;
	onAddToCart?: (productId: string, quantity: number) => void;
	onCheckout?: () => void;
};

function SceneReady({ onReady }: { onReady: () => void }) {
	useEffect(() => {
		onReady();
	}, [onReady]);
	return null;
}

function StudioEnvironment({ phase }: { phase: ScenePhase }) {
	const { gl, scene } = useThree();
	const environmentsRef = useRef<{
		pmrem: THREE.PMREMGenerator;
		sky: THREE.Texture;
		skyRT: THREE.WebGLRenderTarget;
		skyObject: SkyObject;
		skyScene: THREE.Scene;
		reflectionContext: THREE.Group;
		room: THREE.Texture | null;
		roomRT: THREE.WebGLRenderTarget | null;
		roomEnv: RoomEnvironment | null;
	} | null>(null);

	useEffect(() => {
		const pmrem = new THREE.PMREMGenerator(gl);

		// Only bake the exterior sky during the initial visit; defer the room
		// environment until the visitor actually enters the boutique.
		const skyScene = new THREE.Scene();
		const skyObject = new SkyObject();
		skyObject.scale.setScalar(10000);
		skyObject.material.uniforms["turbidity"].value = 8;
		skyObject.material.uniforms["rayleigh"].value = 2.1;
		skyObject.material.uniforms["mieCoefficient"].value = 0.005;
		skyObject.material.uniforms["mieDirectionalG"].value = 0.82;
		skyObject.material.uniforms["sunPosition"].value.set(-18, 5, 12);
		skyScene.add(skyObject);

		// Static architectural reflection cards give exterior glazing real shapes
		// to reflect instead of a featureless blue sky. Baked once into PMREM.
		const reflectionContext = new THREE.Group();
		const darkFacade = new THREE.MeshBasicMaterial({ color: "#292722" });
		const warmFacade = new THREE.MeshBasicMaterial({ color: "#514638" });
		const warmWindow = new THREE.MeshBasicMaterial({ color: "#c5a477" });
		const reflectionGround = new THREE.Mesh(
			new THREE.PlaneGeometry(80, 80),
			new THREE.MeshBasicMaterial({ color: "#343330" })
		);
		reflectionGround.rotation.x = -Math.PI / 2;
		reflectionGround.position.y = -0.35;
		reflectionContext.add(reflectionGround);

		for (const side of [-1, 1]) {
			const x = side * 15;
			const block = new THREE.Mesh(new THREE.BoxGeometry(8, 15, 1.4), darkFacade);
			block.position.set(x, 7.1, 10);
			reflectionContext.add(block);

			for (const y of [2.2, 4.7, 7.2, 9.7, 12.2]) {
				const band = new THREE.Mesh(new THREE.BoxGeometry(6.7, 1.15, 0.04), warmFacade);
				band.position.set(x, y, 10.74);
				reflectionContext.add(band);
				for (const offset of [-2.1, 0, 2.1]) {
					const pane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.78, 0.025), warmWindow);
					pane.position.set(x + offset, y, 10.78);
					reflectionContext.add(pane);
				}
			}
		}
		skyScene.add(reflectionContext);
		const skyRT = pmrem.fromScene(skyScene, 0.04);

		environmentsRef.current = {
			pmrem,
			sky: skyRT.texture,
			skyRT,
			skyObject,
			skyScene,
			reflectionContext,
			room: null,
			roomRT: null,
			roomEnv: null,
		};
		scene.environment = skyRT.texture;
		scene.environmentIntensity = 0.72;

		return () => {
			scene.environment = null;
			const environments = environmentsRef.current;
			environmentsRef.current = null;
			environments?.roomRT?.dispose();
			environments?.roomEnv?.dispose();
			environments?.skyRT.dispose();
			environments?.skyScene.remove(environments.skyObject);
			if (environments?.reflectionContext) {
				environments.skyScene.remove(environments.reflectionContext);
				environments.reflectionContext.traverse((object) => {
					if (object instanceof THREE.Mesh) {
						object.geometry.dispose();
						const materials = Array.isArray(object.material) ? object.material : [object.material];
						materials.forEach((material) => material.dispose());
					}
				});
			}
			environments?.skyObject.geometry.dispose();
			environments?.skyObject.material.dispose();
			environments?.pmrem.dispose();
		};
	}, [gl, scene]);

	useEffect(() => {
		const environments = environmentsRef.current;
		if (!environments) return;
		const useExterior = phase === "exterior" || phase === "entering";

		if (!useExterior && !environments.room) {
			const roomEnv = new RoomEnvironment();
			const roomRT = environments.pmrem.fromScene(roomEnv, 0.04);
			environments.roomEnv = roomEnv;
			environments.roomRT = roomRT;
			environments.room = roomRT.texture;
		}

		scene.environment = useExterior
			? environments.sky
			: environments.room ?? environments.sky;
		scene.environmentIntensity = useExterior ? 0.72 : 0.88;
	}, [phase, scene]);

	return null;
}
function SoftwareFramePacer({ active, frameDelayMs = 75 }: { active: boolean; frameDelayMs?: number }) {
	const { gl, invalidate } = useThree();

	useEffect(() => {
		if (!active) return;
		let cancelled = false;
		let timerId = 0;

		const scheduleNext = () => {
			if (cancelled) return;
			const ctx = gl.getContext() as WebGL2RenderingContext;
			const sync =
				typeof ctx.fenceSync === "function"
					? ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0)
					: null;
			if (sync) {
				ctx.flush();
				const poll = () => {
					if (cancelled) {
						ctx.deleteSync(sync);
						return;
					}
					const state = ctx.getSyncParameter(sync, ctx.SYNC_STATUS);
					if (state === ctx.UNSIGNALED) {
						timerId = window.setTimeout(poll, 8);
					} else {
						ctx.deleteSync(sync);
						timerId = window.setTimeout(() => {
							if (!cancelled) {
								invalidate();
								scheduleNext();
							}
						}, frameDelayMs);
					}
				};
				timerId = window.setTimeout(poll, 8);
			} else {
				timerId = window.setTimeout(() => {
					if (!cancelled) {
						invalidate();
						scheduleNext();
					}
				}, frameDelayMs);
			}
		};

		invalidate();
		scheduleNext();

		return () => {
			cancelled = true;
			window.clearTimeout(timerId);
		};
	}, [active, frameDelayMs, gl, invalidate]);

	return null;
}

export default function VirtualShop(_props: VirtualShopProps) {
	const [phase, setPhase] = useState<ScenePhase>("exterior");
	const [loaded, setLoaded] = useState(false);
	const [showOverlay, setShowOverlay] = useState(true);
	const [contextLost, setContextLost] = useState(false);
	const [selectedProductId, setSelectedProductId] = useState<string | null>(
		null
	);

	const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
	const softwareGl = useMemo(() => isSoftwareWebGL(), []);
	const mobileDevice = useMemo(
		() => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(navigator.userAgent),
		[]
	);
	const reducedGraphics = softwareGl || mobileDevice;
	const selectedProduct = selectedProductId
		? (VAEL_PRODUCTS_BY_ID[selectedProductId] ?? null)
		: null;

	useEffect(() => {
		document.title = "VAEL — Flagship Boutique";
		return () => {
			rendererRef.current?.dispose();
		};
	}, []);

	const handleLoaded = useCallback(() => {
		setLoaded(true);
		const timer = setTimeout(() => {
			setShowOverlay(false);
		}, 650);
		return () => clearTimeout(timer);
	}, []);

	const handleDoorTrigger = useCallback(() => {
		setSelectedProductId(null);
		setPhase((prev) => (prev === "exterior" ? "entering" : prev));
	}, []);

	const handleEnterComplete = useCallback(() => {
		setPhase((prev) => (prev === "entering" ? "interior" : prev));
	}, []);

	const handleReturnExterior = useCallback(() => {
		setSelectedProductId(null);
		setPhase((prev) => (prev === "interior" ? "exterior" : prev));
	}, []);

	const handleSelectGarment = useCallback((garmentId: string) => {
		setSelectedProductId((prev) =>
			prev === null && VAEL_PRODUCTS_BY_ID[garmentId] ? garmentId : prev
		);
	}, []);

	const handleCloseProduct = useCallback(() => {
		setSelectedProductId(null);
	}, []);

	return (
		<div
			style={{
				position: "relative",
				width: "100vw",
				height: "100dvh",
				backgroundColor: VAEL_COLORS.black,
				overflow: "hidden",
			}}
		>
			{/* Minimal Top Brand Header */}
			<header
				style={{
					position: "absolute",
					top: 0,
					left: 0,
					right: 0,
					zIndex: 20,
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					padding: "20px 24px",
					pointerEvents: "none",
				}}
			>
				<span
					style={{
						color: VAEL_COLORS.warmWhite,
						fontSize: "15px",
						fontWeight: 600,
						letterSpacing: "0.38em",
						whiteSpace: "nowrap",
					}}
				>
					VAEL
				</span>

				{phase === "interior" && !selectedProduct && (
					<button
						type="button"
						className="vael-ghost-btn"
						onClick={handleReturnExterior}
						style={{ pointerEvents: "auto" }}
					>
						Exterior
					</button>
				)}
			</header>

			{/* Subtle Interactive Cue in Interior */}
			{phase === "interior" && !selectedProduct && (
				<div
					style={{
						position: "absolute",
						left: "50%",
						bottom: "22px",
						transform: "translateX(-50%)",
						zIndex: 20,
						pointerEvents: "none",
						padding: "8px 14px",
						background: "rgba(9, 9, 9, 0.72)",
						border: "1px solid rgba(198, 164, 90, 0.28)",
					}}
				>
					<span
						style={{
							color: VAEL_COLORS.warmWhite,
							fontSize: "11px",
							letterSpacing: "0.18em",
							textTransform: "uppercase",
							whiteSpace: "nowrap",
						}}
					>
						Select any garment to inspect
					</span>
				</div>
			)}

			{/* Subtle ENTER VAEL Hint / Action near Entrance */}
			{phase === "exterior" && loaded && (
				<div
					style={{
						position: "absolute",
						left: "50%",
						bottom: "28px",
						transform: "translateX(-50%)",
						zIndex: 20,
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						gap: "8px",
					}}
				>
					<button
						type="button"
						className="vael-enter-btn"
						onClick={handleDoorTrigger}
					>
						<span>ENTER VAEL</span>
					</button>
					<span
						style={{
							color: VAEL_COLORS.grey,
							fontSize: "11px",
							letterSpacing: "0.16em",
							textTransform: "uppercase",
							whiteSpace: "nowrap",
						}}
					>
						Select door to enter
					</span>
				</div>
			)}

			{contextLost ? (
				<div
					style={{
						width: "100%",
						height: "100%",
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						justifyContent: "center",
						gap: "12px",
						color: VAEL_COLORS.warmWhite,
					}}
				>
					<span style={{ letterSpacing: "0.35em", fontSize: "18px" }}>
						VAEL
					</span>
					<span style={{ color: VAEL_COLORS.grey, fontSize: "13px" }}>
						3D viewport paused. Reload to resume.
					</span>
				</div>
			) : (
				<Canvas
					style={{ width: "100%", height: "100%", display: "block" }}
					frameloop={reducedGraphics ? "demand" : "always"}
					dpr={reducedGraphics ? 0.85 : [1, 1.35]}
					shadows={!reducedGraphics}
					gl={{
						antialias: !reducedGraphics,
						powerPreference: "high-performance",
					}}
					camera={{
						fov: 48,
						near: 0.1,
						far: 500,
						position: CAMERA_EXTERIOR_POS,
					}}
					onCreated={({ gl }) => {
						rendererRef.current = gl;
						gl.outputColorSpace = THREE.SRGBColorSpace;
						gl.toneMapping = THREE.ACESFilmicToneMapping;
						gl.toneMappingExposure = 1.08;
						gl.shadowMap.enabled = !reducedGraphics;
						gl.shadowMap.type = THREE.PCFSoftShadowMap;

						gl.domElement.addEventListener("webglcontextlost", (e) => {
							e.preventDefault();
							setContextLost(true);
						});
						gl.domElement.addEventListener("webglcontextrestored", () => {
							setContextLost(false);
						});
					}}
				>
					<color attach="background" args={[VAEL_COLORS.black]} />
					{/* Atmospheric dusk sky replaces the empty black void above the flagship. */}
					<Sky
						distance={450}
						sunPosition={[-18, 5, 12]}
						turbidity={8}
						rayleigh={2.1}
						mieCoefficient={0.005}
						mieDirectionalG={0.82}
					/>
					<fog attach="fog" args={["#17191b", 28, 115]} />

					<Suspense fallback={<Loader onLoaded={handleLoaded} />}>
						<StudioEnvironment phase={phase} />
						<SoftwareFramePacer active={reducedGraphics} frameDelayMs={mobileDevice ? 40 : 75} />
						<TextureProvider>
							<SceneReady onReady={handleLoaded} />

							{/* Balanced Architectural Key / Fill Lighting */}
							<ambientLight intensity={0.45} color="#ebe7df" />
							<hemisphereLight
								args={["#eaeef5", "#35312c", 0.85]}
							/>
							<directionalLight
								position={[6, 10, 9]}
								intensity={1.35}
								color="#fff1dc"
								castShadow={!reducedGraphics}
								shadow-mapSize-width={512}
								shadow-mapSize-height={512}
								shadow-camera-near={1}
								shadow-camera-far={30}
								shadow-camera-left={-9}
								shadow-camera-right={9}
								shadow-camera-top={8}
								shadow-camera-bottom={-4}
								shadow-bias={-0.0005}
								shadow-normalBias={0.02}
							/>

							<CameraRig
								phase={phase}
								freezeLook={Boolean(selectedProduct)}
								onEnterComplete={handleEnterComplete}
							/>

							{phase !== "interior" && (
								<ExteriorStorefront
									phase={phase}
									onDoorClick={handleDoorTrigger}
								/>
							)}

							{phase !== "exterior" && (
								<Suspense fallback={null}>
									<InteriorBlockout
										interactive={phase === "interior" && !selectedProduct}
										onSelectGarment={handleSelectGarment}
									/>
								</Suspense>
							)}
						</TextureProvider>
					</Suspense>
				</Canvas>
			)}

			{selectedProduct && (
				<Suspense fallback={null}>
					<ProductDetailPanel
						product={selectedProduct}
						onClose={handleCloseProduct}
					/>
				</Suspense>
			)}

			{/* VAEL Branded Preloader Overlay */}
			{showOverlay && (
				<div
					style={{
						position: "absolute",
						inset: 0,
						background: VAEL_COLORS.black,
						display: "flex",
						flexDirection: "column",
						justifyContent: "center",
						alignItems: "center",
						gap: "12px",
						pointerEvents: "none",
						transition: "opacity 600ms ease",
						opacity: loaded ? 0 : 1,
						zIndex: 100,
					}}
				>
					<span
						style={{
							color: VAEL_COLORS.gold,
							fontSize: "24px",
							fontWeight: 500,
							letterSpacing: "0.48em",
						}}
					>
						VAEL
					</span>
				</div>
			)}
		</div>
	);
}
