import { Link, Route, Routes } from "react-router-dom";
import { Compass } from "lucide-react";
import { Home } from "./pages/Home";
import { TrackEditor } from "./pages/TrackEditor";
import { Toaster } from "./components/Toaster";

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-card flex max-w-md flex-col items-center rounded-3xl px-8 py-12 text-center">
        <span className="accent-gradient flex h-14 w-14 items-center justify-center rounded-2xl text-ink-950">
          <Compass className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-lg font-bold text-white">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-1.5 text-xs text-zinc-500">
          Tautan yang Anda buka tidak tersedia.
        </p>
        <Link to="/" className="btn btn-primary mt-5 !rounded-xl">
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -left-32 -top-24 h-[420px] w-[420px] rounded-full bg-violet-600/[0.13] blur-[110px]" />
        <div className="absolute -right-24 top-24 h-[360px] w-[360px] rounded-full bg-cyan-500/[0.09] blur-[110px]" />
        <div className="absolute bottom-0 left-1/3 h-[320px] w-[420px] rounded-full bg-indigo-600/[0.08] blur-[120px]" />
      </div>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/track/:id" element={<TrackEditor />} />
        <Route path="*" element={<NotFound />} />
      </Routes>

      <Toaster />
    </div>
  );
}
