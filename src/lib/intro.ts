export const INTRO_KEY = "thumbforge-intro-seen";
export const INTRO_DONE_EVENT = "thumbforge:intro-done";
export const INTRO_REPLAY_EVENT = "thumbforge:replay-intro";

export function introWillPlay(enabled = true): boolean {
  if (typeof window === "undefined") return false;
  if (!enabled) return false;
  return true;
}

export function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    /* storage unavailable, intro simply replays next visit */
  }
}

export function announceIntroDone() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(INTRO_DONE_EVENT));
}
