export function isMobile() {
	if (typeof navigator === "undefined") return false;
	return /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(
		navigator.userAgent
	);
}

export function isSoftwareWebGL(): boolean {
	if (typeof document === "undefined") return false;
	try {
		const canvas = document.createElement("canvas");
		const gl =
			canvas.getContext("webgl2") ||
			(canvas.getContext("webgl") as WebGLRenderingContext | null);
		if (!gl) return true;
		const ext = gl.getExtension("WEBGL_debug_renderer_info");
		const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
		const gpu = String(gl.getParameter(param) || "");
		gl.getExtension("WEBGL_lose_context")?.loseContext();
		return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
	} catch {
		return false;
	}
}