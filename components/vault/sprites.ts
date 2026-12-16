// Shared pixel-sprite drawing — used by the game, the DamselStage, and the arcade widgets.
const PW = 10, PH = 14; // knight hitbox

export function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}

export type Jiggle = { bust?: number; hips?: number; hair?: number; squash?: number };
// A cute hourglass chibi damsel — cx = center x, feetY = baseline of her feet.
// jig carries live jiggle-physics offsets (bust/hips/hair wobble, body squash).
export function drawDamsel(ctx: CanvasRenderingContext2D, cx: number, feetY: number, t: number, freed: boolean, jig?: Jiggle) {
  cx = Math.round(cx);
  const jb = jig?.bust || 0, jh = jig?.hips || 0, jhair = jig?.hair || 0, sq = jig?.squash || 0;
  const bob = Math.sin(t / 24) * 0.5;
  const H = 40;
  const top = Math.round(feetY - H + bob - sq);
  const HAIR = "#6a3d17", HAIRL = "#8c5424", SKIN = "#ffe0bd", SKS = "#f0c29a",
    EYE = "#ffffff", PUP = "#5b3fa0", LASH = "#3a2540", BLUSH = "#ff9db0", MOUTH = "#d64b6b",
    DRESS = "#ff5ea8", DRESSD = "#e23f8c", TRIM = "#fff3fa", GOLD = "#ffd23f", SHOE = "#7a3fb0";
  const bar = (row: number, half: number, c: string, xoff = 0) => px(ctx, cx - half + xoff, top + row, half * 2, 1, c);
  const breathe = Math.sin(t / 18) * 0.3;

  // ---- long wavy hair (back), sways with jiggle ----
  for (let i = 0; i < 26; i++) {
    let half: number;
    if (i < 5) half = [2.5, 4.5, 6, 7, 7.5][i];
    else if (i < 16) half = 7.5;
    else half = Math.max(1.5, 7.5 - (i - 15) * 0.5);
    const sway = Math.sin((i + t / 9) / 2.5) * 0.8 + (i > 6 ? (jhair * (i - 6)) / 16 : 0);
    bar(i, half, i % 6 === 2 ? HAIRL : HAIR, sway);
  }
  // ---- face ----
  const faceRows: [number, number][] = [[4, 4.5], [5, 5.3], [6, 5.6], [7, 5.6], [8, 5.6], [9, 5.4], [10, 5], [11, 4.4], [12, 3.8], [13, 3], [14, 2.2]];
  for (const [r, h] of faceRows) bar(r, h, SKIN);
  px(ctx, cx + 2, top + 7, 2.5, 4, SKS);
  // ---- bangs + side strands ----
  for (let i = 3; i < 6; i++) bar(i, [5, 5.6, 5.6][i - 3], i % 2 ? HAIRL : HAIR);
  px(ctx, cx - 6, top + 5, 2, 2, HAIR); px(ctx, cx + 4, top + 5, 2, 2, HAIR);
  for (let i = 6; i < 19; i++) { const s = Math.sin((i + t / 9) / 2.5) * 0.8 + (jhair * (i - 6)) / 14; px(ctx, cx - 7 + s, top + i, 2, 1, i % 5 === 0 ? HAIRL : HAIR); px(ctx, cx + 5 + s, top + i, 2, 1, i % 5 === 0 ? HAIRL : HAIR); }
  // ---- big cute eyes ----
  const ey = top + 7;
  px(ctx, cx - 4.5, ey, 3, 1, LASH); px(ctx, cx - 4.5, ey + 1, 3, 4, EYE); px(ctx, cx - 3.7, ey + 2, 2, 3, PUP); px(ctx, cx - 3.7, ey + 2, 1, 1, "#fff");
  px(ctx, cx + 1.5, ey, 3, 1, LASH); px(ctx, cx + 1.5, ey + 1, 3, 4, EYE); px(ctx, cx + 2.3, ey + 2, 2, 3, PUP); px(ctx, cx + 2.3, ey + 2, 1, 1, "#fff");
  // ---- blush + smile ----
  px(ctx, cx - 6, ey + 5, 2, 2, BLUSH); px(ctx, cx + 4, ey + 5, 2, 2, BLUSH);
  px(ctx, cx - 1, ey + 6, 3, 1, MOUTH); px(ctx, cx, ey + 7, 1, 1, MOUTH);
  // ---- neck ----
  px(ctx, cx - 1.5, top + 15, 3, 2, SKS);
  // ---- bare shoulders (off-shoulder gown, a touch more skin) ----
  bar(15, 5, SKIN);
  px(ctx, cx - 5.4, top + 16, 2, 3, SKIN); px(ctx, cx + 3.4, top + 16, 2, 3, SKIN);
  // ---- HOURGLASS bodice: bust (wide) → cinched waist (narrow) ----
  const bodice: [number, number][] = [
    [16, 4.8], [17, 5.5 + jb + breathe], [18, 6.0 + jb + breathe], [19, 5.1 + jb + breathe],
    [20, 4.0], [21, 3.4], [22, 3.2], [23, 3.7],
  ];
  for (const [r, h] of bodice) bar(r, Math.max(1.4, h), r % 4 === 0 ? DRESSD : DRESS);
  // sweetheart neckline — a little skin at the centre
  px(ctx, cx - 2, top + 16, 4, 1, SKIN);
  px(ctx, cx - 2, top + 17, 1.4, 1, SKIN); px(ctx, cx + 0.6, top + 17, 1.4, 1, SKIN);
  px(ctx, cx - 0.4, top + 17, 0.8, 2, SKS);
  bar(15.5, 4.8, TRIM); // off-shoulder trim band
  bar(22, 3.2, GOLD);   // cinched waist sash
  // ---- small fitted skirt hugging the hips (short → shows legs, reads hourglass) ----
  const skirt: [number, number][] = [[24, 4.6 + jh], [25, 5.6 + jh], [26, 6.2 + jh], [27, 6.3], [28, 5.6]];
  for (const [r, h] of skirt) bar(r, h, r === 28 ? TRIM : (r % 3 === 0 ? DRESSD : DRESS));
  // ---- bare arms ----
  px(ctx, cx - 7.6, top + 18, 2, 6, SKIN); px(ctx, cx + 5.6, top + 18, 2, 6, SKIN);
  // ---- thighs → legs → shoes (curvy: fuller thigh tapering to ankle) ----
  for (let i = 29; i < 38; i++) {
    const lh = i < 31 ? 3.1 : i < 34 ? 2.6 : 2.1;
    px(ctx, cx - lh - 0.4, top + i, lh, 1, SKIN); px(ctx, cx + 0.4, top + i, lh, 1, SKIN);
  }
  px(ctx, cx - 4, top + 38, 3, 2, SHOE); px(ctx, cx + 1, top + 38, 3, 2, SHOE);
  // ---- floating heart when freed ----
  if (freed) {
    const hy = top - 4 - Math.abs(Math.sin(t / 12)) * 4;
    px(ctx, cx - 2, hy, 2, 2, "#f43f5e"); px(ctx, cx + 1, hy, 2, 2, "#f43f5e"); px(ctx, cx - 1, hy + 1, 3, 2, "#f43f5e"); px(ctx, cx, hy + 3, 1, 1, "#f43f5e");
  }
}

