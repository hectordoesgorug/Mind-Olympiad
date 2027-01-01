import { AudioSettings } from "@/components/audio-settings";
import { AppShell } from "@/components/app-shell";
import { ThemeSelector } from "@/components/theme-selector";
import { ProfileSettings } from "@/components/profile-settings";
import { QuestionBankSettings } from "@/components/question-bank-settings";
import { AdvancementSettings } from "@/components/advancement-settings";
import { DataManagement } from "@/components/data-management";

export default function SettingsPage() {
  return (
    <AppShell title="Settings" backHref="/" backLabel="Main menu" width="settings">
      <h1 className="compact-settings-title">Settings</h1>
      <div className="compact-settings">
        <ProfileSettings />
        <section className="settings-panel compact-appearance" aria-labelledby="appearance-title">
          <h2 id="appearance-title">Theme</h2>
          <ThemeSelector />
        </section>
        <AdvancementSettings />
        <AudioSettings />
        <QuestionBankSettings />
        <DataManagement />
      </div>
    </AppShell>
  );
}
