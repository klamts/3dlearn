import { ChevronLeft, ChevronRight, Library, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ScenarioDefinition } from '../types/scenario';

interface TopBarProps {
  totalScenarios: number;
  activeScenario: ScenarioDefinition;
  xp: number;
  discoveredCount: number;
  totalVocabCount: number;
  muted: boolean;
  onOpenLibrary: () => void;
  onPrevScenario: () => void;
  onNextScenario: () => void;
  onToggleMute: () => void;
  onResetCamera: () => void;
}

export function TopBar({
  totalScenarios,
  activeScenario,
  xp,
  discoveredCount,
  totalVocabCount,
  muted,
  onOpenLibrary,
  onPrevScenario,
  onNextScenario,
  onToggleMute,
  onResetCamera,
}: TopBarProps) {
  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 px-5 py-3.5">
      {/* Left: Brand wordmark + scalable Library launcher & Prev/Next stepper */}
      <div className="pointer-events-auto flex items-center gap-3">
        <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap shrink-0 drop-shadow">
          SceneLingua
        </span>

        <div className="flex items-center rounded-lg border border-white/15 bg-[#0f141a]/88">
          <button
            type="button"
            onClick={onPrevScenario}
            title="Tình huống trước ([)"
            aria-label="Tình huống trước"
            className="flex h-8 w-7 items-center justify-center rounded-l-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenLibrary}
            className="flex items-center gap-2 border-x border-white/12 px-3 py-1.5 text-sm font-medium text-[#f5f7fa] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Library className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span className="font-mono-num text-xs text-amber-400">{activeScenario.orderLabel}</span>
            <span>{activeScenario.titleVi}</span>
            <span className="hidden md:inline font-mono-num text-xs text-slate-400">
              /{String(totalScenarios).padStart(2, '0')}
            </span>
          </button>

          <button
            type="button"
            onClick={onNextScenario}
            title="Tình huống tiếp (])"
            aria-label="Tình huống tiếp"
            className="flex h-8 w-7 items-center justify-center rounded-r-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Quiet unboxed metadata + functional icon buttons */}
      <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-white/12 bg-[#0f141a]/82 px-3 py-1.5">
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 font-mono-num whitespace-nowrap shrink-0">
          <span className="text-amber-400 font-semibold">{xp} XP</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span>
            Từ {discoveredCount}/{totalVocabCount}
          </span>
        </div>

        <div className="hidden sm:block h-3.5 w-px bg-white/15" />

        <button
          type="button"
          onClick={onResetCamera}
          title="Đặt lại góc nhìn (R)"
          aria-label="Đặt lại góc nhìn"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </header>
  );
}
