"use client";

import { useEffect, useRef, useState } from "react";
import { sfx } from "./sound";
import { drawDamsel, drawKnight, drawDragon } from "./sprites";
import { GoldBank, PrizeWheel, SlotMachine, DancingPrincess, TreasureClicker, TipMarquee } from "./Arcade";
import { MiniGamesGrid, DancerTroupe, EasterEggs } from "./minigames";

/* ============================================================
   BREATH OF THE VAULT — a 2D pixel dungeon platformer
   Knight runs & jumps past spikes, lava, springs, cannons,
   slimes and ghosts, then beats a dragon to save the damsel.
   ============================================================ */

const TILE = 16;
const VIEW_W = 22 * TILE; // 352
const VIEW_H = 15 * TILE; // 240
const RS = 3; // internal supersample for crisp, higher-res sprites
const GRAV = 0.5;
const JUMP = -8.4;
const MAXFALL = 11;
const SPEED = 1.9;
const PW = 10, PH = 14; // player hitbox

// tile legend:
// # solid  . empty  ^ spikes  ~ lava  S spring  C cannon(shoots left)  c cannon(shoots right)
// o coin   @ spawn  D door(goal)  m slime  g ghost  - moving platform
// X dragon  W damsel  | cage bar (solid-ish decoration)
type Level = { name: string; sub: string; rows: string[]; boss?: boolean };

const L1: Level = {
  name: "THE GATE",
  sub: "Every hero starts somewhere. Reach the door.",
  rows: [
    "......................................",
    "......................................",
    "......................................",
    "..............ooo.....................",
    ".............#####.....................",
    "......................................",
    "..........o.........o.o...............",
    ".........###.......#####..........D...",
    "...................................##.",
    "....@........m.............S......###..",
    "########....######....########..####..",
    "########....######....########..####..",
    "########~~~~######~~~~########~~~~####.",
    "########~~~~######~~~~########~~~~####.",
    "######################################",
  ],
};

const L2: Level = {
  name: "THE FURNACE",
  sub: "Mind the spikes. The cannons woke up.",
  rows: [
    "..........................................",
    "..........................................",
    ".................o.o.o....................",
    "................#######...................",
    "..........o..............................",
    ".........###.....................o.o......",
    "..............C.................#####.....",
    "..........................m...........D...",
    "....@.................##############..##..",
    "...###....S.......................######..",
    "...###...###.....^^^....g.....^^^.........",
    "...###..#########################........",
    "...###~~#########################~~~~.....",
    "...###~~#########################~~~~.....",
    "..########################################",
  ],
};

const L3: Level = {
  name: "THE HAUNT",
  sub: "Ghosts hunt what breathes. Don't stop moving.",
  rows: [
    "............................................",
    ".................o.o.o.......................",
    "................#######......................",
    "..........g.................g...............",
    "......o.o..........C.....................o..",
    ".....#####.....................S........###..",
    "...............^^^.....m............o.......",
    "....@.........#######.......#####...####.D..",
    "...###....................................#.",
    "...###....S.......--......^^^^^.........###.",
    "...###...###.....######..#######.......###..",
    "...###..#####################........#####..",
    "...###~~#####################~~~~~~~~#####..",
    "...###~~#####################~~~~~~~~#####..",
    "..##########################################",
  ],
};

const BOSS: Level = {
  name: "THE DRAGON'S KEEP",
  sub: "Stomp the beast three times. Then set her free.",
  boss: true,
  rows: [
    "..............................",
    "..............................",
    "..........................W...",
    ".........................|.|..",
    "..............X..........|.|..",
    "..............................",
    "..............................",
    ".......S................S.....",
    "......###..............###....",
    "..............................",
    "....@.........................",
    "..............................",
    "..############################",
    "..############################",
    "..############################",
  ],
};

const LEVELS = [L1, L2, L3, BOSS];

type Vec = { x: number; y: number };
type Slime = { x: number; y: number; dir: number; alive: boolean };
type Ghost = { x: number; y: number };
type Cannon = { x: number; y: number; dir: number; t: number };
type Shot = { x: number; y: number; vx: number; vy: number; kind: "ball" | "fire" };
type Mover = { x0: number; y: number; x: number; range: number; dir: number };
type Coin = { x: number; y: number; got: boolean };

type Parsed = {
  w: number; h: number;
  solid: boolean[][];
  hazard: boolean[][];
  spring: boolean[][];
  cage: boolean[][];
  spawn: Vec; door: Vec | null;
  coins: Coin[]; slimes: Slime[]; ghosts: Ghost[];
  cannons: Cannon[]; movers: Mover[];
  dragon: Vec | null; damsel: Vec | null;
};

