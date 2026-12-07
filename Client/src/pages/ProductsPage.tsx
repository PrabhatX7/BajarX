import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { api } from "../api/client";
import Button from "../components/Button";
import ProductCard from "../components/ProductCard";
import type { Category, ProductList } from "../types";

const LIMIT = 12;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
];

const fieldClass =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

interface LoadResult {
  queryString: string;
  data: ProductList | null;
  error: string;
}

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<LoadResult | null>(null);

  // The URL is the single source of truth for the filters
  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  const sort = params.get("sort") ?? "newest";
  const page = Math.max(1, Number(params.get("page")) || 1);

  // The exact query we send to the server
  const query = new URLSearchParams({
    page: String(page),
    limit: String(LIMIT),
    sort,
  });
  if (search) query.set("search", search);
  if (category) query.set("category", category);
  const queryString = query.toString();

  // Load the categories once, for the dropdown
  useEffect(() => {
    api<Category[]>("/categories")
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  // Load the products whenever the query changes
  useEffect(() => {
    let ignore = false;

    api<ProductList>(`/products?${queryString}`)
      .then((data) => {
        if (!ignore) setResult({ queryString, data, error: "" });
      })
      .catch((err) => {
        if (!ignore) {
          setResult({
            queryString,
            data: null,
            error: err instanceof Error ? err.message : "Could not load products",
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [queryString]);

  const data = result?.data ?? null;
  const loading = result?.queryString !== queryString;
  const error = loading ? "" : (result?.error ?? "");
  const hasFilters = search !== "" || category !== "" || sort !== "newest";

  const updateParams = (changes: Record<string, string>) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      return next;
    });
  };

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("search");
    updateParams({ search: String(value ?? "").trim(), page: "" });
  };

  const goToPage = (newPage: number) => {
    updateParams({ page: newPage === 1 ? "" : String(newPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">Products</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <form key={search} onSubmit={handleSearch} className="flex min-w-[240px] flex-1 gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 text-gray-400"
              size={18}
            />
            <input
              name="search"
              type="text"
              defaultValue={search}
              placeholder="Search products..."
              className={`${fieldClass} w-full pl-10`}
            />
          </div>
          <Button type="submit">Search</Button>
        </form>

        <select
          value={category}
          onChange={(e) => updateParams({ category: e.target.value, page: "" })}
          className={fieldClass}
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => updateParams({ sort: e.target.value, page: "" })}
          className={fieldClass}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => setParams({})}
            className="text-sm text-gray-600 hover:text-gold-dark"
          >
            Clear filters
          </button>
        )}
      </div>

      {error && <p className="mt-6 text-red-600">{error}</p>}

      {!data && !error && <p className="mt-6 text-gray-500">Loading products...</p>}

      {data && (
        <>
          <p className="mt-4 text-sm text-gray-500">{data.total} products found</p>

          {data.products.length === 0 ? (
            <p className="mt-10 text-center text-gray-500">No products match your search.</p>
          ) : (
            <div
              className={`mt-4 grid grid-cols-2 gap-4 transition-opacity md:grid-cols-3 lg:grid-cols-4 ${
                loading ? "opacity-50" : ""
              }`}
            >
              {data.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <Button variant="outline" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => goToPage(page + 1)}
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