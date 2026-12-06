import { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { formatTimePrecise, parseTimeInput } from "../lib/format";

interface TimeFieldProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  tone: "start" | "end";
  onCommit: (value: number) => void;
}

const toneStyles = {
  start: {
    dot: "bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.8)]",
    ring: "focus-within:border-violet-400/60 focus-within:shadow-[0_0_0_4px_rgba(139,92,246,0.1)]",
  },
  end: {
    dot: "bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]",
    ring: "focus-within:border-cyan-400/60 focus-within:shadow-[0_0_0_4px_rgba(34,211,238,0.1)]",
  },
};

export function TimeField({
  label,
  value,
  min = 0,
  max,
  tone,
  onCommit,
}: TimeFieldProps) {
  const [text, setText] = useState(() => formatTimePrecise(value));
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!focused) {
      setText(formatTimePrecise(value));
      setError(null);
    }
  }, [value, focused]);

  const commit = () => {
    const parsed = parseTimeInput(text);
    if (parsed === null) {
      setError("Gunakan format mm:ss.mmm");
      return;
    }
    if (parsed < min - 0.001) {
      setError(`Minimal ${formatTimePrecise(min)}`);
      return;
    }
    if (parsed > max + 0.05) {
      setError(`Maksimal ${formatTimePrecise(max)}`);
      return;
    }
    const clamped = Math.min(Math.max(parsed, min), max);
    setError(null);
    setText(formatTimePrecise(clamped));
    onCommit(clamped);
  };

  const styles = toneStyles[tone];

  return (
    <div className="flex-1">
      <div className="mb-1.5 flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          {label}
        </span>
      </div>
      <div
        className={`input-shell flex items-center rounded-xl border px-3 py-2.5 ${styles.ring}`}
      >
        <input
          ref={inputRef}
          value={text}
          inputMode="text"
          spellCheck={false}
          onFocus={(event) => {
            setFocused(true);
            event.target.select();
          }}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
              inputRef.current?.blur();
            }
            if (event.key === "Escape") {
              setText(formatTimePrecise(value));
              setError(null);
              inputRef.current?.blur();
            }
          }}
          className="mono w-full bg-transparent text-lg font-semibold text-white outline-none"
          aria-label={`${label} (mm:ss.mmm)`}
        />
      </div>
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-rose-300">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      ) : (
        <p className="mono mt-1.5 text-[10px] text-zinc-600">mm:ss.mmm</p>
      )}
    </div>
  );
}
