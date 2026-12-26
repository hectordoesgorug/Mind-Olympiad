import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getOrderedMainCategories } from "@/lib/catalog";
import { categoryPresentation } from "@/lib/category-presentation";

export default function CategoriesPage() {
  const categories = getOrderedMainCategories();
  return (
    <AppShell title="Choose a category" backHref="/" backLabel="Main menu">
      <section className="page-intro" aria-labelledby="categories-title">
        <p className="eyebrow">Ten paths to explore</p>
        <h1 id="categories-title">Choose a category</h1>
        <p>Browse a subject to see its question banks and tournament collections.</p>
      </section>
      <nav className="category-grid" aria-label="Main categories">
        {categories.map((category, index) => {
          const presentation = categoryPresentation[category.id];
          const Icon = presentation.icon;
          return (
            <Link className="category-card" href={`/categories/${category.slug}`} key={category.id} style={{ "--category-accent-light": presentation.lightAccent, "--category-accent-dark": presentation.darkAccent } as React.CSSProperties}>
              <span className="category-card-top"><span className="category-icon"><Icon aria-hidden="true" size={23} strokeWidth={1.7} /></span><span className="category-number">{String(index + 1).padStart(2, "0")}</span></span>
              <strong>{category.name}</strong>
              <span className="category-note">{presentation.note}</span>
              <ArrowRight aria-hidden="true" className="category-arrow" size={18} />
            </Link>
          );
        })}
      </nav>
    </AppShell>
  );
}
