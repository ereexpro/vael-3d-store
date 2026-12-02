export type ScenePhase = "exterior" | "entering" | "interior";

export type CartItem = {
	id?: string;
	name: string;
	quantity: number;
	price?: string;
	currency?: string;
};

export type Cart = {
	id: string;
	items: CartItem[];
};

export type Product = {
	id: string;
	name: string;
	price: string;
	description?: string;
	currency?: string;
	category?: string;
	color?: string;
	photoUrl?: string;
};

export type GarmentCategory = "tshirt" | "hoodie" | "jacket" | "sweatshirt";

export type RackId = "left" | "right" | "rear";

export type GarmentSpec = {
	id: string;
	name: string;
	category: GarmentCategory;
	color: string;
	trimColor: string;
	roughness: number;
	rackId: RackId;
	offsetX: number;
};

export type RackConfig = {
	id: RackId;
	position: [number, number, number];
	rotationY: number;
	length: number;
	barHeight: number;
};

export type GarmentProduct = {
	id: string;
	name: string;
	category: string;
	/** Editable price placeholder — replace with final retail pricing before launch */
	pricePlaceholder: string;
	color: string;
	swatchHex: string;
	description: string;
};