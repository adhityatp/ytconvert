import { AudioWaveform, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#07070d]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="focus-ring flex items-center gap-3 rounded-xl">
          <span className="accent-gradient flex h-9 w-9 items-center justify-center rounded-xl text-ink-950 shadow-lg shadow-violet-500/30">
            <AudioWaveform className="h-5 w-5" strokeWidth={2.4} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-bold tracking-tight text-white">
              YTConvert
            </span>
            <span className="mt-1 text-[11px] font-medium text-zinc-500">
              Audio cutter
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-200 sm:flex">
            <ShieldCheck className="h-3.5 w-3.5" />
            Untuk penggunaan pribadi
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-400">
            MP3
          </span>
        </div>
      </div>
    </header>
  );
}