function parse(lv: Level): Parsed {
  const rows = lv.rows;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const solid: boolean[][] = [], hazard: boolean[][] = [], spring: boolean[][] = [], cage: boolean[][] = [];
  for (let y = 0; y < h; y++) { solid[y] = []; hazard[y] = []; spring[y] = []; cage[y] = []; }
  const p: Parsed = {
    w, h, solid, hazard, spring, cage, spawn: { x: TILE, y: TILE }, door: null,
    coins: [], slimes: [], ghosts: [], cannons: [], movers: [], dragon: null, damsel: null,
  };
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x] || ".";
      const px = x * TILE, py = y * TILE;
      switch (ch) {
        case "#": solid[y][x] = true; break;
        case "^": hazard[y][x] = true; break;
        case "~": hazard[y][x] = true; break;
        case "S": spring[y][x] = true; solid[y][x] = true; break;
        case "|": cage[y][x] = true; break;
        case "o": p.coins.push({ x: px + 8, y: py + 8, got: false }); break;
        case "@": p.spawn = { x: px, y: py }; break;
        case "D": p.door = { x: px, y: py }; break;
        case "m": p.slimes.push({ x: px, y: py, dir: 1, alive: true }); break;
        case "g": p.ghosts.push({ x: px, y: py }); break;
        case "C": p.cannons.push({ x: px, y: py, dir: -1, t: 40 }); break;
        case "c": p.cannons.push({ x: px, y: py, dir: 1, t: 40 }); break;
        case "-": p.movers.push({ x0: px, y: py, x: px, range: 3 * TILE, dir: 1 }); break;
        case "X": p.dragon = { x: px, y: py }; break;
        case "W": p.damsel = { x: px, y: py }; break;
      }
    }
  }
  return p;
}

function tileSolid(p: Parsed, tx: number, ty: number) {
  if (ty < 0 || ty >= p.h || tx < 0 || tx >= p.w) return tx < 0 || tx >= p.w; // walls left/right block, top open, bottom handled by rows
  return !!p.solid[ty][tx];
}

