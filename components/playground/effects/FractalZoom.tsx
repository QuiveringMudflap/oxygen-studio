"use client";

// Truly-infinite Mandelbrot deep zoom.
// Engine: "Deep Mandelbrot" by munrocket — https://github.com/munrocket/deep-mandelbrot
// Licensed GPL-3.0; embedded here with attribution. (This site is GPL-3.0.)
// It uses arbitrary-precision (Jampary) + perturbation for bottomless zoom.
export default function FractalZoom() {
  return (
    <div className="absolute inset-0" style={{ background: "#000" }}>
      <iframe
        src="https://deep-mandelbrot.js.org/"
        title="Deep Mandelbrot (infinite zoom)"
        className="absolute inset-0 h-full w-full border-0"
        loading="lazy"
        // let it fully capture scroll/drag for zooming + panning
        style={{ display: "block" }}
      />
      {/* GPL attribution (required) */}
      <a
        href="https://github.com/munrocket/deep-mandelbrot"
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-3 left-3 z-10 text-[9px] uppercase tracking-[0.25em] text-white/45 hover:text-white/80 transition-colors"
      >
        engine: deep-mandelbrot · munrocket (GPL-3) ↗
      </a>
    </div>
  );
}
