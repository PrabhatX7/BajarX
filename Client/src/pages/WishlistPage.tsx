import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import ProductCard from "../components/ProductCard";
import { useShop } from "../context/ShopContext";
import type { Product } from "../types";

export default function WishlistPage() {
    const { addToCart, toggleWishlist } = useShop();
    const [products, setProducts] = useState<Product[] | null>(null);
    const [message, setMessage] = useState("");

    useEffect(() => {
        api<Product[]>("/wishlist")
            .then(setProducts)
            .catch(() => setProducts([]));
    }, []);

    const handleRemove = async (productId: number) => {
        await toggleWishlist(productId);
        setProducts((prev) => prev?.filter((p) => p.id !== productId) ?? null);
    };

    const handleAdd = async (productId: number) => {
        setMessage("");
        try {
            await addToCart(productId);
            setMessage("Added to cart.");
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "Could not add to cart");
        }
    };

    if (!products) return <p className="text-gray-500">Loading wishlist...</p>;

    return (
        <div>
            <h1 className="text-2xl font-bold">Your wishlist</h1>
            {message && <p className="mt-2 text-sm text-gray-600">{message}</p>}

            {products.length === 0 ? (
                <p className="mt-6 text-gray-600">
                    Nothing saved yet.{" "}
                    <Link to="/products" className="text-gold-dark hover:underline">
                        Browse products
                    </Link>
                </p>
            ) : (
                <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {products.map((product) => (
                        <div key={product.id}>
                            <ProductCard product={product} />
                            <div className="mt-2 flex gap-2">
                                <button
                                    onClick={() => handleAdd(product.id)}
                                    disabled={product.stock === 0}
                                    className="flex-1 rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-gold disabled:opacity-50"
                                >
                                    Add to cart
                                </button>
                                <button
                                    onClick={() => handleRemove(product.id)}
                                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}