import { useEffect, useRef } from "react";
import { API_URL } from "../api/client";

/** Subscribes to the server's live occupancy stream (Server-Sent Events). The browser reconnects automatically. */
export default function useLiveUpdates(onLot) {
  const cb = useRef(onLot);
  useEffect(() => { cb.current = onLot; }, [onLot]);
  useEffect(() => {
    const es = new EventSource(`${API_URL}/stream`);
    es.addEventListener("lot", (e) => {
      try { cb.current?.(JSON.parse(e.data)); } catch { /* ignore malformed event */ }
    });
    return () => es.close();
  }, []);
}

/** helper to merge a live event into a list of lots */
export const mergeLive = (lots, ev) =>
  lots.map((l) => (l._id === ev.parkingId ? { ...l, live: { ...l.live, ...ev } } : l));
