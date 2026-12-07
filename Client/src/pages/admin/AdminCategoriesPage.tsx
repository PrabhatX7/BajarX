import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { api } from "../../api/client";
import Button from "../../components/Button";
import type { Category } from "../../types";

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong";

const inputClass =
  "rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");

  const loadCategories = useCallback(
    () =>
      api<Category[]>("/categories")
        .then(setCategories)
        .catch((err) => setError(errorMessage(err))),
    []
  );

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Runs an action, then refreshes the list. Shows the server's error message if it fails.
  const runAction = async (action: () => Promise<unknown>) => {
    setError("");
    setBusy(true);
    try {
      await action();
      await loadCategories();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    await runAction(async () => {
      await api("/categories", {
        method: "POST",
        body: JSON.stringify({ name: newName }),
      });
      setNewName("");
    });
  };

  const handleRename = async (id: number) => {
    await runAction(async () => {
      await api(`/categories/${id}`, {
        method: "PUT",
        body: JSON.stringify({ name: editName }),
      });
      setEditingId(null);
    });
  };

  const handleDelete = async (category: Category) => {
    const ok = window.confirm(
      `Delete "${category.name}"? Its products will stay, but they will have no category.`
    );
    if (!ok) return;
    await runAction(() => api(`/categories/${category.id}`, { method: "DELETE" }));
  };

  return (
    <div className="max-w-2xl">
      <h2 className="text-xl font-semibold">Categories</h2>

      <form onSubmit={handleAdd} className="mt-4 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name"
          className={`${inputClass} flex-1`}
          required
        />
        <Button type="submit" disabled={busy} icon={<Plus size={18} />}>
          Add
        </Button>
      </form>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {!categories ? (
        <p className="mt-6 text-gray-500">Loading categories...</p>
      ) : categories.length === 0 ? (
        <p className="mt-6 text-gray-500">No categories yet. Add your first one above.</p>
      ) : (
        <ul className="mt-6 divide-y divide-gray-200 rounded-2xl border border-gold/40">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center gap-3 px-4 py-3">
              {editingId === category.id ? (
                <>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={`${inputClass} flex-1`}
                    autoFocus
                  />
                  <button
                    onClick={() => handleRename(category.id)}
                    disabled={busy}
                    className="rounded-md p-2 text-green-700 hover:bg-green-50"
                    aria-label="Save"
                  >
                    <Check size={18} />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="rounded-md p-2 text-gray-600 hover:bg-gray-100"
                    aria-label="Cancel"
                  >
                    <X size={18} />
                  </button>
                </>
              ) : (
                <>
                  <div className="flex-1">
                    <p className="font-medium">{category.name}</p>
                    <p className="text-xs text-gray-500">{category.slug}</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingId(category.id);
                      setEditName(category.name);
                    }}
                    className="rounded-md p-2 text-gray-600 hover:bg-amber-50"
                    aria-label="Rename"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(category)}
                    disabled={busy}
                    className="rounded-md p-2 text-red-600 hover:bg-red-50"
                    aria-label="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}