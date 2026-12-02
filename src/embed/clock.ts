/**
 * First import of the embed: the clock starts at Friday 15:47 of the current week and then runs, so the demo week is
 * always full and the running timer ticks. (The app's own demo clock stays frozen for screenshots.)
 */
const Real = Date;
const today = new Real();
const start = new Real(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7) + 4, 15, 47, 0).getTime();
const t0 = Real.now();
// ?frozen: for the landing-page render (scripts/render-landing.mjs), every frame at the same 15:47:00.
const frozen = new URLSearchParams(location.search).has('frozen');
const now = () => (frozen ? start : start + (Real.now() - t0));

class EmbedDate extends Real {
  constructor(...args: unknown[]) {
    if (args.length === 0) super(now());
    else super(...(args as [number]));
  }
  static now() {
    return now();
  }
}
globalThis.Date = EmbedDate as DateConstructor;

// Settings the screens keep (calendar view, dismissed hints) live in memory, never in the visitor's storage.
const mem = new Map<string, string>();
Storage.prototype.getItem = (k: string) => mem.get(k) ?? null;
Storage.prototype.setItem = (k: string, v: string) => void mem.set(k, String(v));
Storage.prototype.removeItem = (k: string) => void mem.delete(k);
mem.set('focus.axNudgeDismissed', '1');
mem.set('focus.calendarMode', new URLSearchParams(location.search).get('mode') ?? 'mix');

export {};
