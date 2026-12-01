// VAEL Brand Palette
export const VAEL_COLORS = {
	black: "#090909",
	charcoal: "#292929",
	grey: "#777777",
	gold: "#C6A45A",
	warmWhite: "#F2F0EA",
	warmLight: "#FFE7C4",
} as const;

// Storefront & Interior Architectural Dimensions (meters)
export const FACADE_WIDTH = 14.0;
export const FACADE_HEIGHT = 5.6;
export const FACADE_DEPTH = 0.56;

export const PORTAL_WIDTH = 2.8;
export const PORTAL_HEIGHT = 3.6;

// Monumental single glass pivot door inside the steel portal
export const DOOR_WIDTH = 2.36;
export const DOOR_HEIGHT = 3.04;
export const DOOR_THICKNESS = 0.05;
export const DOOR_PIVOT_X = -DOOR_WIDTH / 2;
export const DOOR_OPEN_ANGLE = Math.PI * 0.48; // ~86 deg inward (-Z)

// Interior Boutique Shell
export const INTERIOR_WIDTH = 12.6;
export const INTERIOR_HEIGHT = 4.55;
export const INTERIOR_DEPTH = 15.0;

// Camera Waypoints
export const CAMERA_EXTERIOR_POS: [number, number, number] = [0, 1.75, 8.8];
export const CAMERA_EXTERIOR_TARGET: [number, number, number] = [0, 2.25, 0];

export const CAMERA_THRESHOLD_POS: [number, number, number] = [0, 1.68, 2.1];
export const CAMERA_THRESHOLD_TARGET: [number, number, number] = [0, 1.72, -6.5];

export const CAMERA_INTERIOR_POS: [number, number, number] = [0, 1.65, -4.4];
export const CAMERA_INTERIOR_TARGET: [number, number, number] = [0, 1.52, -11.5];

// Transition Timing (seconds)
export const DOOR_OPEN_DELAY_FOR_DOLLY = 0.25;
export const ENTRY_TRANSITION_DURATION = 2.4;