// The valiant knight — pxL,py = top-left of hitbox
export function drawKnight(ctx: CanvasRenderingContext2D, pxL: number, py: number, face: number, t: number, air: boolean, moving: boolean) {
  const cx = pxL + PW / 2, top = py - 4, f = face >= 0 ? 1 : -1;
  const STEEL = "#cfd8e3", STEELD = "#8b97a8", DARK = "#2b3542", PLUME = "#ef4444", GOLD = "#ffd23f", BLADE = "#eaf2ff", VISOR = "#7dd3fc";
  const stride = moving ? Math.sin(t / 4) * 2 : 0;
  px(ctx, cx - 4 + stride, py + PH - 4, 3, 4, DARK); px(ctx, cx + 1 - stride, py + PH - 4, 3, 4, DARK);
  px(ctx, cx - 5 + stride, py + PH - 1, 4, 1, "#1b2330"); px(ctx, cx + 1 - stride, py + PH - 1, 4, 1, "#1b2330");
  px(ctx, cx - 4, py + 2, 8, PH - 4, STEEL);
  px(ctx, cx - 4, py + 2, 8, 2, STEELD);
  px(ctx, cx - 1, py + 3, 2, PH - 6, STEELD);
  px(ctx, cx - 0.5, py + 4, 1, 4, GOLD); px(ctx, cx - 2, py + 5, 4, 1, GOLD);
  px(ctx, cx - 6, py + 2, 3, 3, STEELD); px(ctx, cx + 3, py + 2, 3, 3, STEELD);
  px(ctx, cx - 4, py + PH - 5, 8, 1, GOLD);
  px(ctx, cx - 4, top, 8, 7, STEEL); px(ctx, cx - 4, top, 8, 2, STEELD);
  px(ctx, cx - 3, top + 3, 6, 2, DARK);
  px(ctx, cx - 3 + (f > 0 ? 3 : 0), top + 3, 3, 2, VISOR);
  px(ctx, cx - 1, top - 3, 2, 3, PLUME); px(ctx, cx - 2 * f, top - 4, 2, 2, PLUME);
  if (f > 0) { px(ctx, cx + 5, py - 1, 2, 12, BLADE); px(ctx, cx + 4, py + 10, 4, 2, GOLD); px(ctx, cx + 5, py - 2, 2, 2, "#fff"); }
  else { px(ctx, cx - 7, py - 1, 2, 12, BLADE); px(ctx, cx - 8, py + 10, 4, 2, GOLD); px(ctx, cx - 7, py - 2, 2, 2, "#fff"); }
  if (f > 0) { px(ctx, cx - 8, py + 4, 3, 7, STEELD); px(ctx, cx - 8, py + 4, 3, 2, GOLD); }
  else { px(ctx, cx + 5, py + 4, 3, 7, STEELD); px(ctx, cx + 5, py + 4, 3, 2, GOLD); }
  if (air) { px(ctx, cx - 7, py + PH - 1, 2, 1, VISOR); px(ctx, cx + 5, py + PH - 1, 2, 1, VISOR); }
}

