import {
  Check,
  ChevronDown,
  ChevronUp,
  GripHorizontal,
  HelpCircle,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LearningMode, ScenarioDefinition, VocabItem } from '../types/scenario';
import { playClickSound, playCorrectSound, playWrongSound, speakEnglish } from '../utils/audio';

const DOCK_POS_KEY = 'scenelingua_dock_pos_v1';
const DOCK_SIZE_KEY = 'scenelingua_dock_size_v1';
const DEFAULT_MAX_WIDTH = 920;
const MIN_DOCK_WIDTH = 360;
const MIN_BODY_HEIGHT = 110;

interface BottomDockProps {
  scenario: ScenarioDefinition;
  mode: LearningMode;
  progress: number;
  isPlaying: boolean;
  collapsed: boolean;
  selectedVocab: VocabItem | null;
  discoveredIds: string[];
  huntTargetId: string | null;
  huntCompletedIds: string[];
  huntFeedback: { kind: 'correct' | 'wrong'; text: string } | null;
  quizCompleted: boolean;
  onModeChange: (mode: LearningMode) => void;
  onProgressChange: (next: number) => void;
  onTogglePlay: () => void;
  onToggleCollapse: () => void;
  onSelectVocab: (item: VocabItem | null, focusCamera?: boolean) => void;
  onNextHuntTarget: () => void;
  onQuizSuccess: () => void;
}

const MODE_TABS: { id: LearningMode; label: string }[] = [
  { id: 'explore', label: 'Khám phá' },
  { id: 'vocab', label: 'Từ vựng' },
  { id: 'hunt', label: 'Tìm đồ 3D' },
  { id: 'quiz', label: 'Thử thách' },
];

