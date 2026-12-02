import type { GarmentProduct } from "./models";

/**
 * Centralized VAEL Stage 3 Product Catalog.
 * Prices are intentionally left as clearly editable placeholders.
 */
export const VAEL_PRODUCTS: GarmentProduct[] = [
	{
		id: "black-oversized-tee",
		name: "Black Oversized T-Shirt",
		category: "T-Shirts",
		pricePlaceholder: "Price TBD (Editable Placeholder)",
		color: "Matte Black",
		swatchHex: "#141417",
		description:
			"Boxy dropped-shoulder silhouette cut from heavyweight brushed cotton jersey with a structured ribbed crew neckline.",
	},
	{
		id: "offwhite-oversized-tee",
		name: "Off-White Oversized T-Shirt",
		category: "T-Shirts",
		pricePlaceholder: "Price TBD (Editable Placeholder)",
		color: "Warm Off-White",
		swatchHex: "#EBE5D8",
		description:
			"Relaxed architectural drape in unbleached warm-white heavyweight jersey, finished with clean shoulder seams and wide half-sleeves.",
	},
	{
		id: "charcoal-hoodie",
		name: "Charcoal Hoodie",
		category: "Hoodies",
		pricePlaceholder: "Price TBD (Editable Placeholder)",
		color: "Charcoal",
		swatchHex: "#2F3238",
		description:
			"Dense loopback fleece hoodie featuring a double-layered sculpted hood, tonal drawcords, kangaroo pocket, and ribbed cuffs.",
	},
	{
		id: "black-streetwear-jacket",
		name: "Black Streetwear Jacket",
		category: "Outerwear",
		pricePlaceholder: "Price TBD (Editable Placeholder)",
		color: "Deep Black",
		swatchHex: "#111114",
		description:
			"Structured cropped outerwear in matte technical twill with folded collar lapels, concealed storm placket, and brushed-gold hardware.",
	},
	{
		id: "grey-sweatshirt",
		name: "Grey Sweatshirt",
		category: "Sweatshirts",
		pricePlaceholder: "Price TBD (Editable Placeholder)",
		color: "Heathered Grey",
		swatchHex: "#7A7D84",
		description:
			"Heavyweight crewneck pullover crafted from soft brushed fleece with tonal ribbed hem, cuffs, and heritage V-stitch collar detail.",
	},
];

export const VAEL_PRODUCTS_BY_ID: Record<string, GarmentProduct> =
	Object.fromEntries(VAEL_PRODUCTS.map((product) => [product.id, product]));
