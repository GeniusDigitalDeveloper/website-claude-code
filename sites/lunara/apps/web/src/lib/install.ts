"use client";
/**
 * Installing LUNARA as an app on any device: the browser's own install prompt (Chrome, Edge, Huawei
 * Browser, Samsung Internet…), "Add to Home Screen" on iPhone/iPad, or the Android APK / Windows EXE.
 */
import { create } from "zustand";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export const useInstall = create<{ prompt: PromptEvent | null; installed: boolean }>(() => ({ prompt: null, installed: false }));

export const APK_URL = "https://github.com/GeniusDigitalDeveloper/website-claude-code/raw/claude/auralyqo-music-streaming-5bpqap/sites/lunara/downloads/LUNARA-MUSIC.apk";
export const EXE_URL = "https://github.com/GeniusDigitalDeveloper/website-claude-code/raw/claude/auralyqo-music-streaming-5bpqap/sites/lunara/downloads/LUNARA-MUSIC-Setup.exe";

export type Platform = "ios" | "huawei" | "android" | "windows" | "mac" | "other";

export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return "ios";
  if (/HuaweiBrowser|HUAWEI|HONOR|HarmonyOS|OpenHarmony|HMSCore/i.test(ua)) return "huawei";
  if (/Android/i.test(ua)) return "android";
  if (/Windows/i.test(ua)) return "windows";
  if (/Macintosh/i.test(ua)) return "mac";
  return "other";
}

export const isStandalone = () =>
  typeof window !== "undefined" &&
  (matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true || /LunaraApp/.test(navigator.userAgent));

/** Called once from the app shell: registers the service worker and keeps the install prompt for later. */
export function setupInstall() {
  if (typeof window === "undefined") return;
  if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    useInstall.setState({ prompt: e as PromptEvent });
  });
  window.addEventListener("appinstalled", () => useInstall.setState({ prompt: null, installed: true }));
  if (isStandalone()) useInstall.setState({ installed: true });
}

export async function promptInstall(): Promise<boolean> {
  const p = useInstall.getState().prompt;
  if (!p) return false;
  await p.prompt();
  const { outcome } = await p.userChoice;
  useInstall.setState({ prompt: null, installed: outcome === "accepted" });
  return outcome === "accepted";
}
