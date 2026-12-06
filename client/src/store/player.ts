import { create } from "zustand";
import type { Track } from "../../../shared/types";
import { audioUrl } from "../lib/api";

let audioElement: HTMLAudioElement | null = null;
let listenersBound = false;

function initialVolume(): number {
  if (typeof window === "undefined") return 0.9;
  const stored = Number(window.localStorage.getItem("ytconvert:volume"));
  return Number.isFinite(stored) && stored >= 0 && stored <= 1 ? stored : 0.9;
}

interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playTrack: (track: Track) => Promise<void>;
  adoptTrack: (track: Track) => void;
  toggle: () => void;
  pause: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  clear: (trackId?: string) => void;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  currentTrack: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: initialVolume(),

  async playTrack(track) {
    const audio = getAudioElement();
    const state = get();

    if (state.currentTrack?.id === track.id) {
      if (audio.paused) {
        await audio.play().catch(() => set({ isPlaying: false }));
      }
      return;
    }

    audio.pause();
    audio.src = audioUrl(track.id);
    audio.currentTime = 0;
    set({
      currentTrack: track,
      currentTime: 0,
      duration: track.duration,
      isPlaying: false,
    });

    await audio.play().catch(() => set({ isPlaying: false }));
  },

  adoptTrack(track) {
    const state = get();
    if (state.currentTrack?.id === track.id) {
      set({ duration: track.duration });
      return;
    }
    set({
      currentTrack: track,
      currentTime: 0,
      duration: track.duration,
      isPlaying: false,
    });
  },

  toggle() {
    const audio = getAudioElement();
    if (!get().currentTrack) return;
    if (audio.paused) {
      void audio.play().catch(() => set({ isPlaying: false }));
    } else {
      audio.pause();
    }
  },

  pause() {
    getAudioElement().pause();
  },

  seek(time) {
    const audio = getAudioElement();
    const duration = get().duration || audio.duration || 0;
    const clamped = Math.max(0, Math.min(time, duration || 0));
    if (Number.isFinite(clamped)) {
      audio.currentTime = clamped;
      set({ currentTime: clamped });
    }
  },

  setVolume(volume) {
    const clamped = Math.max(0, Math.min(1, volume));
    const audio = getAudioElement();
    audio.volume = clamped;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("ytconvert:volume", String(clamped));
    }
    set({ volume: clamped });
  },

  clear(trackId) {
    const state = get();
    if (trackId && state.currentTrack?.id !== trackId) return;
    const audio = getAudioElement();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    set({
      currentTrack: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
    });
  },
}));

export function getAudioElement(): HTMLAudioElement {
  if (audioElement) return audioElement;

  const audio = new Audio();
  audio.preload = "metadata";
  audio.volume = usePlayer.getState().volume;
  audioElement = audio;

  if (!listenersBound) {
    listenersBound = true;

    audio.addEventListener("timeupdate", () => {
      usePlayer.setState({ currentTime: audio.currentTime || 0 });
    });
    audio.addEventListener("durationchange", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        usePlayer.setState({ duration: audio.duration });
      }
    });
    audio.addEventListener("play", () => {
      usePlayer.setState({ isPlaying: true });
    });
    audio.addEventListener("pause", () => {
      usePlayer.setState({ isPlaying: false });
    });
    audio.addEventListener("ended", () => {
      usePlayer.setState({ isPlaying: false });
    });
    audio.addEventListener("volumechange", () => {
      usePlayer.setState({ volume: audio.volume });
    });
    audio.addEventListener("error", () => {
      usePlayer.setState({ isPlaying: false });
    });
  }

  return audio;
}