export default function Dungeon() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"title" | "story" | "play" | "gameover" | "win">("title");
  const [levelIdx, setLevelIdx] = useState(0);
  const [hud, setHud] = useState({ hearts: 3, coins: 0 });
  const keys = useRef({ left: false, right: false, jump: false, jumpEdge: false });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  // advance helpers exposed to loop
  const advanceRef = useRef<() => void>(() => {});
  const dieRef = useRef<() => void>(() => {});

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") { keys.current.left = true; e.preventDefault(); }
      if (k === "arrowright" || k === "d") { keys.current.right = true; e.preventDefault(); }
      if (k === "arrowup" || k === "w" || k === " " || k === "z") {
        if (!keys.current.jump) keys.current.jumpEdge = true;
        keys.current.jump = true; e.preventDefault();
      }
    };
    const ku = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") keys.current.left = false;
      if (k === "arrowright" || k === "d") keys.current.right = false;
      if (k === "arrowup" || k === "w" || k === " " || k === "z") keys.current.jump = false;
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    // debug hook for headless verification
    (window as unknown as Record<string, unknown>).__DUN = {
      press: (k: "left" | "right" | "jump", d: boolean) => {
        if (k === "jump" && d && !keys.current.jump) keys.current.jumpEdge = true;
        keys.current[k] = d;
      },
    };
    (window as unknown as Record<string, unknown>).__SPR = { drawDamsel, drawKnight, drawDragon };
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, []);

  // main game loop — restarts whenever we (re)enter play or change level
  useEffect(() => {
    if (phase !== "play") return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    c.width = VIEW_W * RS; c.height = VIEW_H * RS; ctx.imageSmoothingEnabled = false;

    const P = parse(LEVELS[levelIdx]);
    const isBoss = !!LEVELS[levelIdx].boss;

    const player = { x: P.spawn.x + 3, y: P.spawn.y, vx: 0, vy: 0, onGround: false, face: 1, coyote: 0, buffer: 0, inv: 0, airJumps: 1 };
    let hearts = 3, coins = 0;
    setHud({ hearts, coins });
    const shots: Shot[] = [];
    const slimes = P.slimes.map((s) => ({ ...s }));
    const ghosts = P.ghosts.map((g) => ({ ...g }));
    const movers = P.movers.map((m) => ({ ...m }));
    const cannons = P.cannons.map((cn) => ({ ...cn }));
    const coinsArr = P.coins.map((co) => ({ ...co }));
    const dragon = P.dragon ? { x: P.dragon.x, y: P.dragon.y, hp: 3, dirY: 1, inv: 0, t: 0, dead: false } : null;
    let damselFreed = false;
    let camX = 0, camY = 0, tick = 0, done = false;
    let raf = 0, last = performance.now(), acc = 0;

    const levelPxW = P.w * TILE, levelPxH = P.h * TILE;

    const respawn = () => {
      player.x = P.spawn.x + 3; player.y = P.spawn.y; player.vx = 0; player.vy = 0; player.inv = 60;
    };
    const die = () => {
      if (player.inv > 0) return;
      hearts--; sfx.hit(); setHud({ hearts, coins });
      if (hearts <= 0) { done = true; setPhase("gameover"); return; }
      respawn();
    };
    dieRef.current = die;
    const advance = () => {
      done = true;
      if (levelIdx + 1 < LEVELS.length) { sfx.win(); setLevelIdx((i) => i + 1); setPhase("story"); }
      else { sfx.win(); setPhase("win"); }
    };
    advanceRef.current = advance;

    // returns true if AABB overlaps any hazard tile
    const hitsHazard = (x: number, y: number) => {
      for (let ty = Math.floor(y / TILE); ty <= Math.floor((y + PH - 1) / TILE); ty++)
        for (let tx = Math.floor(x / TILE); tx <= Math.floor((x + PW - 1) / TILE); tx++)
          if (ty >= 0 && ty < P.h && tx >= 0 && tx < P.w && P.hazard[ty][tx]) return true;
      return false;
    };

    const step = () => {
      tick++;
      // ---- input ----
      const dir = (keys.current.right ? 1 : 0) - (keys.current.left ? 1 : 0);
      player.vx = dir * SPEED;
      if (dir !== 0) player.face = dir;
      if (keys.current.jumpEdge) { player.buffer = 8; keys.current.jumpEdge = false; }
      if (player.buffer > 0) player.buffer--;
      if (player.coyote > 0) player.coyote--;
      if (player.inv > 0) player.inv--;

      if (player.buffer > 0) {
        if (player.onGround || player.coyote > 0) {
          player.vy = JUMP; player.onGround = false; player.coyote = 0; player.airJumps = 1; player.buffer = 0; sfx.step();
        } else if (player.airJumps > 0) {
          player.vy = JUMP * 0.92; player.airJumps--; player.buffer = 0; sfx.good(); // double jump
        }
      }
      if (!keys.current.jump && player.vy < -3) player.vy = -3; // variable jump

      // ---- gravity ----
      player.vy = Math.min(MAXFALL, player.vy + GRAV);

      // ---- horizontal move + collide ----
      player.x += player.vx;
      {
        const y0 = Math.floor(player.y / TILE), y1 = Math.floor((player.y + PH - 1) / TILE);
        if (player.vx > 0) {
          const tx = Math.floor((player.x + PW) / TILE);
          for (let ty = y0; ty <= y1; ty++) if (tileSolid(P, tx, ty)) { player.x = tx * TILE - PW - 0.01; player.vx = 0; break; }
        } else if (player.vx < 0) {
          const tx = Math.floor(player.x / TILE);
          for (let ty = y0; ty <= y1; ty++) if (tileSolid(P, tx, ty)) { player.x = (tx + 1) * TILE + 0.01; player.vx = 0; break; }
        }
      }

      // ---- vertical move + collide ----
      player.onGround = false;
      player.y += player.vy;
      {
        const x0 = Math.floor(player.x / TILE), x1 = Math.floor((player.x + PW - 1) / TILE);
        if (player.vy > 0) {
          const ty = Math.floor((player.y + PH) / TILE);
          for (let tx = x0; tx <= x1; tx++) if (tileSolid(P, tx, ty)) {
            player.y = ty * TILE - PH - 0.01; player.onGround = true; player.coyote = 6; player.airJumps = 1;
            if (P.spring[ty] && P.spring[ty][tx]) { player.vy = -12.5; player.onGround = false; sfx.good(); }
            else player.vy = 0;
            break;
          }
        } else if (player.vy < 0) {
          const ty = Math.floor(player.y / TILE);
          for (let tx = x0; tx <= x1; tx++) if (tileSolid(P, tx, ty)) { player.y = (ty + 1) * TILE + 0.01; player.vy = 0; break; }
        }
      }

      // ---- moving platforms (ride) ----
      for (const m of movers) {
        const pm = m.x;
        m.x += m.dir * 0.7;
        if (m.x > m.x0 + m.range) { m.x = m.x0 + m.range; m.dir = -1; }
        if (m.x < m.x0) { m.x = m.x0; m.dir = 1; }
        const dx = m.x - pm;
        // stand on top?
        if (player.x + PW > m.x && player.x < m.x + TILE * 2 && Math.abs(player.y + PH - m.y) < 4 && player.vy >= 0) {
          player.y = m.y - PH - 0.01; player.onGround = true; player.vy = 0; player.coyote = 6; player.airJumps = 1; player.x += dx;
        }
      }

      // ---- fell out of world ----
      if (player.y > levelPxH + 30) die();

      // ---- hazards ----
      if (hitsHazard(player.x, player.y)) die();

      // ---- coins ----
      for (const co of coinsArr) if (!co.got && Math.abs(co.x - (player.x + PW / 2)) < 12 && Math.abs(co.y - (player.y + PH / 2)) < 12) {
        co.got = true; coins++; sfx.coin(); setHud({ hearts, coins });
      }

      // ---- slimes ----
      for (const s of slimes) {
        if (!s.alive) continue;
        s.x += s.dir * 0.6;
        // turn at wall or ledge
        const footTy = Math.floor((s.y + TILE) / TILE);
        const aheadTx = Math.floor((s.x + (s.dir > 0 ? TILE + 1 : -1)) / TILE);
        if (tileSolid(P, aheadTx, Math.floor((s.y + TILE / 2) / TILE)) || !tileSolid(P, aheadTx, footTy)) s.dir *= -1;
        // gravity for slime
        const belowTy = Math.floor((s.y + TILE) / TILE), stx = Math.floor((s.x + TILE / 2) / TILE);
        if (!tileSolid(P, stx, belowTy)) s.y += 1.5; else s.y = belowTy * TILE - TILE;
        // collision with player
        if (player.x + PW > s.x + 2 && player.x < s.x + TILE - 2 && player.y + PH > s.y + 2 && player.y < s.y + TILE) {
          if (player.vy > 1 && player.y + PH < s.y + TILE / 2 + 4) { s.alive = false; player.vy = JUMP * 0.7; sfx.coin(); }
          else die();
        }
      }

      // ---- ghosts (chase, fly through walls) ----
      for (const g of ghosts) {
        const dxg = player.x - g.x, dyg = player.y - g.y;
        const d = Math.hypot(dxg, dyg) || 1;
        g.x += (dxg / d) * 0.85; g.y += (dyg / d) * 0.85;
        if (Math.abs(dxg) < TILE - 3 && Math.abs(dyg) < TILE - 3) die();
      }

      // ---- cannons ----
      for (const cn of cannons) {
        cn.t--;
        if (cn.t <= 0) { cn.t = 110; shots.push({ x: cn.x + 8, y: cn.y + 8, vx: cn.dir * 2.4, vy: 0, kind: "ball" }); }
      }

      // ---- dragon boss ----
      if (dragon && !dragon.dead) {
        dragon.t++;
        dragon.y += dragon.dirY * 0.5;
        if (dragon.y > P.spawn.y - TILE) dragon.dirY = -1;
        if (dragon.y < 3 * TILE) dragon.dirY = 1;
        if (dragon.inv > 0) dragon.inv--;
        if (dragon.t % 90 === 0) {
          const dxg = (player.x - dragon.x), dyg = (player.y - dragon.y), d = Math.hypot(dxg, dyg) || 1;
          shots.push({ x: dragon.x, y: dragon.y + 8, vx: (dxg / d) * 2.2, vy: (dyg / d) * 2.2, kind: "fire" });
        }
        // stomp
        const dw = 28, dh = 22;
        if (player.x + PW > dragon.x && player.x < dragon.x + dw && player.y + PH > dragon.y && player.y < dragon.y + dh) {
          if (player.vy > 1 && player.y + PH < dragon.y + 14 && dragon.inv <= 0) {
            dragon.hp--; dragon.inv = 50; player.vy = JUMP; sfx.good();
            if (dragon.hp <= 0) { dragon.dead = true; sfx.win(); }
          } else if (dragon.inv <= 0) die();
        }
      }

      // ---- damsel rescue ----
      if (P.damsel && (!dragon || dragon.dead)) {
        if (!damselFreed && Math.abs(player.x - P.damsel.x) < TILE && Math.abs(player.y - P.damsel.y) < TILE * 1.5) {
          damselFreed = true; done = true; setPhase("win");
        }
      }

      // ---- shots update ----
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.x += s.vx; s.y += s.vy;
        const stx = Math.floor(s.x / TILE), sty = Math.floor(s.y / TILE);
        if (s.x < camX - 40 || s.x > camX + VIEW_W + 40 || tileSolid(P, stx, sty)) { shots.splice(i, 1); continue; }
        if (player.x + PW > s.x - 4 && player.x < s.x + 4 && player.y + PH > s.y - 4 && player.y < s.y + 4) { shots.splice(i, 1); die(); }
      }

      // ---- goal door ----
      if (P.door && Math.abs(player.x - P.door.x) < TILE && Math.abs(player.y - P.door.y) < TILE) advance();

      // ---- camera ----
      camX = Math.max(0, Math.min(levelPxW - VIEW_W, player.x + PW / 2 - VIEW_W / 2));
      camY = Math.max(0, Math.min(Math.max(0, levelPxH - VIEW_H), player.y + PH / 2 - VIEW_H / 2));
    };

    // ---------------- RENDER ----------------
    const draw = () => {
      ctx.setTransform(RS, 0, 0, RS, 0, 0); // supersample: draw in view units, render crisp
      // bg gradient
      const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      if (isBoss) { g.addColorStop(0, "#2a0f14"); g.addColorStop(1, "#12060a"); }
      else { g.addColorStop(0, "#12102a"); g.addColorStop(1, "#080612"); }
      ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // parallax bricks
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      for (let y = 0; y < VIEW_H; y += 16) for (let x = (-(camX * 0.4) % 32); x < VIEW_W; x += 32) ctx.fillRect(x + ((y / 16) % 2) * 16, y, 14, 14);

      const ox = Math.round(camX), oy = Math.round(camY);
      const tx0 = Math.floor(camX / TILE), tx1 = Math.ceil((camX + VIEW_W) / TILE);
      const ty0 = Math.floor(camY / TILE), ty1 = Math.ceil((camY + VIEW_H) / TILE);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (ty < 0 || ty >= P.h || tx < 0 || tx >= P.w) continue;
        const sx = tx * TILE - ox, sy = ty * TILE - oy;
        if (P.solid[ty] && P.solid[ty][tx]) {
          if (P.spring[ty][tx]) {
            ctx.fillStyle = "#6b7280"; ctx.fillRect(sx + 2, sy + 8, 12, 8);
            ctx.fillStyle = "#facc15"; ctx.fillRect(sx + 2, sy + 4, 12, 4);
          } else {
            ctx.fillStyle = isBoss ? "#4a2530" : "#3b3564"; ctx.fillRect(sx, sy, TILE, TILE);
            ctx.fillStyle = isBoss ? "#5e2f3c" : "#4b447a"; ctx.fillRect(sx + 1, sy + 1, TILE - 2, 4);
            ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(sx, sy + TILE - 3, TILE, 3);
          }
        }
        if (P.hazard[ty] && P.hazard[ty][tx]) {
          const isLavaTile = (LEVELS[levelIdx].rows[ty] || "")[tx] === "~";
          if (isLavaTile) {
            ctx.fillStyle = "#e0451f"; ctx.fillRect(sx, sy + 4, TILE, TILE - 4);
            ctx.fillStyle = "#ffae3a"; ctx.fillRect(sx, sy + 4 + ((tick / 6 + tx) % 2), TILE, 2);
          } else {
            ctx.fillStyle = "#c9d1e0";
            for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(sx + i * 4, sy + TILE); ctx.lineTo(sx + i * 4 + 2, sy + 4); ctx.lineTo(sx + i * 4 + 4, sy + TILE); ctx.fill(); }
          }
        }
        if (P.cage[ty] && P.cage[ty][tx]) { ctx.fillStyle = "#8a8fa8"; ctx.fillRect(sx + 6, sy, 4, TILE); }
      }

      // coins
      for (const co of coinsArr) if (!co.got) {
        const sx = co.x - ox, sy = co.y - oy;
        const wob = Math.abs(Math.sin(tick / 12));
        ctx.fillStyle = "#facc15"; ctx.fillRect(sx - 4 * wob - 1, sy - 5, Math.max(2, 8 * wob), 10);
        ctx.fillStyle = "#fff3b0"; ctx.fillRect(sx - 1, sy - 3, 2, 6);
      }

      // door
      if (P.door) {
        const sx = P.door.x - ox, sy = P.door.y - oy;
        ctx.fillStyle = "#2b1d10"; ctx.fillRect(sx, sy - TILE, TILE, TILE * 2);
        ctx.fillStyle = "#e6b422"; ctx.fillRect(sx + 2, sy - TILE + 2, TILE - 4, TILE * 2 - 4);
        ctx.fillStyle = "#2b1d10"; ctx.fillRect(sx + TILE / 2 - 1, sy - TILE + 4, 2, TILE * 2 - 8);
        ctx.fillStyle = "#fff3b0"; ctx.fillRect(sx + TILE - 6, sy, 2, 2);
      }

      // movers
      for (const m of movers) { const sx = m.x - ox, sy = m.y - oy; ctx.fillStyle = "#7c6bd6"; ctx.fillRect(sx, sy, TILE * 2, 8); ctx.fillStyle = "#a99bef"; ctx.fillRect(sx, sy, TILE * 2, 3); }

      // slimes
      for (const s of slimes) if (s.alive) {
        const sx = s.x - ox, sy = s.y - oy, sq = Math.sin(tick / 8) * 2;
        ctx.fillStyle = "#4ade80"; ctx.fillRect(sx + 1, sy + 6 - sq, 14, 10 + sq);
        ctx.fillStyle = "#166534"; ctx.fillRect(sx + 4, sy + 9, 2, 2); ctx.fillRect(sx + 10, sy + 9, 2, 2);
      }

      // ghosts
      for (const gh of ghosts) {
        const sx = gh.x - ox, sy = gh.y - oy + Math.sin(tick / 10) * 2;
        ctx.fillStyle = "rgba(226,232,240,0.85)"; ctx.fillRect(sx + 1, sy + 1, 14, 12);
        ctx.fillRect(sx + 1, sy + 12, 3, 3); ctx.fillRect(sx + 7, sy + 12, 3, 3); ctx.fillRect(sx + 12, sy + 12, 3, 3);
        ctx.fillStyle = "#1e293b"; ctx.fillRect(sx + 4, sy + 5, 2, 3); ctx.fillRect(sx + 10, sy + 5, 2, 3);
      }

      // cannons
      for (const cn of cannons) { const sx = cn.x - ox, sy = cn.y - oy; ctx.fillStyle = "#334155"; ctx.fillRect(sx, sy + 4, TILE, 10); ctx.fillStyle = "#0f172a"; ctx.fillRect(cn.dir > 0 ? sx + TILE - 4 : sx, sy + 6, 4, 6); }

      // shots
      for (const s of shots) {
        const sx = s.x - ox, sy = s.y - oy;
        ctx.fillStyle = s.kind === "fire" ? "#fb923c" : "#94a3b8"; ctx.fillRect(sx - 3, sy - 3, 6, 6);
        ctx.fillStyle = s.kind === "fire" ? "#fde047" : "#e2e8f0"; ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }

      // dragon
      if (dragon && !dragon.dead) {
        drawDragon(ctx, dragon.x - ox, dragon.y - oy, dragon.hp, !!(dragon.inv > 0 && Math.floor(tick / 4) % 2), tick);
      }

      // damsel
      if (P.damsel) {
        drawDamsel(ctx, P.damsel.x - ox + 8, P.damsel.y - oy + 24, tick, !dragon || dragon.dead);
      }

      // player knight
      if (!(player.inv > 0 && Math.floor(tick / 4) % 2)) {
        drawKnight(ctx, Math.round(player.x - ox), Math.round(player.y - oy), player.face, tick, !player.onGround, Math.abs(player.vx) > 0.1);
      }

      // vignette
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(0, 0, VIEW_W, 6); ctx.fillRect(0, VIEW_H - 6, VIEW_W, 6);
    };

    const loop = (t: number) => {
      if (done) return;
      const dt = t - last; last = t; acc += dt;
      let steps = 0;
      while (acc >= 16.667 && steps < 4) { step(); acc -= 16.667; steps++; if (done) break; }
      draw();
      // expose state for headless tests
      (window as unknown as Record<string, unknown>).__DUNSTATE = { x: player.x, y: player.y, onGround: player.onGround, hearts, coins, level: levelIdx, dragonHp: dragon?.hp ?? null, tick, right: keys.current.right, vx: player.vx, vy: player.vy };
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { done = true; cancelAnimationFrame(raf); };
  }, [phase, levelIdx]);

  const lv = LEVELS[levelIdx];

  return (
    <main className="scanlines pixelated relative min-h-[100svh] w-full overflow-hidden pix select-none flex flex-col items-center justify-center" style={{ color: "#f4f0ff", background: "#06040d" }}>
      {/* always-on easter eggs (konami, secret words, coin rain, disco) */}
      <EasterEggs />
      {/* a shout-out link to a friend's games — not embedded, just a link */}
      <a href="https://neil.fun" target="_blank" rel="noopener noreferrer" className="fixed bottom-1 right-2 z-40 pix text-[7px] hover-line" style={{ color: "#6b57b0" }}>games we ♥: neil.fun ↗</a>

      {phase === "title" && (
        <div className="text-center px-5 effect-fade-in flex flex-col items-center">
          <div className="fixed top-3 right-3 z-40"><GoldBank /></div>
          <div className="pix text-[9px] text-[#facc15] pix-shadow mb-3">OXYGEN.STUDIO PRESENTS</div>
          <h1 className="pix text-2xl sm:text-5xl pix-shadow leading-tight" style={{ color: "#fff" }}>KNIGHT OF<br />THE VAULT</h1>
          <p className="pix text-[8px] sm:text-[10px] text-[#c9bfff] max-w-md mt-4 leading-relaxed">
            A dragon stole the fair maiden. She waits in the keep — go save her, brave knight.
          </p>
          <div className="mt-5"><DamselStage /></div>
          <button onClick={() => { sfx.coin(); setLevelIdx(0); setPhase("story"); }} className="pix-btn pix text-[11px] px-8 py-4 mt-6 pix-blink" style={{ background: "#4ade80", color: "#04140a" }}>▶ BEGIN QUEST</button>
          <p className="pix text-[7px] text-[#6b57b0] mt-8 leading-relaxed">← → or A/D to move · SPACE / ↑ / W to jump<br />stomp slimes &amp; the dragon · avoid ghosts</p>

          {/* THE PLAYGROUND — endless things to do while you're here */}
          <div className="mt-12 w-full flex flex-col items-center gap-4">
            <div className="pix text-[10px] pix-shadow" style={{ color: "#facc15" }}>◈ THE PLAYGROUND ◈</div>
            <div className="pix text-[7px]" style={{ color: "#6b57b0" }}>try the konami code · type &quot;gold&quot;, &quot;party&quot; or &quot;dragon&quot; · win coins forever</div>
            <DancerTroupe n={12} size={46} />
            <div className="flex flex-wrap justify-center gap-3"><PrizeWheel /><SlotMachine /><TreasureClicker /></div>
            <MiniGamesGrid />
            <DancerTroupe n={8} size={42} />
          </div>
        </div>
      )}

      {phase === "story" && (
        <div className="text-center px-6 effect-fade-in flex flex-col items-center">
          <div className="pix text-[9px] text-[#facc15]">STAGE {levelIdx + 1} / {LEVELS.length}</div>
          <h2 className="pix text-base sm:text-2xl mt-4 pix-shadow" style={{ color: "#fff" }}>{lv.name}</h2>
          <p className="pix text-[8px] sm:text-[10px] text-[#e9e3ff] max-w-md mt-6 leading-loose">{lv.sub}</p>
          <button onClick={() => { sfx.coin(); setPhase("play"); }} className="pix-btn pix text-[10px] px-7 py-4 mt-10" style={{ background: lv.boss ? "#ef4444" : "#38bdf8", color: "#04121f" }}>{lv.boss ? "FACE THE DRAGON ▸" : "ENTER ▸"}</button>
        </div>
      )}

      {phase === "play" && (
        <div className="flex flex-col items-center gap-3 w-full px-2 py-4">
          {/* persistent gold bank — top-right corner */}
          <div className="fixed top-3 right-3 z-40"><GoldBank /></div>
          {/* dancing princess — always cheering from the corner */}
          <div className="fixed bottom-2 left-2 z-40 hidden sm:block"><DancingPrincess /></div>

          <TipMarquee />

          {/* main row: side arcade | game | side arcade */}
          <div className="flex items-start justify-center gap-4 w-full">
            <div className="hidden lg:flex flex-col gap-4 pt-6"><PrizeWheel /><TreasureClicker /></div>

            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center justify-between w-full" style={{ maxWidth: VIEW_W }}>
                <div className="pix text-[12px]">{"♥".repeat(hud.hearts)}<span className="text-[#3a1520]">{"♥".repeat(Math.max(0, 3 - hud.hearts))}</span></div>
                <div className="pix text-[8px] text-[#c9bfff]">{lv.name}</div>
                <div className="pix text-[10px] text-[#facc15]">◉ {hud.coins}</div>
              </div>
              <canvas ref={canvasRef} className="pixelated border-4 border-[#0a0713]" style={{ width: VIEW_W * 2, height: VIEW_H * 2, maxWidth: "96vw", imageRendering: "pixelated", touchAction: "none" }} />
              {/* mobile controls */}
              <div className="flex justify-between w-full sm:hidden" style={{ maxWidth: VIEW_W * 2 }}>
                <div className="flex gap-2">
                  <TouchBtn label="◀" on={(d) => (keys.current.left = d)} />
                  <TouchBtn label="▶" on={(d) => (keys.current.right = d)} />
                </div>
                <TouchBtn label="⤴ JUMP" on={(d) => { if (d && !keys.current.jump) keys.current.jumpEdge = true; keys.current.jump = d; }} />
              </div>
            </div>

            <div className="hidden lg:flex flex-col gap-4 pt-6"><SlotMachine /></div>
          </div>

          {/* below-game arcade strip — always visible on smaller screens */}
          <div className="flex flex-wrap items-start justify-center gap-4 mt-2 lg:hidden">
            <PrizeWheel /><SlotMachine /><TreasureClicker /><DancingPrincess />
          </div>

          {/* dancing troupe across the bottom */}
          <DancerTroupe n={10} size={44} />

          {/* full playground of mini-games under the level */}
          <div className="pix text-[9px] pix-shadow mt-4" style={{ color: "#facc15" }}>◈ TAKE A BREAK · MINI-GAMES ◈</div>
          <MiniGamesGrid />
        </div>
      )}

      {phase === "gameover" && (
        <div className="text-center px-5 effect-fade-in flex flex-col items-center">
          <div className="pix text-3xl sm:text-5xl pix-shadow" style={{ color: "#ef4444" }}>YOU DIED</div>
          <p className="pix text-[9px] text-[#c9bfff] mt-6">The dungeon claims another. But a true knight rises again.</p>
          <button onClick={() => { sfx.coin(); setPhase("story"); }} className="pix-btn pix text-[10px] px-7 py-4 mt-8" style={{ background: "#facc15", color: "#2a1c0e" }}>↻ RETRY STAGE</button>
          <button onClick={() => { setLevelIdx(0); setPhase("title"); }} className="pix text-[7px] text-[#6b57b0] mt-6 underline">abandon quest</button>
        </div>
      )}

      {phase === "win" && <WinScreen />}
    </main>
  );
}

