import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ImageOff, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../../api/client";
import Button from "../../components/Button";
import type { Product, ProductList } from "../../types";
import { formatPrice } from "../../utils/format";

const PAGE_SIZE = 10;

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong";

export default function AdminProductsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductList | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadProducts = useCallback(
    () =>
      api<ProductList>(`/products?page=${page}&limit=${PAGE_SIZE}`)
        .then((result) => {
          setData(result);
          setError("");
        })
        .catch((err) => setError(errorMessage(err))),
    [page]
  );

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;

    setBusy(true);
    setError("");
    try {
      await api(`/products/${product.id}`, { method: "DELETE" });
      // If we just deleted the last product on this page, go back one page
      if (data && data.products.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadProducts();
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Products</h2>
        <Button icon={<Plus size={18} />} onClick={() => navigate("/admin/products/new")}>
          Add product
        </Button>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {!data ? (
        !error && <p className="mt-6 text-gray-500">Loading products...</p>
      ) : data.products.length === 0 ? (
        <p className="mt-6 text-gray-500">No products yet. Add your first one.</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-gold/40">
            <table className="w-full text-left text-sm">
              <thead className="bg-amber-50 text-xs uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.products.map((product) => (
                  <tr key={product.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageOff size={20} className="text-gray-300" />
                          )}
                        </div>
                        <span className="font-medium">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {product.category?.name ?? "None"}
                    </td>
                    <td className="px-4 py-3">{formatPrice(product.price)}</td>
                    <td className="px-4 py-3">
                      {product.stock === 0 ? (
                        <span className="font-medium text-red-600">Out of stock</span>
                      ) : (
                        product.stock
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="rounded-md p-2 text-gray-600 hover:bg-amber-50"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil size={18} />
                        </Link>
                        <button
                          onClick={() => handleDelete(product)}
                          disabled={busy}
                          className="rounded-md p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}