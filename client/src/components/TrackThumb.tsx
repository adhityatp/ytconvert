import { useState } from "react";
import { Music2 } from "lucide-react";
import type { Track } from "../../../shared/types";
import { formatTime } from "../lib/format";

const sizes = {
  sm: "h-12 w-12 rounded-xl",
  md: "h-14 w-14 rounded-xl",
  lg: "h-16 w-16 rounded-2xl",
  xl: "h-20 w-20 rounded-2xl",
};

export function TrackThumb({
  track,
  size = "md",
  showDuration = true,
}: {
  track: Track;
  size?: keyof typeof sizes;
  showDuration?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(track.thumbnail) && !failed;

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-white/10 bg-gradient-to-br from-violet-500/25 via-indigo-500/15 to-cyan-400/20 ${sizes[size]}`}
    >
      {hasImage ? (
        <img
          src={track.thumbnail ?? ""}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Music2 className="h-5 w-5 text-violet-200/80" />
        </div>
      )}
      {showDuration && (
        <span className="mono absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 py-0.5 text-[9px] font-semibold text-white/90 backdrop-blur-sm">
          {formatTime(track.duration)}
        </span>
      )}
    </div>
  );
}
