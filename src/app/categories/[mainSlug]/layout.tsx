import { SelectionFlow } from "@/components/category-game-setup";

export default function CategoryLayout({ children }: { children: React.ReactNode }) {
  return <SelectionFlow>{children}</SelectionFlow>;
}
