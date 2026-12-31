import { AudioSettings } from "@/components/audio-settings";
import { MonitorCog } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ThemeSelector } from "@/components/theme-selector";
import { ProfileSettings } from "@/components/profile-settings";
import { QuestionBankSettings } from "@/components/question-bank-settings";
import { AdvancementSettings } from "@/components/advancement-settings";
import { DataManagement } from "@/components/data-management";

export default function SettingsPage() {
  return (
    <AppShell title="Settings" backHref="/" backLabel="Main menu" width="settings">
      <section className="page-intro" aria-labelledby="settings-title">
        <p className="eyebrow">Make the space your own</p>
        <h1 id="settings-title">Settings</h1>
        <p>Personalize your profile and appearance on this device.</p>
      </section>
      <ProfileSettings />
      <section className="settings-panel" aria-labelledby="appearance-title">
        <div className="settings-panel-heading">
          <span className="settings-icon"><MonitorCog aria-hidden="true" size={22} /></span>
          <span><h2 id="appearance-title">Appearance</h2><p>Light, dark, or matched to your device.</p></span>
        </div>
        <ThemeSelector />
        <p className="settings-footnote">Your appearance choice is saved in this browser. It is separate from game and question data.</p>
      </section>
      <AdvancementSettings />
      <AudioSettings />
      <QuestionBankSettings />
      <DataManagement />
    </AppShell>
  );
}
