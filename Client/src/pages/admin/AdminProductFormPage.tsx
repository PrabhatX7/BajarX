import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImageOff, Upload } from "lucide-react";
import { api } from "../../api/client";
import Button from "../../components/Button";
import type { Category, Product } from "../../types";

interface FormState {
    name: string;
    description: string;
    price: string;
    stock: string;
    categoryId: string;
    imageUrl: string;
}

const emptyForm: FormState = {
    name: "",
    description: "",
    price: "",
    stock: "",
    categoryId: "",
    imageUrl: "",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const errorMessage = (err: unknown) =>
    err instanceof Error ? err.message : "Something went wrong";

const labelClass = "block text-sm font-medium text-gray-700";
const inputClass =
    "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export default function AdminProductFormPage() {
    const { id } = useParams();
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    const [form, setForm] = useState<FormState>(emptyForm);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loaded, setLoaded] = useState(!isEdit);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    const update = (field: keyof FormState, value: string) =>
        setForm((prev) => ({ ...prev, [field]: value }));

    // Load the categories for the dropdown
    useEffect(() => {
        api<Category[]>("/categories")
            .then(setCategories)
            .catch(() => setCategories([]));
    }, []);

    // When editing, load the product and fill the form
    useEffect(() => {
        if (!id) return;
        let ignore = false;

        api<Product>(`/products/${id}`)
            .then((product) => {
                if (ignore) return;
                setForm({
                    name: product.name,
                    description: product.description,
                    price: String(product.price),
                    stock: String(product.stock),
                    categoryId: product.category ? String(product.category.id) : "",
                    imageUrl: product.imageUrl ?? "",
                });
                setLoaded(true);
            })
            .catch((err) => {
                if (!ignore) setError(errorMessage(err));
            });

        return () => {
            ignore = true;
        };
    }, [id]);

    const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const input = e.target;
        const file = input.files?.[0];
        if (!file) return;

        if (file.size > MAX_IMAGE_BYTES) {
            setError("Image must be 5 MB or smaller");
            input.value = "";
            return;
        }

        setError("");
        setUploading(true);
        try {
            const body = new FormData();
            body.append("image", file);
            const result = await api<{ imageUrl: string }>("/uploads/image", {
                method: "POST",
                body,
            });
            update("imageUrl", result.imageUrl);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setUploading(false);
            input.value = "";
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setSaving(true);

        const body = JSON.stringify({
            name: form.name,
            description: form.description,
            price: Number(form.price),
            stock: Number(form.stock),
            categoryId: form.categoryId === "" ? null : Number(form.categoryId),
            imageUrl: form.imageUrl || null,
        });
        
        try {
            await api(isEdit ? `/products/${id}` : "/products", {
                method: isEdit ? "PUT" : "POST",
                body,
            });
            navigate("/admin/products");
        } catch (err) {
            setError(errorMessage(err));
            setSaving(false);
        }
    };

    if (!loaded) {
        return error ? (
            <div>
                <p className="text-red-600">{error}</p>
                <Link to="/admin/products" className="mt-2 inline-block text-gold-dark hover:underline">
                    Back to products
                </Link>
            </div>
        ) : (
            <p className="text-gray-500">Loading product...</p>
        );
    }

    return (
        <div className="max-w-2xl">
            <Link
                to="/admin/products"
                className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gold-dark"
            >
                <ArrowLeft size={16} />
                Back to products
            </Link>

            <h2 className="mt-3 text-xl font-semibold">
                {isEdit ? "Edit product" : "Add product"}
            </h2>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <label className={labelClass}>
                    Name
                    <input
                        value={form.name}
                        onChange={(e) => update("name", e.target.value)}
                        className={inputClass}
                        required
                    />
                </label>

                <label className={labelClass}>
                    Description
                    <textarea
                        value={form.description}
                        onChange={(e) => update("description", e.target.value)}
                        rows={5}
                        className={inputClass}
                        required
                    />
                </label>

                <div className="grid gap-5 sm:grid-cols-2">
                    <label className={labelClass}>
                        Price (Rs.)
                        <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={form.price}
                            onChange={(e) => update("price", e.target.value)}
                            className={inputClass}
                            required
                        />
                    </label>

                    <label className={labelClass}>
                        Stock
                        <input
                            type="number"
                            min="0"
                            step="1"
                            value={form.stock}
                            onChange={(e) => update("stock", e.target.value)}
                            className={inputClass}
                            required
                        />
                    </label>
                </div>

                <label className={labelClass}>
                    Category
                    <select
                        value={form.categoryId}
                        onChange={(e) => update("categoryId", e.target.value)}
                        className={inputClass}
                    >
                        <option value="">No category</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                </label>

                <div>
                    <p className={labelClass}>Image</p>
                    <div className="mt-2 flex items-center gap-4">
                        <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gold/40 bg-gray-50">
                            {form.imageUrl ? (
                                <img src={form.imageUrl} alt="Preview" className="h-full w-full object-cover" />
                            ) : (
                                <ImageOff className="text-gray-300" size={32} />
                            )}
                        </div>

                        <div className="space-y-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-gold bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-amber-50">
                                <Upload size={18} />
                                {uploading ? "Uploading..." : form.imageUrl ? "Change image" : "Upload image"}
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleFile}
                                    disabled={uploading}
                                    className="hidden"
                                />
                            </label>
                            {form.imageUrl && (
                                <button
                                    type="button"
                                    onClick={() => update("imageUrl", "")}
                                    className="block text-sm text-red-600 hover:underline"
                                >
                                    Remove image
                                </button>
                            )}
                            <p className="text-xs text-gray-500">JPG, PNG or WEBP, up to 5 MB.</p>
                        </div>
                    </div>
                </div>

                {error && <p className="text-sm text-red-600">{error}</p>}

                <div className="flex gap-3">
                    <Button type="submit" disabled={saving || uploading}>
                        {saving ? "Saving..." : isEdit ? "Save changes" : "Create product"}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => navigate("/admin/products")}
                    >
                        Cancel
                    </Button>
                </div>
            </form>
        </div>
    );
}