function TouchBtn({ label, on }: { label: string; on: (down: boolean) => void }) {
  return (
    <button
      className="pix-btn pix text-[11px] px-4 py-4 select-none"
      style={{ background: "#241d3d", color: "#fff", touchAction: "none" }}
      onPointerDown={(e) => { e.preventDefault(); on(true); }}
      onPointerUp={(e) => { e.preventDefault(); on(false); }}
      onPointerLeave={() => on(false)}
      onContextMenu={(e) => e.preventDefault()}
    >{label}</button>
  );
}

function WinScreen() {
  const colors = ["#facc15", "#4ade80", "#38bdf8", "#f43f5e", "#c084fc", "#fff"];
  return (
    <div className="relative z-20 min-h-[100svh] w-full flex flex-col items-center justify-center px-5 text-center effect-fade-in">
      {Array.from({ length: 80 }).map((_, i) => (
        <div key={i} aria-hidden className="fixed" style={{ top: 0, left: `${(i * 131) % 100}%`, width: 10, height: 10, background: colors[i % colors.length], border: "2px solid rgba(0,0,0,0.4)", animation: `pixFall ${2 + (i % 5) * 0.6}s linear ${(i % 10) * 0.15}s infinite`, zIndex: 25 }} />
      ))}
      <DamselStage />
      <h1 className="pix text-lg sm:text-3xl mt-10 pix-shadow" style={{ color: "#facc15" }}>SHE IS SAVED!</h1>
      <p className="pix text-[8px] sm:text-[10px] text-[#e9e3ff] max-w-md mt-8 leading-loose">
        The dragon falls. The keep goes quiet. The knight lifts the maiden into the light and — reader, she was <span style={{ color: "#f9a8d4" }}>extremely</span> cute.<br /><br />This whole little world was hand-built to prove one thing: imagine what we could build for you.
      </p>
      <div className="flex flex-wrap gap-3 justify-center mt-10">
        <a href="https://instagram.com/mind.cleanser" target="_blank" rel="noopener noreferrer" className="pix-btn pix text-[9px] px-5 py-4" style={{ background: "#facc15", color: "#2a1c0e" }}>@MIND.CLEANSER ↗</a>
        <a href="/" className="pix-btn pix text-[9px] px-5 py-4" style={{ background: "#38bdf8", color: "#04121f" }}>THE MUSEUM →</a>
      </div>
    </div>
  );
}

