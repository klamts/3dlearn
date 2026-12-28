import { Bookmark, Check, Search, Volume2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_LABELS, getSharedFocusWords } from '../data/scenarios';
import { CefrLevel, ProgressState, ScenarioCategory, ScenarioDefinition, ScenarioId } from '../types/scenario';
import { speakEnglish } from '../utils/audio';

interface ScenarioLibraryModalProps {
  open: boolean;
  scenarios: ScenarioDefinition[];
  activeScenarioId: ScenarioId;
  progress: ProgressState;
  onClose: () => void;
  onSelectScenario: (id: ScenarioId) => void;
  onToggleBookmark: (id: ScenarioId) => void;
}

type CategoryFilter = 'all' | ScenarioCategory | 'saved';

export function ScenarioLibraryModal({
  open,
  scenarios,
  activeScenarioId,
  progress,
  onClose,
  onSelectScenario,
  onToggleBookmark,
}: ScenarioLibraryModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [level, setLevel] = useState<'all' | CefrLevel>('all');
  const [focusWordFilter, setFocusWordFilter] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sharedWords = useMemo(() => getSharedFocusWords(), []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((sc) => {
      if (category === 'saved' && !progress.bookmarkedIds.includes(sc.id)) return false;
      if (category !== 'all' && category !== 'saved' && sc.category !== category) return false;
      if (level !== 'all' && sc.level !== level) return false;
      if (focusWordFilter && sc.focusWord !== focusWordFilter) return false;
      if (!q) return true;
      return (
        sc.titleVi.toLowerCase().includes(q) ||
        sc.sentenceEn.toLowerCase().includes(q) ||
        sc.sentenceVi.toLowerCase().includes(q) ||
        sc.focusWord.toLowerCase().includes(q) ||
        sc.vocab.some((v) => v.word.toLowerCase().includes(q) || v.meaningVi.toLowerCase().includes(q))
      );
    });
  }, [scenarios, category, level, focusWordFilter, query, progress.bookmarkedIds]);

  const completedTotal = useMemo(
    () => scenarios.filter((s) => progress.quizCompleted[s.id]).length,
    [scenarios, progress.quizCompleted]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-[#080c11]/78 p-4 pt-16 sm:p-6 sm:pt-20"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#10161e] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Thư viện tình huống 3D</h2>
            <p className="mt-0.5 text-xs text-slate-400 font-mono-num">
              {scenarios.length} tình huống · Đã hoàn thành {completedTotal}/{scenarios.length} ·{' '}
              {progress.bookmarkedIds.length} đã lưu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thư viện"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="space-y-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo từ khóa (vd: recede, mud, boat, cầu...)"
                className="w-full rounded-lg border border-white/12 bg-black/30 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/70 focus:outline-none"
              />
            </div>

            {/* Level selector */}
            <div className="flex items-center gap-1 rounded-lg bg-white/6 p-0.5 shrink-0">
              {(['all', 'A2', 'B1', 'B2'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    level === lvl
                      ? 'bg-white/16 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lvl === 'all' ? 'Mọi cấp' : lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Topic filter tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/6 p-0.5">
              {(['all', 'nature', 'journey', 'incident', 'saved'] as CategoryFilter[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    category === cat
                      ? 'bg-amber-500 text-[#0f141a] font-semibold'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            {/* Focus Word Grouping (e.g. "recede" links 2 scenarios!) */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Học theo từ khóa:</span>
              {sharedWords.map((fw) => {
                const active = focusWordFilter === fw.word;
                return (
                  <button
                    key={fw.word}
                    type="button"
                    onClick={() => setFocusWordFilter(active ? null : fw.word)}
                    title={fw.meaningVi}
                    className={`border-b transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-amber-400 font-semibold text-amber-300'
                        : 'border-transparent text-slate-300 hover:text-white'
                    }`}
                  >
                    {fw.word} ({fw.count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scenario List */}
        <div className="dock-scroll flex-1 overflow-y-auto px-5 py-3">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-slate-300">Không tìm thấy tình huống phù hợp.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setLevel('all');
                  setFocusWordFilter(null);
                }}
                className="mt-3 rounded-lg border border-white/14 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/8">
              {filtered.map((sc) => {
                const isActive = sc.id === activeScenarioId;
                const isBookmarked = progress.bookmarkedIds.includes(sc.id);
                const discCount = (progress.discoveredVocab[sc.id] ?? []).length;
                const isDone = Boolean(progress.quizCompleted[sc.id]);

                return (
                  <div
                    key={sc.id}
                    className={`flex items-start justify-between gap-4 py-3.5 transition-colors ${
                      isActive ? 'bg-amber-500/8 -mx-3 px-3 rounded-xl' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectScenario(sc.id);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono-num font-semibold text-amber-400">{sc.orderLabel}</span>
                        <span className="font-semibold text-sm text-white group-hover:text-amber-200 transition-colors">
                          {sc.titleVi}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[sc.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{sc.level}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-300">Từ trọng tâm: {sc.focusWord}</span>
                      </div>

                      <p className="mt-1.5 text-sm text-slate-100 leading-snug">{sc.sentenceEn}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{sc.sentenceVi}</p>

                      <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 font-mono-num">
                        <span>
                          Từ vựng {discCount}/{sc.vocab.length}
                        </span>
                        {isDone && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-sans font-medium">
                              <Check className="h-3 w-3" />
                              Đã hoàn thành thử thách
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => speakEnglish(sc.sentenceEn, 0.92)}
                        title="Nghe câu tiếng Anh"
                        aria-label="Nghe câu tiếng Anh"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(sc.id)}
                        title={isBookmarked ? 'Bỏ lưu' : 'Lưu tình huống'}
                        aria-label={isBookmarked ? 'Bỏ lưu' : 'Lưu tình huống'}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          isBookmarked
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
