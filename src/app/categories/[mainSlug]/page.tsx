import Link from "next/link";
import { ArrowRight, BookOpen, Crown, Landmark } from "lucide-react";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { categoryRegistry, getChildrenOfMainCategory, getOrderedMainCategories } from "@/lib/catalog";

export function generateStaticParams() {
  return getOrderedMainCategories().map(({ slug }) => ({ mainSlug: slug }));
}

const typeLabels = { "ordinary-bank": "Question bank", "subject-tournament": "Subject tournament", "grand-variant": "Grand tournament format" } as const;

export default async function CategoryDetailPage({ params }: { readonly params: Promise<{ mainSlug: string }> }) {
  const { mainSlug } = await params;
  const category = categoryRegistry.find((item) => item.type === "main" && item.slug === mainSlug);
  if (!category) notFound();
  const children = getChildrenOfMainCategory(category.id);
  return (
    <AppShell title={category.name} backHref="/categories" backLabel="All categories">
      <section className="page-intro category-detail-intro" aria-labelledby="category-title">
        <p className="eyebrow">Explore the collection</p>
        <h1 id="category-title">{category.name}</h1>
        <p>Browse these five collections. Game setup and play will be added in a later milestone.</p>
      </section>
      <section className="subcategory-list" aria-label={`${category.name} collections`}>
        {children.map((child, index) => {
          const Icon = child.type === "ordinary-bank" ? BookOpen : child.type === "subject-tournament" ? Landmark : Crown;
          const typeLabel = child.type === "ordinary-bank" ? typeLabels["ordinary-bank"] : child.type === "subject-tournament" ? typeLabels["subject-tournament"] : typeLabels["grand-variant"];
          return (
            <article className="subcategory-card" key={child.id}>
              <span className="subcategory-icon"><Icon aria-hidden="true" size={21} strokeWidth={1.7} /></span>
              <span className="subcategory-copy"><span className="subcategory-type">{typeLabel}</span><strong>{child.name}</strong></span>
              <span className="subcategory-index">{String(index + 1).padStart(2, "0")}</span>
              <ArrowRight aria-hidden="true" className="subcategory-arrow" size={17} />
            </article>
          );
        })}
      </section>
      <p className="informational-note">These collections are for browsing. No game session is started from this page.</p>
      <Link className="text-link" href="/categories">Return to all categories <ArrowRight aria-hidden="true" size={16} /></Link>
    </AppShell>
  );
}
