import { Link } from "react-router-dom";
import type { Product } from "../types";
import { formatPrice } from "../utils/format";

export default function ProductCard({ product }: { product: Product }) {
  const lowStock = product.stock > 0 && product.stock <= 3;

  return (
    <Link
      to={`/products/${product.id}`}
      className="group overflow-hidden rounded-2xl border border-gold/50 bg-white/80 shadow-soft backdrop-blur transition hover:-translate-y-1 hover:shadow-neon"
    >
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-gold-gradient">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <span className="text-5xl font-bold text-ink">
            {product.name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>

      <div className="p-3">
        {product.category && (
          <span className="rounded-md bg-gold/20 px-2 py-0.5 text-xs font-medium text-gold-dark">
            {product.category.name}
          </span>
        )}
        <h3 className="mt-2 truncate text-sm font-semibold">{product.name}</h3>
        <div className="mt-2 flex items-center justify-between">
          <p className="font-bold">{formatPrice(product.price)}</p>
          {product.stock === 0 && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">
              Out of stock
            </span>
          )}
          {lowStock && (
            <span className="rounded-full bg-gold-gradient px-2 py-0.5 text-xs font-medium text-ink">
              Only {product.stock} left
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}