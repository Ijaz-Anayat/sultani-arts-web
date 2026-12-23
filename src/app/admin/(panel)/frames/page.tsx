import { FramesAdmin } from "@/components/admin/frames-admin";
import { getCategories, getFrames } from "@/lib/queries";

export default async function AdminFramesPage() {
  const [frames, categories] = await Promise.all([getFrames(), getCategories()]);

  return (
    <div>
      <p className="font-sans text-[0.65rem] tracking-[0.28em] text-burnt-orange uppercase">
        Catalogue
      </p>
      <h1 className="mt-2 mb-8 font-serif text-4xl">Frames</h1>
      <FramesAdmin frames={frames} categories={categories} />
    </div>
  );
}
