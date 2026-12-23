"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FramesManager } from "@/components/admin/frames-manager";
import type { CategoryDTO, FrameDTO } from "@/lib/types";

export function FramesAdmin({
  frames,
  categories,
}: {
  frames: FrameDTO[];
  categories: CategoryDTO[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"options" | "categories">("options");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function updateCategory(category: CategoryDTO, enabled: boolean) {
    setSavingId(category._id);
    setError("");
    try {
      const response = await fetch(`/api/categories/${category._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: category.name,
          slug: category.slug,
          framesEnabled: enabled,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not update frame setting");
      router.refresh();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update frame setting");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex border-b border-line" role="tablist" aria-label="Frame settings">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "options"}
          onClick={() => setActiveTab("options")}
          className={`px-5 py-3 font-sans text-xs tracking-[0.16em] uppercase ${activeTab === "options" ? "border-b-2 border-burnt-orange text-ink" : "text-muted"}`}
        >
          Frame Options
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "categories"}
          onClick={() => setActiveTab("categories")}
          className={`px-5 py-3 font-sans text-xs tracking-[0.16em] uppercase ${activeTab === "categories" ? "border-b-2 border-burnt-orange text-ink" : "text-muted"}`}
        >
          Categories
        </button>
      </div>

      {error ? <p role="alert" className="mb-4 border border-red-700/20 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}

      {activeTab === "options" ? (
        <>
          <p className="mb-6 max-w-2xl font-sans text-sm leading-7 text-muted">
            Add frame sizes, colors, and prices. Frame options remain available only for categories enabled under Categories.
          </p>
          <FramesManager frames={frames} />
        </>
      ) : (
        <section>
          <div className="mb-5">
            <h2 className="font-serif text-2xl">Category frame access</h2>
            <p className="mt-2 max-w-2xl font-sans text-sm leading-7 text-muted">
              Turn frame selection on only for categories whose products support framed versions.
            </p>
          </div>
          <div className="overflow-x-auto border border-line">
            <table className="w-full min-w-[560px] text-left">
              <thead className="bg-cream/70 text-[0.65rem] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-sans font-normal tracking-[0.16em]">Category</th>
                  <th className="px-4 py-3 font-sans font-normal tracking-[0.16em]">Products</th>
                  <th className="px-4 py-3 text-right font-sans font-normal tracking-[0.16em]">Frame option</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => {
                  const enabled = category.framesEnabled === true;
                  return (
                    <tr key={category._id} className="border-t border-line">
                      <td className="px-4 py-4"><p className="font-serif text-lg">{category.name}</p><p className="mt-1 font-mono text-xs text-muted">/{category.slug}</p></td>
                      <td className="px-4 py-4 text-sm text-muted">{category.productCount ?? 0}</td>
                      <td className="px-4 py-4 text-right">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Allow frame options for ${category.name}`}
                          disabled={savingId === category._id}
                          onClick={() => updateCategory(category, !enabled)}
                          className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors disabled:opacity-60 ${enabled ? "border-ink bg-ink" : "border-line bg-ivory"}`}
                        >
                          <span className={`block h-5 w-5 rounded-full bg-ivory shadow-sm transition-transform ${enabled ? "translate-x-[22px]" : "translate-x-[3px]"}`} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
