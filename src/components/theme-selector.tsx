"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useThemePreference, type AppearancePreference } from "./theme-provider";

const options: readonly { id: AppearancePreference; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export function ThemeSelector() {
  const { preference, setPreference } = useThemePreference();
  return (
    <div className="settings-segments" aria-label="Appearance preference" role="group">
      {options.map(({ id, label, icon: Icon }) => (
        <button aria-pressed={preference === id} className="appearance-option" key={id} onClick={() => setPreference(id)} type="button">
          <Icon size={17} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}
