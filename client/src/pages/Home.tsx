import { useNavigate } from "react-router-dom";
import { AudioLines, CheckCircle2, Scissors, Sparkles } from "lucide-react";
import { useState } from "react";
import type { Job } from "../../../shared/types";
import { HealthNotice } from "../components/HealthNotice";
import { JobProgress } from "../components/JobProgress";
import { PlayerBar } from "../components/PlayerBar";
import { SiteHeader } from "../components/SiteHeader";
import { SourceForm } from "../components/SourceForm";
import { TrackList } from "../components/TrackList";
import { useJob } from "../hooks/useJob";
import { useTracks } from "../hooks/useTracks";
import { toast } from "../store/toast";

function IngestJobRow({
  jobId,
  onReady,
  onDismiss,
}: {
  jobId: string;
  onReady: (job: Job) => void;
  onDismiss: () => void;
}) {
  const { job, error } = useJob(jobId, (settled) => {
    if (settled.status === "ready") onReady(settled);
  });

  return (
    <JobProgress
      job={job}
      error={error}
      onDismiss={() => onDismiss()}
    />
  );
}

export function Home() {
  const navigate = useNavigate();
  const { tracks, loading, error, refresh } = useTracks();
  const [jobs, setJobs] = useState<Array<{ id: string; createdAt: number }>>([]);

  const handleJobCreated = (job: Job) => {
    setJobs((previous) => [{ id: job.id, createdAt: Date.now() }, ...previous]);
  };

  const handleJobReady = (job: Job) => {
    setJobs((previous) => previous.filter((item) => item.id !== job.id));
    toast.success("Audio siap dipotong dan diunduh.");
    void refresh();
    if (job.trackId) {
      navigate(`/track/${job.trackId}`);
    }
  };

  return (
    <div className="min-h-screen pb-28">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        <section className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-[11px] font-medium text-violet-200">
            <Sparkles className="h-3 w-3" />
            Waveform trimmer · MP3
          </div>

          <h1 className="mt-4 max-w-3xl text-3xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl">
            Potong audio <span className="accent-text">YouTube</span>
            <br className="hidden sm:block" /> presisi sampai detik.
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
            Tempel URL YouTube atau upload file audio. Pilih bagian dengan
            waveform interaktif, lalu unduh potongan MP3 tanpa perlu aplikasi
            tambahan.
          </p>

          <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400/80" />
              Drag marker start/end
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400/80" />
              Preview sebelum unduh
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400/80" />
              File sementara & otomatis dibersihkan
            </span>
          </div>
        </section>

        <div className="mt-7">
          <HealthNotice />
          <SourceForm onJobCreated={handleJobCreated} />

          {jobs.length > 0 && (
            <div className="mt-3 space-y-2">
              {jobs.map((job) => (
                <IngestJobRow
                  key={job.id}
                  jobId={job.id}
                  onReady={handleJobReady}
                  onDismiss={() =>
                    setJobs((previous) =>
                      previous.filter((item) => item.id !== job.id),
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>

        <TrackList
          tracks={tracks}
          loading={loading}
          error={error}
          onRefresh={() => void refresh()}
        />

        <footer className="mt-12 border-t border-white/[0.06] pt-5 text-[11px] leading-relaxed text-zinc-600">
          <p className="flex items-center gap-1.5">
            <AudioLines className="h-3.5 w-3.5" />
            YTConvert untuk penggunaan pribadi. Gunakan hanya pada konten yang
            Anda miliki haknya.
          </p>
          <p className="mt-1">
            Audio dan potongan MP3 disimpan sementara di server lalu dihapus
            otomatis. {new Date().getFullYear()}.
          </p>
        </footer>
      </main>

      <PlayerBar />
    </div>
  );
}
