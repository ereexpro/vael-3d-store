import { useEffect } from "react";
import { VAEL_COLORS } from "../lib/consts";
import type { GarmentProduct } from "../lib/models";

export type ProductDetailPanelProps = {
	product: GarmentProduct;
	onClose: () => void;
};

export default function ProductDetailPanel({
	product,
	onClose,
}: ProductDetailPanelProps) {
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				onClose();
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [onClose]);

	return (
		<>
			{/* Absorbs clicks outside the panel to prevent accidental 3D scene interactions */}
			<div
				className="vael-product-backdrop"
				onClick={onClose}
				aria-hidden="true"
			/>

			<aside
				className="vael-product-panel"
				role="dialog"
				aria-modal="true"
				aria-labelledby="vael-product-title"
				onClick={(e) => e.stopPropagation()}
			>
				<div
					style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						gap: "12px",
						marginBottom: "14px",
					}}
				>
					<span
						style={{
							color: VAEL_COLORS.gold,
							fontSize: "11px",
							fontWeight: 600,
							letterSpacing: "0.22em",
							textTransform: "uppercase",
						}}
					>
						{product.category}
					</span>

					<button
						type="button"
						className="vael-product-close"
						onClick={onClose}
						aria-label="Close product details"
					>
						Close
					</button>
				</div>

				<h2
					id="vael-product-title"
					style={{
						margin: "0 0 16px 0",
						color: VAEL_COLORS.warmWhite,
						fontSize: "21px",
						fontWeight: 500,
						lineHeight: 1.25,
						letterSpacing: "0.05em",
					}}
				>
					{product.name}
				</h2>

				<div
					style={{
						height: "1px",
						background: "rgba(198, 164, 90, 0.35)",
						marginBottom: "16px",
					}}
				/>

				<div
					style={{
						display: "grid",
						gridTemplateColumns: "1fr",
						gap: "10px",
						marginBottom: "18px",
					}}
				>
					<div
						style={{
							backgroundColor: VAEL_COLORS.charcoal,
							padding: "12px 14px",
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "12px",
						}}
					>
						<span
							style={{
								color: "#B5B1A8",
								fontSize: "11px",
								letterSpacing: "0.18em",
								textTransform: "uppercase",
							}}
						>
							Color
						</span>
						<span
							style={{
								display: "inline-flex",
								alignItems: "center",
								gap: "8px",
								color: VAEL_COLORS.warmWhite,
								fontSize: "14px",
								fontWeight: 500,
							}}
						>
							<span
								style={{
									width: "14px",
									height: "14px",
									backgroundColor: product.swatchHex,
									border: "1px solid rgba(242, 240, 234, 0.35)",
									display: "inline-block",
									flexShrink: 0,
								}}
							/>
							{product.color}
						</span>
					</div>

					<div
						style={{
							backgroundColor: VAEL_COLORS.charcoal,
							padding: "12px 14px",
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "12px",
						}}
					>
						<span
							style={{
								color: "#B5B1A8",
								fontSize: "11px",
								letterSpacing: "0.18em",
								textTransform: "uppercase",
							}}
						>
							Price
						</span>
						<span
							style={{
								color: VAEL_COLORS.gold,
								fontSize: "13px",
								fontWeight: 500,
								letterSpacing: "0.04em",
								textAlign: "right",
							}}
						>
							{product.pricePlaceholder}
						</span>
					</div>
				</div>

				<p
					style={{
						margin: 0,
						color: "#D8D5CD",
						fontSize: "14px",
						lineHeight: 1.6,
						letterSpacing: "0.01em",
					}}
				>
					{product.description}
				</p>
			</aside>
		</>
	);
}