// synthetic damsel voice — browser SpeechSynthesis (no external audio file)
let __lastCry = 0;
function cryForHelp() {
  try {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const now = performance.now();
    if (now - __lastCry < 1400) return; // don't overlap
    __lastCry = now;
    const lines = ["Help! Please, save me!", "Brave knight, I'm in here!", "Please hurry — save me!", "My hero, help me!", "Someone, please help!"];
    const u = new SpeechSynthesisUtterance(lines[Math.floor(now / 900) % lines.length]);
    u.pitch = 1.7; u.rate = 1.02; u.volume = 1;
    const vs = window.speechSynthesis.getVoices();
    const f = vs.find((v) => /female|woman|girl|zira|samantha|victoria|karen|tessa|fiona|moira/i.test(v.name));
    if (f) u.voice = f;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch { /* ignore */ }
}

// Big, interactive damsel — tap/hold to gush water (real bounce physics), wobble her, and hear her cry out.
function DamselStage({ hint = true }: { hint?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    const CW = 320, CH = 380, K = 9;       // K px per world-unit — she fills the stage, huge
    c.width = CW; c.height = CH; ctx.imageSmoothingEnabled = false;
    const UW = CW / K, UH = CH / K;
    const cx = UW / 2, feetY = UH - 1;
    const bust = { p: 0, v: 0, k: 0.20, d: 0.13 };
    const hips = { p: 0, v: 0, k: 0.17, d: 0.15 };
    const hair = { p: 0, v: 0, k: 0.12, d: 0.10 };
    type Drop = { x: number; y: number; vx: number; vy: number; life: number };
    let water: Drop[] = [];
    let t = 0, raf = 0, down = false, dx = cx, dy = UH / 2, cryT = 0, interacted = false;

    const gush = (ux: number, uy: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 4.6;
        water.push({ x: ux, y: uy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.6, life: 80 + Math.random() * 70 });
      }
      if (water.length > 900) water = water.slice(-900);
    };
    const excite = () => { bust.v += 2.8 + Math.random() * 1.6; hips.v += 2.2 + Math.random() * 1.2; hair.v += (Math.random() * 2 - 1) * 2.6; };
    const toUnit = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * UW, ((e.clientY - r.top) / r.height) * UH]; };
    const onDown = (e: PointerEvent) => { down = true; interacted = true; const [ux, uy] = toUnit(e); dx = ux; dy = uy; excite(); gush(ux, uy, 64); cryForHelp(); sfx.good(); e.preventDefault(); };
    const onMove = (e: PointerEvent) => { if (!down) return; const [ux, uy] = toUnit(e); dx = ux; dy = uy; };
    const onUp = () => { down = false; };
    c.addEventListener("pointerdown", onDown); c.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const loop = () => {
      ctx.setTransform(K, 0, 0, K, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, UH);
      g.addColorStop(0, "#2a1440"); g.addColorStop(1, "#120a22"); ctx.fillStyle = g; ctx.fillRect(0, 0, UW, UH);
      for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 3 ? "rgba(255,255,255,0.4)" : "rgba(255,210,90,0.5)"; ctx.fillRect((i * 11) % UW, (i * 7 + Math.floor(t / 22)) % (UH - 4), 0.5, 0.5); }
      for (const s of [bust, hips, hair]) { s.v += -s.k * s.p - s.d * s.v; s.p += s.v; }
      if (down) gush(dx, dy, 5); // continuous gush while held
      cryT++; if (interacted && cryT > 420) { cryT = 0; cryForHelp(); }
      drawDamsel(ctx, cx, feetY, t, true, { bust: bust.p, hips: hips.p, hair: hair.p });
      for (let i = water.length - 1; i >= 0; i--) {
        const w = water[i];
        w.vy += 0.35; w.x += w.vx; w.y += w.vy;
        if (w.y > UH - 0.4) { w.y = UH - 0.4; w.vy *= -0.55; w.vx *= 0.82; }
        if (w.x < 0) { w.x = 0; w.vx *= -0.6; } else if (w.x > UW) { w.x = UW; w.vx *= -0.6; }
        if (--w.life <= 0) { water.splice(i, 1); continue; }
        ctx.fillStyle = "#6fd3ff"; ctx.fillRect(Math.round(w.x) - 0.5, Math.round(w.y) - 0.5, 1.3, 1.3);
        ctx.fillStyle = "#dff5ff"; ctx.fillRect(Math.round(w.x) - 0.3, Math.round(w.y) - 0.3, 0.6, 0.6);
      }
      t++; raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); c.removeEventListener("pointerdown", onDown); c.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
  }, []);
  return (
    <div className="flex flex-col items-center gap-2">
      <canvas ref={ref} className="pixelated" style={{ width: "min(320px, 82vw)", aspectRatio: "320 / 380", imageRendering: "pixelated", touchAction: "none", cursor: "pointer" }} />
      {hint && <div className="pix text-[7px] text-[#c9bfff]">tap &amp; hold her — she gushes water 💦 &amp; cries for help</div>}
    </div>
  );
}
