import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Heart, ImageOff, ShoppingCart } from "lucide-react";
import { api, ApiError } from "../api/client";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import type { Product } from "../types";
import { formatPrice } from "../utils/format";

interface LoadResult {
    id: string;
    product: Product | null;
    error: string;
}

export default function ProductDetailPage() {
    const { id = "" } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [result, setResult] = useState<LoadResult | null>(null);
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let ignore = false;

        api<Product>(`/products/${id}`)
            .then((product) => {
                if (!ignore) setResult({ id, product, error: "" });
            })
            .catch((err) => {
                if (ignore) return;
                setResult({
                    id,
                    product: null,
                    error:
                        err instanceof ApiError && err.status === 404
                            ? "Product not found"
                            : "Could not load the product",
                });
            });

        return () => {
            ignore = true;
        };
    }, [id]);

    const loading = result?.id !== id;
    const product = loading ? null : (result?.product ?? null);
    const error = loading ? "" : (result?.error ?? "");

    // Cart and wishlist need a login. Remember this page so we can come back.
    const requireLogin = (action: string) => {
        if (!user) {
            navigate("/login", { state: { from: location.pathname } });
            return;
        }
        setNotice(`${action} will be connected on Day 3.`);
    };

    if (loading) return <p className="text-gray-500">Loading...</p>;

    if (error || !product) {
        return (
            <div>
                <p className="text-red-600">{error || "Product not found"}</p>
                <Link
                    to="/products"
                    className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gold-dark"
                >
                    Back to products
                </Link>
            </div>
        );
    }

    const inStock = product.stock > 0;

    return (
        <div>
            <Link
                to="/"
                className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gold-dark"
            >
                <ArrowLeft size={16} />
                Back to products
            </Link>

            <div className="mt-4 grid gap-8 md:grid-cols-2">
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-gold/40 bg-gray-50">
                    {product.imageUrl ? (
                        <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <ImageOff className="text-gray-300" size={64} />
                    )}
                </div>

                <div>
                    {product.category && (
                        <p className="text-sm text-gray-500">{product.category.name}</p>
                    )}
                    <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
                    <p className="mt-3 text-2xl font-bold text-gold-dark">
                        {formatPrice(product.price)}
                    </p>
                    <p className={`mt-2 text-sm ${inStock ? "text-green-700" : "text-red-600"}`}>
                        {inStock ? `${product.stock} in stock` : "Out of stock"}
                    </p>
                    <p className="mt-6 whitespace-pre-line text-gray-700">{product.description}</p>

                    <div className="mt-8 flex flex-wrap gap-3">
                        <Button
                            icon={<ShoppingCart size={18} />}
                            disabled={!inStock}
                            onClick={() => requireLogin("Add to cart")}
                        >
                            Add to cart
                        </Button>
                        <Button
                            variant="outline"
                            icon={<Heart size={18} />}
                            onClick={() => requireLogin("Wishlist")}
                        >
                            Wishlist
                        </Button>
                    </div>

                    {notice && <p className="mt-3 text-sm text-gray-600">{notice}</p>}
                </div>
            </div>
        </div>
    );
}