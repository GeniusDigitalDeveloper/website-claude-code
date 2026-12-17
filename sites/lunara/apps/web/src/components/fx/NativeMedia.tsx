"use client";
import { useEffect } from "react";
import { usePlayer } from "@/store/player";

/**
 * In the Android / Huawei app: tells the system media controls (Control Center, notification, lock screen)
 * what is playing, and lets those controls drive the player. Does nothing in a normal browser.
 */
type Native = { update: (json: string) => void; clear: () => void };

export function NativeMedia() {
  useEffect(() => {
    const native = (window as unknown as { LunaraNative?: Native }).LunaraNative;
    if (!native) return;
    const send = () => {
      const s = usePlayer.getState();
      const t = s.queue[s.index];
      if (!t) return void native.clear();
      native.update(
        JSON.stringify({
          title: t.title,
          artist: t.artist,
          artwork: t.artwork ?? "",
          playing: s.playing,
          position: Math.max(0, s.position || 0),
          duration: Math.max(0, s.duration || t.duration || 0),
          hasNext: s.index < s.queue.length - 1 || s.repeat !== "off",
          hasPrev: true,
        }),
      );
    };
    // commands from the system controls
    (window as unknown as { __lunaraMedia?: (a: string, v?: number) => void }).__lunaraMedia = (action, value) => {
      const p = usePlayer.getState();
      if (action === "play") p.play();
      else if (action === "pause") p.pause();
      else if (action === "toggle") p.toggle();
      else if (action === "next") void p.next();
      else if (action === "prev") void p.prev();
      else if (action === "seek" && typeof value === "number") p.seek(value);
    };
    send();
    const unsub = usePlayer.subscribe((s, p) => {
      if (s.queue[s.index]?.id !== p.queue[p.index]?.id || s.playing !== p.playing || Math.abs(s.duration - p.duration) > 1) send();
    });
    // keep the position bar in step while playing
    const id = setInterval(() => usePlayer.getState().playing && send(), 5000);
    return () => {
      unsub();
      clearInterval(id);
    };
  }, []);
  return null;
}
