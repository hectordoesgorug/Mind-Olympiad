"use client";

import { useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";
import { audioSnapshot, playSound, serverAudioSnapshot, setAudio, subscribeAudio } from "@/lib/audio";

export function AudioSettings() {
  const audio = useSyncExternalStore(subscribeAudio, audioSnapshot, serverAudioSnapshot);
  return <section className="settings-panel data-panel" aria-labelledby="audio-title">
    <div className="settings-panel-heading">
      <span className="settings-icon"><Volume2 aria-hidden="true" /></span>
      <div><h2 id="audio-title">Audio</h2><p>Adjust game sounds in this browser.</p></div>
    </div>
    <label className="custom-bank-option">
      <input type="checkbox" checked={audio.enabled} onChange={(event) => setAudio({ ...audio, enabled: event.target.checked })} />
      Sound effects
    </label>
    <div className="sound-volume">
      <label htmlFor="sound-volume">Sound volume</label>
      <span>{audio.volume}%</span>
      <input id="sound-volume" type="range" min="0" max="100" value={audio.volume} aria-valuetext={audio.volume + "%"}
        onChange={(event) => setAudio({ ...audio, volume: event.target.valueAsNumber })} />
      <button type="button" className="secondary-button" disabled={!audio.enabled || audio.volume === 0}
        onClick={() => void playSound("correct")}>Test Sound</button>
    </div>
    <p className="settings-footnote">Backups leave your sound settings unchanged.</p>
    {audio.temporary && <p role="alert" className="form-error">Sound settings are temporary until reload. <button type="button" className="secondary-button" onClick={() => setAudio(audio)}>Retry saving audio</button></p>}
  </section>;
}
