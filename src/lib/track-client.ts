export type TrackKind = "view" | "open";

export function trackEvent(type: TrackKind, id?: string) {
  try {
    const body = JSON.stringify(id ? { type, id } : { type });
    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Counters are best-effort and never block the page.
  }
}
