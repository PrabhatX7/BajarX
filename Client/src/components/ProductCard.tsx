import { Link } from "react-router-dom";
import { ImageOff } from "lucide-react";
import type { Product } from "../types";
import { formatPrice } from "../utils/format";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="group overflow-hidden rounded-2xl border border-gold/40 bg-white transition hover:shadow-glow"
    >
      <div className="flex aspect-square items-center justify-center bg-gray-50">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <ImageOff className="text-gray-300" size={40} />
        )}
      </div>
      <div className="p-3">
        <h3 className="truncate text-sm font-semibold">{product.name}</h3>
        <p className="mt-1 font-bold text-gold-dark">{formatPrice(product.price)}</p>
        {product.stock === 0 && <p className="mt-1 text-xs text-red-600">Out of stock</p>}
      </div>
    </Link>
  );
}