import { notFound } from "next/navigation";
import { CategoryGameSetup } from "@/components/category-game-setup";
import { getChildrenOfMainCategory, getOrderedMainCategories } from "@/lib/catalog";

export function generateStaticParams() {
  return getOrderedMainCategories().flatMap((main) =>
    getChildrenOfMainCategory(main.id).map((child) => ({ mainSlug: main.slug, childSlug: child.slug })),
  );
}

export default async function ModePage({ params }: { readonly params: Promise<{ mainSlug: string; childSlug: string }> }) {
  const { mainSlug, childSlug } = await params;
  const category = getOrderedMainCategories().find(({ slug }) => slug === mainSlug);
  if (!category) notFound();
  const items = getChildrenOfMainCategory(category.id);
  const game = items.find(({ slug }) => slug === childSlug);
  if (!game) notFound();
  return <CategoryGameSetup category={category} items={items} game={game} />;
}
