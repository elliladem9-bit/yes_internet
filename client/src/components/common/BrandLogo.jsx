export const BrandLogo = ({ dark = false }) => (
  <div className="inline-flex items-center gap-2.5 select-none">
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-cyan via-brand-sky to-brand-navy shadow-sm">
      <svg
        viewBox="0 0 32 32"
        className="h-6 w-6 text-white"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="16" cy="16" r="10" strokeOpacity="0.45" />
        <path d="M6 16h20" strokeOpacity="0.35" />
        <path d="M16 6c3.5 3.5 3.5 16.5 0 20" strokeOpacity="0.45" />
        <path d="M8 21L24 10l-4 13-3.5-5L8 21z" fill="currentColor" stroke="none" />
      </svg>
    </div>
    <div className="flex flex-col leading-tight">
      <span
        className={`font-display text-base font-extrabold tracking-tight ${
          dark ? 'text-white' : 'text-brand-navy'
        }`}
      >
        YES <span className="text-brand-sky">INTERNET</span>
      </span>
      <span
        className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${
          dark ? 'text-slate-300' : 'text-slate-500'
        }`}
      >
        Smart Travel
      </span>
    </div>
  </div>
);
