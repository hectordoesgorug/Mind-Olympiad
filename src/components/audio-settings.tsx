"use client";

import { useSyncExternalStore } from "react";
import { Music2, Volume2 } from "lucide-react";
import { musicSnapshot, serverMusicSnapshot, setMusic, subscribeMusic } from "@/lib/music";
import { SettingsDisclosure } from "./settings-disclosure";
import { audioSnapshot, playSound, serverAudioSnapshot, setAudio, subscribeAudio } from "@/lib/audio";

export function AudioSettings() {
  const audio = useSyncExternalStore(subscribeAudio, audioSnapshot, serverAudioSnapshot);
  const music = useSyncExternalStore(subscribeMusic, musicSnapshot, serverMusicSnapshot);
  return <SettingsDisclosure id="audio-settings" titleId="audio-title" title="Audio" icon={<Volume2 aria-hidden="true" size={18} />} locked={false}
    feedback={<>
      {audio.temporary && <p role="alert" className="form-error">Sound settings are temporary until reload. <button type="button" className="secondary-button" onClick={() => setAudio(audio)}>Retry saving audio</button></p>}
      {music.temporary && <p role="alert" className="form-error">Music settings are temporary until reload. <button type="button" className="secondary-button" onClick={() => setMusic(music)}>Retry saving music</button></p>}
    </>}>
    <div className="sound-volume">
      <label htmlFor="sound-volume"><Volume2 aria-hidden="true" size={17} /> Sound Effects</label>
      <span>{audio.volume}%</span>
      <input id="sound-volume" aria-label="Sound volume" type="range" min="0" max="100" value={audio.volume} aria-valuetext={audio.volume + "%"}
        onChange={(event) => setAudio({ ...audio, volume: event.target.valueAsNumber })} />
    </div>
    <div className="sound-controls">
      <label><input type="checkbox" checked={audio.enabled} onChange={(event) => setAudio({ ...audio, enabled: event.target.checked })} /> Sound effects</label>
      <button type="button" className="secondary-button" disabled={!audio.enabled || audio.volume === 0}
        onClick={() => void playSound("correct")}>Test Sound</button>
    </div>
    <div className="sound-volume music-volume">
      <label htmlFor="music-volume"><Music2 aria-hidden="true" size={17} /> Background Music</label>
      <span>{music.volume}%</span>
      <input id="music-volume" type="range" min="0" max="100" value={music.volume} aria-valuetext={music.volume + "%"}
        onChange={(event) => setMusic({ ...music, volume: event.target.valueAsNumber })} />
    </div>
    <div className="sound-controls">
      <label><input type="checkbox" checked={music.enabled} onChange={(event) => setMusic({ ...music, enabled: event.target.checked })} /> Enable background music</label>
    </div>
  </SettingsDisclosure>;
}
