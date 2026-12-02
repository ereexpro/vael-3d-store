import type { GarmentSpec, RackConfig } from "./models";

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

export const CAMERA_INTERIOR_POS: [number, number, number] = [0, 1.65, -2.45];
export const CAMERA_INTERIOR_TARGET: [number, number, number] = [0, 1.44, -11.5];

// Transition Timing (seconds)
export const DOOR_OPEN_DELAY_FOR_DOLLY = 0.25;
export const ENTRY_TRANSITION_DURATION = 2.4;

// Stage 2 Clothing Rail Display Zones (aligned to reserved interior plinth bays)
export const DISPLAY_RACKS: RackConfig[] = [
	{
		id: "left",
		position: [-3.85, 0.04, -8.2],
		rotationY: 1.18, // angled inward toward entering visitor
		length: 2.0,
		barHeight: 1.58,
	},
	{
		id: "rear",
		position: [0, 0.04, -12.6],
		rotationY: 0,
		length: 3.6,
		barHeight: 1.6,
	},
	{
		id: "right",
		position: [3.85, 0.04, -8.2],
		rotationY: -1.18, // symmetrical inward angle toward entering visitor
		length: 2.0,
		barHeight: 1.58,
	},
];

// Stage 2 Initial 5 Curated VAEL Streetwear Garments
export const INITIAL_GARMENTS: GarmentSpec[] = [
	{
		id: "black-oversized-tee",
		name: "Black Oversized T-Shirt",
		category: "tshirt",
		color: "#151519",
		trimColor: "#111115",
		roughness: 0.91,
		rackId: "left",
		offsetX: 0,
	},
	{
		id: "offwhite-oversized-tee",
		name: "Off-White Oversized T-Shirt",
		category: "tshirt",
		color: "#eae4d7",
		trimColor: "#dcd5c6",
		roughness: 0.92,
		rackId: "rear",
		offsetX: -1.08,
	},
	{
		id: "black-streetwear-jacket",
		name: "Black Streetwear Jacket",
		category: "jacket",
		color: "#131418",
		trimColor: "#1d1e24",
		roughness: 0.68,
		rackId: "rear",
		offsetX: 0,
	},
	{
		id: "grey-sweatshirt",
		name: "Grey Sweatshirt",
		category: "sweatshirt",
		color: "#6e7178",
		trimColor: "#5e6168",
		roughness: 0.9,
		rackId: "rear",
		offsetX: 1.08,
	},
	{
		id: "charcoal-hoodie",
		name: "Charcoal Hoodie",
		category: "hoodie",
		color: "#2a2c32",
		trimColor: "#222429",
		roughness: 0.91,
		rackId: "right",
		offsetX: 0,
	},
];

