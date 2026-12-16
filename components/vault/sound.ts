// Tiny WebAudio blip engine — no assets, pure game-feel juice.
let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    ctx = ctx || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    return ctx;
  } catch {
    return null;
  }
}
export function beep(freq = 440, dur = 0.08, type: OscillatorType = "square", vol = 0.06) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  g.connect(c.destination);
  const t = c.currentTime;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t);
  o.stop(t + dur);
}
export const sfx = {
  click: () => beep(620, 0.05, "square", 0.05),
  step: () => beep(300, 0.04, "square", 0.035),
  good: () => { beep(660, 0.07); setTimeout(() => beep(990, 0.1), 70); },
  bad: () => beep(130, 0.2, "sawtooth", 0.07),
  hit: () => beep(180, 0.12, "sawtooth", 0.07),
  coin: () => { beep(880, 0.05, "square", 0.05); setTimeout(() => beep(1320, 0.07, "square", 0.05), 55); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.13, "square", 0.07), i * 110)),
  rune: (n: number) => beep([392, 494, 587, 698][n % 4], 0.16, "triangle", 0.07),
};
