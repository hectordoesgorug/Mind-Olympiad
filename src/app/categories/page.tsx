import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { getOrderedMainCategories } from "@/lib/catalog";
import { categoryStyle } from "@/lib/category-presentation";

export default function CategoriesPage() {
  return (
    <AppShell title="Choose a category" backHref="/" backLabel="Main menu">
      <h1 className="lobby-title">Choose a category</h1>
      <nav className="category-grid" aria-label="Main categories">
        {getOrderedMainCategories().map((category) => (
          <Link className={category.id === "grand-tournament" ? "category-card grand-card" : "category-card"}
            href={`/categories/${category.slug}`} key={category.id} style={categoryStyle(category.id)}>
            <span className="medallion" aria-hidden="true" />
            <strong>{category.name}</strong>
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
        ))}
      </nav>
    </AppShell>
  );
}
