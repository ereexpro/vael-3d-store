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