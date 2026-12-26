import { notFound } from "next/navigation";
import { CategoryGameSetup } from "@/components/category-game-setup";
import { categoryRegistry, getChildrenOfMainCategory, getOrderedMainCategories } from "@/lib/catalog";

export function generateStaticParams() {
  return getOrderedMainCategories().map(({ slug }) => ({ mainSlug: slug }));
}

export default async function CategoryDetailPage({ params }: { readonly params: Promise<{ mainSlug: string }> }) {
  const { mainSlug } = await params;
  const category = categoryRegistry.find((item) => item.type === "main" && item.slug === mainSlug);
  if (!category) notFound();
  const children = getChildrenOfMainCategory(category.id);
  return <CategoryGameSetup category={category} items={children} />;
}