// The dragon boss — x,y = top-left of body
export function drawDragon(ctx: CanvasRenderingContext2D, x: number, y: number, hp: number, flash: boolean, t: number) {
  const BODY = flash ? "#ffffff" : "#b91c1c", DARK = flash ? "#ffffff" : "#7f1d1d", BELLY = "#f6c453", BELLY2 = "#e0a83a",
    WING = flash ? "#ffffff" : "#991b1b", SPIKE = "#fde047", EYE = "#fde047";
  const flap = Math.sin(t / 8) * 4;
  px(ctx, x - 12, y + 1 - flap, 14, 16 + flap, WING); px(ctx, x - 12, y + 1 - flap, 14, 2, DARK);
  for (let i = 0; i < 3; i++) px(ctx, x - 12 + i * 4, y + 3 - flap, 1, 12 + flap, DARK);
  px(ctx, x + 26, y + 11, 9, 3, BODY); px(ctx, x + 33, y + 9, 4, 6, DARK); px(ctx, x + 36, y + 8, 2, 3, SPIKE);
  px(ctx, x, y, 28, 20, BODY);
  for (let i = 0; i < 6; i++) px(ctx, x + 3 + i * 4, y + 9, 3, 9, i % 2 ? BELLY : BELLY2);
  for (let i = 0; i < 6; i++) px(ctx, x + 2 + i * 4.5, y - 3, 3, 4, SPIKE);
  px(ctx, x + 19, y - 7, 13, 13, DARK);
  px(ctx, x + 29, y - 2, 6, 5, DARK); px(ctx, x + 33, y, 2, 2, "#3a0d0d");
  px(ctx, x + 20, y - 11, 2, 4, SPIKE); px(ctx, x + 27, y - 11, 2, 4, SPIKE);
  px(ctx, x + 24, y - 3, 3, 3, EYE); px(ctx, x + 25, y - 2, 1, 1, "#3a0d0d");
  px(ctx, x + 30, y + 3, 1, 2, "#fff"); px(ctx, x + 33, y + 3, 1, 2, "#fff");
  px(ctx, x + 4, y + 18, 4, 4, DARK); px(ctx, x + 17, y + 18, 4, 4, DARK);
  px(ctx, x + 3, y + 21, 5, 1, "#3a0d0d"); px(ctx, x + 16, y + 21, 5, 1, "#3a0d0d");
  for (let i = 0; i < 3; i++) px(ctx, x + i * 8, y - 17, 6, 4, i < hp ? "#22c55e" : "#3f1214");
}
