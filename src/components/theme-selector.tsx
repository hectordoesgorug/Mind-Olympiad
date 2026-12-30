"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useThemePreference, type AppearancePreference } from "./theme-provider";

const options: readonly { id: AppearancePreference; label: string; description: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", description: "Ivory and navy with muted gold accents.", icon: Sun },
  { id: "dark", label: "Dark", description: "Deep navy and slate with bright gold accents.", icon: Moon },
  { id: "system", label: "System", description: "Follow your device appearance setting.", icon: Monitor },
];

export function ThemeSelector() {
  const { preference, setPreference } = useThemePreference();
  return (
    <div className="appearance-options" aria-label="Appearance preference" role="group">
      {options.map(({ id, label, description, icon: Icon }) => (
        <button aria-pressed={preference === id} className="appearance-option" key={id} onClick={() => setPreference(id)} type="button">
          <span className="appearance-option-icon"><Icon aria-hidden="true" size={20} /></span>
          <span className="appearance-option-copy"><strong>{label}</strong><span>{description}</span></span>
          <span aria-hidden="true" className="selection-indicator" />
        </button>
      ))}
    </div>
  );
}
