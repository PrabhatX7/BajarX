import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ImageOff, Minus, Plus, Trash2 } from "lucide-react";
import Button from "../components/Button";
import { useShop } from "../context/ShopContext";
import { formatPrice } from "../utils/format";

export default function CartPage() {
    const { ready, cart, updateQuantity, removeFromCart } = useShop();
    const navigate = useNavigate();
    const [error, setError] = useState("");

    const run = async (action: () => Promise<void>) => {
        setError("");
        try {
            await action();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        }
    };

    if (!ready) return <p className="text-gray-500">Loading cart...</p>;

    if (cart.items.length === 0) {
        return (
            <div className="py-10 text-center">
                <h1 className="text-2xl font-bold">Your cart is empty</h1>
                <p className="mt-2 text-gray-600">Find something you like and add it here.</p>
                <Button className="mt-6" onClick={() => navigate("/products")}>
                    Browse products
                </Button>
            </div>
        );
    }

    return (
        <div>
            <h1 className="text-2xl font-bold">Your cart</h1>

            <div className="mt-6 grid gap-8 lg:grid-cols-3">
                <ul className="divide-y divide-gray-200 rounded-2xl border border-gold/40 lg:col-span-2">
                    {cart.items.map((item) => {
                        const { product } = item;
                        return (
                            <li key={item.id} className="flex gap-4 p-4">
                                <Link
                                    to={`/products/${product.id}`}
                                    className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100"
                                >
                                    {product.imageUrl ? (
                                        <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                                    ) : (
                                        <ImageOff size={28} className="text-gray-300" />
                                    )}
                                </Link>

                                <div className="flex flex-1 flex-col justify-between">
                                    <div>
                                        <Link to={`/products/${product.id}`} className="font-semibold hover:text-gold-dark">
                                            {product.name}
                                        </Link>
                                        <p className="text-sm text-gray-500">{formatPrice(product.price)} each</p>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <button
                                                aria-label="Decrease quantity"
                                                disabled={item.quantity <= 1}
                                                onClick={() => run(() => updateQuantity(product.id, item.quantity - 1))}
                                                className="rounded-md border border-gray-300 p-1.5 disabled:opacity-40"
                                            >
                                                <Minus size={16} />
                                            </button>
                                            <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                                            <button
                                                aria-label="Increase quantity"
                                                disabled={item.quantity >= product.stock}
                                                onClick={() => run(() => updateQuantity(product.id, item.quantity + 1))}
                                                className="rounded-md border border-gray-300 p-1.5 disabled:opacity-40"
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>
                                        <p className="font-semibold">{formatPrice(product.price * item.quantity)}</p>
                                    </div>
                                </div>

                                <button
                                    aria-label={`Remove ${product.name}`}
                                    onClick={() => run(() => removeFromCart(product.id))}
                                    className="self-start rounded-md p-2 text-red-600 hover:bg-red-50"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </li>
                        );
                    })}
                </ul>

                <aside className="h-fit rounded-2xl border border-gold/40 p-5">
                    <h2 className="text-lg font-semibold">Order summary</h2>
                    <div className="mt-4 flex justify-between border-t pt-4 font-bold">
                        <span>Subtotal ({cart.itemCount} items)</span>
                        <span>{formatPrice(cart.subtotal)}</span>
                    </div>
                    {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
                    <Button className="mt-5 w-full" onClick={() => navigate("/checkout")}>
                        Proceed to checkout
                    </Button>
                </aside>
            </div>
        </div>
    );
}