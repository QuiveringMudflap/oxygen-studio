"use client";

export default function VersionNav({ title }: { title?: string }) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-5 sm:px-8 py-5 mix-blend-difference text-white pointer-events-none">
      <span className="pointer-events-auto font-display text-sm tracking-[0.2em]">
        OXYGEN<span className="opacity-60">.STUDIO</span>
      </span>
      {title && (
        <span className="hidden sm:block text-[11px] uppercase tracking-[0.35em] opacity-70">
          {title}
        </span>
      )}
      <a
        href="https://instagram.com/mind.cleanser"
        target="_blank"
        rel="noopener noreferrer"
        className="pointer-events-auto text-[11px] uppercase tracking-[0.25em]"
      >
        @mind.cleanser
      </a>
    </header>
  );
}