function deterministicShuffle(words: string[], seedText: string): { id: number; text: string }[] {
  let seed = 0;
  for (let i = 0; i < seedText.length; i++) {
    seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const arr = words.map((text, id) => ({ id, text }));
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function BottomDock({
  scenario,
  mode,
  progress,
  isPlaying,
  collapsed,
  selectedVocab,
  discoveredIds,
  huntTargetId,
  huntCompletedIds,
  huntFeedback,
  quizCompleted,
  onModeChange,
  onProgressChange,
  onTogglePlay,
  onToggleCollapse,
  onSelectVocab,
  onNextHuntTarget,
  onQuizSuccess,
}: BottomDockProps) {
  const [showHint, setShowHint] = useState(false);
  const [quizTab, setQuizTab] = useState<'fill' | 'builder'>('fill');

  // Draggable dock offset (persisted in localStorage, clamped to viewport)
  const dockRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 0, y: 0 };
    try {
      const saved = window.localStorage.getItem(DOCK_POS_KEY);
      if (!saved) return { x: 0, y: 0 };
      const parsed = JSON.parse(saved) as { x?: number; y?: number };
      return {
        x: typeof parsed.x === 'number' ? parsed.x : 0,
        y: typeof parsed.y === 'number' ? parsed.y : 0,
      };
    } catch {
      return { x: 0, y: 0 };
    }
  });
  // Resizable dock dimensions (persisted in localStorage, clamped to viewport)
  const [dockSize, setDockSize] = useState<{ width: number | null; bodyHeight: number | null }>(() => {
    if (typeof window === 'undefined') return { width: null, bodyHeight: null };
    try {
      const saved = window.localStorage.getItem(DOCK_SIZE_KEY);
      if (!saved) return { width: null, bodyHeight: null };
      const parsed = JSON.parse(saved) as { width?: number | null; bodyHeight?: number | null };
      return {
        width: typeof parsed.width === 'number' ? parsed.width : null,
        bodyHeight: typeof parsed.bodyHeight === 'number' ? parsed.bodyHeight : null,
      };
    } catch {
      return { width: null, bodyHeight: null };
    }
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; origX: number; origY: number } | null>(null);
  const resizeStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    origWidth: number;
    origBodyHeight: number;
    mode: 'left' | 'right' | 'bottom-right' | 'top';
  } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const clampSize = useCallback((width: number | null, bodyHeight: number | null) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const minW = Math.min(MIN_DOCK_WIDTH, vw - 24);
    const maxW = Math.max(minW, vw - 24);
    const maxH = Math.max(MIN_BODY_HEIGHT, vh - 160);
    return {
      width: width === null ? null : Math.round(Math.max(minW, Math.min(maxW, width))),
      bodyHeight: bodyHeight === null ? null : Math.round(Math.max(MIN_BODY_HEIGHT, Math.min(maxH, bodyHeight))),
    };
  }, []);

  const clampOffset = useCallback((x: number, y: number) => {
    const el = dockRef.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = el ? el.offsetWidth : Math.min(DEFAULT_MAX_WIDTH, vw * 0.95);
    const h = el ? el.offsetHeight : 220;
    const margin = 12;
    const maxOffsetX = Math.max(0, (vw - w) / 2 - margin);
    const minOffsetY = -Math.max(0, vh - h - 72); // keep below top bar
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, x)),
      y: Math.max(minOffsetY, Math.min(margin, y)),
    };
  }, []);

  useEffect(() => {
    const onResize = () => {
      setDockSize((prev) => clampSize(prev.width, prev.bodyHeight));
      setOffset((prev) => clampOffset(prev.x, prev.y));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampOffset, clampSize]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DOCK_POS_KEY, JSON.stringify(offset));
    } catch {
      // ignore storage failure
    }
  }, [offset]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DOCK_SIZE_KEY, JSON.stringify(dockSize));
    } catch {
      // ignore storage failure
    }
  }, [dockSize]);

  const handleDragStart = (e: React.PointerEvent<HTMLElement>) => {
    // Do not hijack clicks on interactive buttons inside the tab bar
    if ((e.target as HTMLElement).closest('button')) return;
    if (collapsed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handleGripPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (collapsed) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handleDragMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy));
  };

  const handleDragEnd = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleResizeStart = (
    e: React.PointerEvent<HTMLElement>,
    mode: 'left' | 'right' | 'bottom-right' | 'top'
  ) => {
    if (collapsed) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = dockRef.current;
    const bodyEl = bodyRef.current;
    setIsResizing(true);
    resizeStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      origWidth: el ? el.offsetWidth : Math.min(DEFAULT_MAX_WIDTH, window.innerWidth * 0.95),
      origBodyHeight: bodyEl ? bodyEl.offsetHeight : 180,
      mode,
    };
  };

  const handleResizeMove = (e: React.PointerEvent<HTMLElement>) => {
    const start = resizeStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.pointerX;
    const dy = e.clientY - start.pointerY;

    let nextWidth: number | null = dockSize.width;
    let nextBodyHeight: number | null = dockSize.bodyHeight;

    if (start.mode === 'right') {
      nextWidth = start.origWidth + dx * 2;
    } else if (start.mode === 'left') {
      nextWidth = start.origWidth - dx * 2;
    } else if (start.mode === 'top') {
      nextBodyHeight = start.origBodyHeight - dy;
    } else {
      // bottom-right corner resizes both width & height
      nextWidth = start.origWidth + dx * 2;
      nextBodyHeight = start.origBodyHeight + dy;
    }

    const clamped = clampSize(nextWidth, nextBodyHeight);
    setDockSize(clamped);
    // Re-clamp offset on next tick once new width applies
    requestAnimationFrame(() => setOffset((prev) => clampOffset(prev.x, prev.y)));
  };

  const handleResizeEnd = () => {
    resizeStartRef.current = null;
    setIsResizing(false);
  };

  const handleResetLayout = () => {
    setOffset({ x: 0, y: 0 });
    setDockSize({ width: null, bodyHeight: null });
  };

  const isMoved = Math.abs(offset.x) > 4 || Math.abs(offset.y) > 4;
  const isResized = dockSize.width !== null || dockSize.bodyHeight !== null;
  const isCustomLayout = isMoved || isResized;

  // Fill-in-the-blank state
  const [chosenOption, setChosenOption] = useState<string | null>(null);
  const [fillStatus, setFillStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Sentence builder state
  const pool = useMemo(
    () => deterministicShuffle(scenario.builderWords, scenario.id),
    [scenario.builderWords, scenario.id]
  );
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [builderStatus, setBuilderStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Reset local quiz state when scenario changes
  useEffect(() => {
    setShowHint(false);
    setChosenOption(null);
    setFillStatus('idle');
    setPickedIds([]);
    setBuilderStatus('idle');
  }, [scenario.id]);

  // Reset hunt hint when target changes
  useEffect(() => {
    setShowHint(false);
  }, [huntTargetId]);

  const activePhase = useMemo(() => {
    return (
      scenario.phases.find((p) => progress >= p.start && progress <= p.end) ??
      scenario.phases[scenario.phases.length - 1]
    );
  }, [scenario.phases, progress]);

  const huntTarget = useMemo(
    () => scenario.vocab.find((v) => v.id === huntTargetId) ?? null,
    [scenario.vocab, huntTargetId]
  );

  // Render English sentence with clickable keywords linked to 3D objects
  const renderInteractiveSentence = () => {
    let remaining = scenario.sentenceEn;
    const nodes: React.ReactNode[] = [];
    let keyIdx = 0;

    for (const kw of scenario.keyWords) {
      const idx = remaining.toLowerCase().indexOf(kw.word.toLowerCase());
      if (idx === -1) continue;
      if (idx > 0) {
        nodes.push(<span key={`t-${keyIdx++}`}>{remaining.slice(0, idx)}</span>);
      }
      const matchedText = remaining.slice(idx, idx + kw.word.length);
      const linkedVocab = kw.vocabId
        ? scenario.vocab.find((v) => v.id === kw.vocabId)
        : undefined;

      nodes.push(
        <button
          key={`k-${keyIdx++}`}
          type="button"
          title={kw.glossVi}
          onClick={() => {
            speakEnglish(kw.word, 0.9);
            if (linkedVocab) {
              onSelectVocab(linkedVocab, true);
            }
          }}
          className="inline border-b border-amber-400/70 font-semibold text-amber-200 transition-colors hover:border-amber-300 hover:text-amber-100 cursor-pointer"
        >
          {matchedText}
        </button>
      );
      remaining = remaining.slice(idx + kw.word.length);
    }

    if (remaining) {
      nodes.push(<span key={`t-${keyIdx++}`}>{remaining}</span>);
    }
    return nodes;
  };

  const handleChooseFill = (opt: string) => {
    setChosenOption(opt);
    if (opt === scenario.fillBlank.answer) {
      setFillStatus('correct');
      playCorrectSound();
      speakEnglish(scenario.sentenceEn, 0.92);
      onQuizSuccess();
    } else {
      setFillStatus('wrong');
      playWrongSound();
    }
  };

  const handlePickTile = (tileId: number) => {
    playClickSound();
    const next = pickedIds.includes(tileId)
      ? pickedIds.filter((id) => id !== tileId)
      : [...pickedIds, tileId];
    setPickedIds(next);
    setBuilderStatus('idle');
  };

  const handleCheckBuilder = () => {
    const assembled = pickedIds
      .map((id) => pool.find((t) => t.id === id)?.text ?? '')
      .join(' ')
      .trim();
    const expected = scenario.builderWords.join(' ').trim();
    if (assembled === expected) {
      setBuilderStatus('correct');
      playCorrectSound();
      speakEnglish(scenario.sentenceEn, 0.92);
      onQuizSuccess();
    } else {
      setBuilderStatus('wrong');
      playWrongSound();
    }
  };

  const handleResetBuilder = () => {
    playClickSound();
    setPickedIds([]);
    setBuilderStatus('idle');
  };

  if (collapsed) {
    return (
      <div className="fixed bottom-4 left-1/2 z-20 flex w-[min(640px,94vw)] -translate-x-1/2 items-center gap-3 rounded-xl border border-white/14 bg-[#0f141a]/90 px-3 py-2 shadow-2xl">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Tạm dừng mô phỏng' : 'Chạy mô phỏng'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-[#0f141a] transition-colors hover:bg-amber-400 cursor-pointer"
        >
          {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
        </button>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(progress * 100)}
          aria-label="Tiến trình tình huống 3D"
          onChange={(e) => onProgressChange(Number(e.target.value) / 100)}
          className="timeline-slider flex-1"
        />

        <span className="font-mono-num w-9 text-right text-xs text-slate-300 shrink-0">
          {Math.round(progress * 100)}%
        </span>

        <div className="h-4 w-px bg-white/14 shrink-0" />

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Mở bảng điều khiển"
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <ChevronUp className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Mở bảng</span>
        </button>
      </div>
    );
  }

  const dockTransform = `translate3d(calc(-50% + ${offset.x}px), ${offset.y}px, 0)`;
  const dockStyle: React.CSSProperties = {
    transform: dockTransform,
    width: dockSize.width !== null ? `${dockSize.width}px` : 'min(920px, 95vw)',
  };

  return (
    <div
      ref={dockRef}
      style={dockStyle}
      className={`fixed bottom-4 left-1/2 z-20 ${
        isDragging || isResizing ? '' : 'transition-transform duration-300 ease-out'
      }`}
    >
      {/* Attached collapse / drag / reset handle strip */}
      <div className="flex items-center justify-center gap-1.5">
        <button
          type="button"
          onPointerDown={handleGripPointerDown}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onDoubleClick={handleResetLayout}
          title="Kéo để di chuyển bảng điều khiển (nhấp đúp để đặt lại vị trí & kích thước)"
          aria-label="Kéo để di chuyển bảng điều khiển"
          className={`flex items-center gap-1 rounded-t-lg border border-b-0 border-white/14 bg-[#0f141a]/92 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:text-white touch-none ${
            isDragging ? 'cursor-grabbing text-amber-300' : 'cursor-grab'
          }`}
        >
          <GripHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Kéo di chuyển</span>
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Ẩn bảng điều khiển"
          className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/14 bg-[#0f141a]/92 px-3.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:text-white cursor-pointer whitespace-nowrap"
        >
          <ChevronDown className="h-3.5 w-3.5" />
          <span>Ẩn điều khiển</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const vw = window.innerWidth;
            // Quick preset toggle: Compact (~520) -> Default (null/920) -> Wide (max)
            const cur = dockSize.width ?? Math.min(DEFAULT_MAX_WIDTH, vw * 0.95);
            if (cur < 620) {
              setDockSize((prev) => ({ ...prev, width: null }));
            } else if (cur < vw - 140) {
              setDockSize((prev) => clampSize(vw - 48, prev.bodyHeight));
            } else {
              setDockSize((prev) => clampSize(520, prev.bodyHeight));
            }
            requestAnimationFrame(() => setOffset((prev) => clampOffset(prev.x, prev.y)));
          }}
          title="Đổi nhanh chiều rộng bảng (Nhỏ / Vừa / Rộng)"
          aria-label="Đổi nhanh kích thước bảng điều khiển"
          className="flex items-center gap-1 rounded-t-lg border border-b-0 border-white/14 bg-[#0f141a]/92 px-2.5 py-1 text-xs text-slate-300 transition-colors hover:text-white cursor-pointer whitespace-nowrap"
        >
          <Maximize2 className="h-3 w-3 text-amber-400" />
          <span className="hidden sm:inline">Cỡ bảng</span>
        </button>

        {isCustomLayout && (
          <button
            type="button"
            onClick={handleResetLayout}
            title="Đặt lại vị trí và kích thước mặc định"
            aria-label="Đặt lại vị trí và kích thước bảng điều khiển"
            className="flex items-center gap-1 rounded-t-lg border border-b-0 border-white/14 bg-[#0f141a]/92 px-2.5 py-1 text-xs text-amber-300 transition-colors hover:text-amber-200 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Mặc định</span>
          </button>
        )}
      </div>

      {/* Main Dock Surface (no backdrop-filter over WebGL for smooth software GL) */}
      <div className="relative overflow-hidden rounded-2xl border border-white/14 bg-[#0f141a]/92 shadow-2xl">
        {/* Top resize edge (drag up/down to adjust panel height) */}
        <div
          onPointerDown={(e) => handleResizeStart(e, 'top')}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onPointerCancel={handleResizeEnd}
          title="Kéo lên/xuống để thay đổi chiều cao bảng"
          className="group absolute top-0 left-6 right-6 z-10 flex h-2 cursor-ns-resize items-start justify-center touch-none"
        >
          <span className="h-0.5 w-12 rounded-full bg-transparent transition-colors group-hover:bg-amber-400/70" />
        </div>

        {/* Left edge resize grip */}
        <div
          onPointerDown={(e) => handleResizeStart(e, 'left')}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onPointerCancel={handleResizeEnd}
          title="Kéo để thay đổi chiều rộng bảng"
          className="group absolute bottom-4 left-0 top-4 z-10 flex w-2.5 cursor-ew-resize items-center justify-center touch-none"
        >
          <span className="h-10 w-0.5 rounded-full bg-white/12 transition-colors group-hover:bg-amber-400/80" />
        </div>

        {/* Right edge resize grip */}
        <div
          onPointerDown={(e) => handleResizeStart(e, 'right')}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onPointerCancel={handleResizeEnd}
          title="Kéo để thay đổi chiều rộng bảng"
          className="group absolute bottom-4 right-0 top-4 z-10 flex w-2.5 cursor-ew-resize items-center justify-center touch-none"
        >
          <span className="h-10 w-0.5 rounded-full bg-white/12 transition-colors group-hover:bg-amber-400/80" />
        </div>

        {/* Bottom-right corner resize grip */}
        <div
          onPointerDown={(e) => handleResizeStart(e, 'bottom-right')}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onPointerCancel={handleResizeEnd}
          title="Kéo góc để đổi chiều rộng & chiều cao"
          aria-label="Kéo góc để thay đổi kích thước bảng điều khiển"
          className="group absolute bottom-0.5 right-0.5 z-20 flex h-5 w-5 cursor-nwse-resize items-end justify-end p-1 touch-none"
        >
          <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 text-white/30 transition-colors group-hover:text-amber-400" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M9 3L3 9M9 6.5L6.5 9" />
          </svg>
        </div>
        {/* Dock Tab Row (also draggable on empty space!) */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2 touch-none ${
            collapsed ? '' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="flex items-center gap-1 rounded-lg bg-white/6 p-0.5">
            {MODE_TABS.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    onModeChange(tab.id);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-[#0f141a] font-semibold'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => speakEnglish(scenario.sentenceEn, 0.92)}
              className="flex items-center gap-1.5 rounded-md border border-white/12 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
              <span>Nghe câu</span>
            </button>
            <button
              type="button"
              onClick={() => speakEnglish(scenario.sentenceEn, 0.65)}
              className="rounded-md border border-white/12 px-2 py-1 text-xs font-mono-num text-slate-300 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              title="Đọc chậm để nghe rõ phát âm"
            >
              0.7x
            </button>
          </div>
        </div>

        {/* Active Dock Body (scrollable when resized compactly) */}
        <div
          ref={bodyRef}
          style={dockSize.bodyHeight !== null ? { height: `${dockSize.bodyHeight}px` } : undefined}
          className="dock-scroll overflow-y-auto px-4 py-3.5"
        >
          {/* --- TAB 1: EXPLORE & TIMELINE --- */}
          {mode === 'explore' && (
            <div className="space-y-3">
              {/* Sentence + Vietnamese meaning (expands automatically when panel height is increased) */}
              <div
                style={{
                  maxHeight:
                    dockSize.bodyHeight !== null
                      ? `${Math.max(88, dockSize.bodyHeight - 108)}px`
                      : '108px',
                }}
                className="dock-scroll overflow-y-auto pr-1 space-y-1"
              >
                <p className="text-[14px] sm:text-[15px] leading-snug text-white">
                  {renderInteractiveSentence()}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
                  <span>{scenario.sentenceVi}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-slate-400">{scenario.grammarPattern}</span>
                </div>
              </div>

              {/* Inline clicked vocab inspector if user tapped an object in 3D */}
              {selectedVocab && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">{selectedVocab.word}</span>
                      <span className="font-mono-num text-xs text-amber-300">{selectedVocab.ipa}</span>
                      <span className="text-xs text-slate-300">· {selectedVocab.meaningVi}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300 truncate">
                      {selectedVocab.exampleEn} — <span className="text-slate-400">{selectedVocab.exampleVi}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakEnglish(selectedVocab.word, 0.88)}
                      aria-label="Phát âm từ vựng"
                      className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-amber-300 hover:bg-white/20 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectVocab(null)}
                      aria-label="Đóng thông tin từ"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Timeline Scrubber */}
              <div className="flex flex-col gap-2 pt-0.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Tạm dừng mô phỏng' : 'Chạy mô phỏng'}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-[#0f141a] transition-colors hover:bg-amber-400 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(progress * 100)}
                    aria-label="Tiến trình tình huống 3D"
                    onChange={(e) => onProgressChange(Number(e.target.value) / 100)}
                    className="timeline-slider flex-1"
                  />

                  <span className="font-mono-num w-10 text-right text-xs text-slate-300">
                    {Math.round(progress * 100)}%
                  </span>
                </div>

                {/* Phase quick-jump row + live caption */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    {scenario.phases.map((p) => {
                      const isCurrent = activePhase.id === p.id;
                      const jumpVal = Math.min(0.98, p.start + (p.end - p.start) * 0.65);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            playClickSound();
                            onProgressChange(jumpVal);
                          }}
                          className={`transition-colors whitespace-nowrap cursor-pointer ${
                            isCurrent
                              ? 'font-semibold text-amber-400'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {p.labelVi}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-slate-400 truncate max-w-md">{activePhase.captionVi}</span>
                </div>
              </div>
            </div>
          )}

          {/* --- TAB 2: VOCABULARY INSPECTOR --- */}
          {mode === 'vocab' && (
            <div className="space-y-3">
              <div className="dock-scroll flex items-center gap-2 overflow-x-auto pb-1">
                {scenario.vocab.map((item) => {
                  const isSelected = selectedVocab?.id === item.id;
                  const isDiscovered = discoveredIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectVocab(item, true);
                        speakEnglish(item.word, 0.88);
                      }}
                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? 'border-amber-400 bg-amber-500/20 text-white font-semibold'
                          : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {isDiscovered && <Check className="h-3 w-3 text-emerald-400 shrink-0" />}
                      <span>{item.word}</span>
                    </button>
                  );
                })}
              </div>

              {selectedVocab ? (
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between border-t border-white/10 pt-2.5">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-base font-semibold text-white">{selectedVocab.word}</span>
                      <span className="font-mono-num text-xs text-amber-300">{selectedVocab.ipa}</span>
                      <span className="text-xs text-slate-400">({selectedVocab.partOfSpeech})</span>
                      <span className="text-sm text-emerald-300 font-medium">— {selectedVocab.meaningVi}</span>
                    </div>
                    <p className="text-xs text-slate-200">{selectedVocab.exampleEn}</p>
                    <p className="text-xs text-slate-400">{selectedVocab.exampleVi}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(selectedVocab.exampleEn, 0.9)}
                    className="flex items-center gap-1.5 rounded-lg border border-white/14 bg-white/8 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/14 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                    <span>Nghe ví dụ</span>
                  </button>
                </div>
              ) : (
                <p className="border-t border-white/10 pt-2.5 text-xs text-slate-400">
                  Chọn một từ phía trên hoặc bấm trực tiếp vào đồ vật trong cảnh 3D để xoay camera tới vị trí đó và nghe phát âm.
                </p>
              )}
            </div>
          )}

          {/* --- TAB 3: 3D OBJECT HUNT GAME --- */}
          {mode === 'hunt' && (
            <div className="space-y-2.5">
              {huntTarget ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-num">
                      <span>
                        Tiến độ: {huntCompletedIds.length}/{scenario.vocab.length} vật thể
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>+20 XP mỗi lần đúng</span>
                    </div>
                    <p className="text-sm sm:text-[15px] text-white">
                      Hãy xoay mô hình và bấm vào:{' '}
                      <button
                        type="button"
                        onClick={() => speakEnglish(huntTarget.word, 0.85)}
                        className="font-bold text-amber-300 underline decoration-amber-400/60 underline-offset-4 hover:text-amber-200 cursor-pointer"
                      >
                        {huntTarget.word}
                      </button>{' '}
                      <span className="font-mono-num text-xs text-slate-400">{huntTarget.ipa}</span>
                    </p>
                    {showHint && (
                      <p className="text-xs text-slate-300">
                        Gợi ý: {huntTarget.meaningVi} — {huntTarget.huntHintVi}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakEnglish(huntTarget.word, 0.82)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/14 bg-white/8 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/14 cursor-pointer whitespace-nowrap"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                      <span>Nghe từ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHint((prev) => !prev)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/14 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>{showHint ? 'Ẩn gợi ý' : 'Gợi ý'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onNextHuntTarget}
                      className="rounded-lg border border-white/14 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      Bỏ qua
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>Bạn đã tìm thấy toàn bộ đồ vật trong tình huống này!</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onModeChange('quiz')}
                    className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-[#0f141a] hover:bg-amber-400 cursor-pointer whitespace-nowrap"
                  >
                    Qua phần Thử thách
                  </button>
                </div>
              )}

              {huntFeedback && (
                <p
                  className={`text-xs font-medium flex items-center gap-1.5 ${
                    huntFeedback.kind === 'correct' ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {huntFeedback.kind === 'correct' ? (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <X className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{huntFeedback.text}</span>
                </p>
              )}
            </div>
          )}

          {/* --- TAB 4: FILL-IN-THE-BLANK & SENTENCE BUILDER --- */}
          {mode === 'quiz' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setQuizTab('fill')}
                    className={`pb-0.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      quizTab === 'fill'
                        ? 'border-amber-400 font-semibold text-white'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Điền từ còn thiếu
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizTab('builder')}
                    className={`pb-0.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      quizTab === 'builder'
                        ? 'border-amber-400 font-semibold text-white'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Sắp xếp lại câu
                  </button>
                </div>
                {quizCompleted && (
                  <span className="flex items-center gap-1 text-xs font-medium text-emerald-300 whitespace-nowrap">
                    <Check className="h-3.5 w-3.5" />
                    Đã hoàn thành tình huống
                  </span>
                )}
              </div>

              {quizTab === 'fill' ? (
                <div className="space-y-2.5">
                  <p className="text-sm sm:text-[15px] text-white">
                    {scenario.fillBlank.sentenceParts[0]}
                    <span
                      className={`mx-1 inline-block min-w-[84px] border-b-2 px-1 text-center font-semibold ${
                        fillStatus === 'correct'
                          ? 'border-emerald-400 text-emerald-300'
                          : fillStatus === 'wrong'
                          ? 'border-rose-400 text-rose-300'
                          : 'border-amber-400 text-amber-300'
                      }`}
                    >
                      {chosenOption ?? '______'}
                    </span>
                    {scenario.fillBlank.sentenceParts[1]}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {scenario.fillBlank.options.map((opt) => {
                      const isPicked = chosenOption === opt;
                      const isRight = fillStatus === 'correct' && opt === scenario.fillBlank.answer;
                      const isWrong = isPicked && fillStatus === 'wrong';
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleChooseFill(opt)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            isRight
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : isWrong
                              ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                              : 'border-white/14 bg-white/6 text-slate-200 hover:bg-white/12'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {fillStatus === 'correct' && (
                    <p className="text-xs text-emerald-300">
                      Chính xác! {scenario.fillBlank.explanationVi}
                    </p>
                  )}
                  {fillStatus === 'wrong' && (
                    <p className="text-xs text-rose-300">
                      Chưa đúng, thử xem lại ngữ cảnh trong mô hình 3D nhé.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-400">
                    Nghĩa tiếng Việt: <span className="text-slate-200">{scenario.sentenceVi}</span>
                  </p>

                  {/* Answer slots */}
                  <div className="flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-lg border border-white/12 bg-black/30 p-2">
                    {pickedIds.length === 0 ? (
                      <span className="text-xs text-slate-500">Bấm các từ bên dưới để ghép thành câu hoàn chỉnh...</span>
                    ) : (
                      pickedIds.map((id) => {
                        const tile = pool.find((t) => t.id === id);
                        if (!tile) return null;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => handlePickTile(id)}
                            className="rounded-md bg-amber-500/25 border border-amber-400/50 px-2.5 py-1 text-xs font-medium text-amber-100 hover:bg-amber-500/35 cursor-pointer"
                          >
                            {tile.text}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Word bank */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {pool.map((tile) => {
                        const used = pickedIds.includes(tile.id);
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            disabled={used}
                            onClick={() => handlePickTile(tile.id)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                              used
                                ? 'border-white/5 bg-white/3 text-slate-600 cursor-default'
                                : 'border-white/14 bg-white/8 text-slate-200 hover:bg-white/16'
                            }`}
                          >
                            {tile.text}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleResetBuilder}
                        title="Xếp lại"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-white/14 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleCheckBuilder}
                        disabled={pickedIds.length !== pool.length}
                        className="rounded-md bg-amber-500 px-3 py-1 text-xs font-semibold text-[#0f141a] transition-colors hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        Kiểm tra
                      </button>
                    </div>
                  </div>

                  {builderStatus === 'correct' && (
                    <p className="text-xs text-emerald-300 flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5" />
                      Tuyệt vời! Bạn đã ghép đúng câu: &ldquo;{scenario.sentenceEn}&rdquo;
                    </p>
                  )}
                  {builderStatus === 'wrong' && (
                    <p className="text-xs text-rose-300 flex items-center gap-1.5">
                      <X className="h-3.5 w-3.5" />
                      Thứ tự từ chưa khớp, hãy bấm từ sai để trả lại hoặc nghe lại câu nhé.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
