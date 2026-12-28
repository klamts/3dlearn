import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { ScenarioLibraryModal } from './components/ScenarioLibraryModal';
import { TopBar } from './components/TopBar';
import { Viewport3D } from './components/Viewport3D';
import { getScenarioById, SCENARIOS } from './data/scenarios';
import { LearningMode, ProgressState, ScenarioId, VocabItem } from './types/scenario';
import {
  playClickSound,
  playCorrectSound,
  playSceneSwitchSound,
  playWrongSound,
  setMuted,
  speakEnglish,
} from './utils/audio';
import { loadProgress, saveProgress } from './utils/storage';

export default function App() {
  const [progressState, setProgressState] = useState<ProgressState>(() => loadProgress());
  const [scenarioId, setScenarioId] = useState<ScenarioId>('flood');
  const scenario = useMemo(() => getScenarioById(scenarioId), [scenarioId]);

  const [mode, setMode] = useState<LearningMode>('explore');
  const [timeline, setTimeline] = useState<number>(scenario.defaultProgress);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [libraryOpen, setLibraryOpen] = useState<boolean>(false);
  const [muted, setMutedState] = useState<boolean>(false);

  const [selectedVocabId, setSelectedVocabId] = useState<string | null>(null);
  const [hoveredVocabId, setHoveredVocabId] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [focusRequest, setFocusRequest] = useState<{
    id: string;
    pos: [number, number, number];
    target: [number, number, number];
    seq: number;
  } | null>(null);
  const [pulseRequest, setPulseRequest] = useState<{ vocabId: string; seq: number } | null>(null);
  const [huntTargetId, setHuntTargetId] = useState<string | null>(null);
  const [huntFeedback, setHuntFeedback] = useState<{ kind: 'correct' | 'wrong'; text: string } | null>(null);

  const seqRef = useRef(0);
  const feedbackTimerRef = useRef<number | null>(null);

  // Persist progress changes safely
  useEffect(() => {
    saveProgress(progressState);
  }, [progressState]);

  const discoveredIds = useMemo(
    () => progressState.discoveredVocab[scenario.id] ?? [],
    [progressState.discoveredVocab, scenario.id]
  );

  const huntCompletedIds = useMemo(
    () => progressState.huntCompleted[scenario.id] ?? [],
    [progressState.huntCompleted, scenario.id]
  );

  const selectedVocab = useMemo(
    () => scenario.vocab.find((v) => v.id === selectedVocabId) ?? null,
    [scenario.vocab, selectedVocabId]
  );

  const hoveredVocab = useMemo(
    () => (hoveredVocabId ? scenario.vocab.find((v) => v.id === hoveredVocabId) ?? null : null),
    [scenario.vocab, hoveredVocabId]
  );

  // Pick next uncompleted hunt target when entering Hunt mode or completing one
  const pickNextHuntTarget = useCallback(
    (completedIds: string[], currentId?: string | null) => {
      const remaining = scenario.vocab.filter((v) => !completedIds.includes(v.id));
      if (remaining.length === 0) return null;
      if (remaining.length === 1) return remaining[0].id;
      const alt = remaining.find((v) => v.id !== currentId);
      return alt ? alt.id : remaining[0].id;
    },
    [scenario.vocab]
  );

  useEffect(() => {
    if (mode === 'hunt') {
      setHuntFeedback(null);
      setHuntTargetId((prev) => {
        if (prev && scenario.vocab.some((v) => v.id === prev) && !huntCompletedIds.includes(prev)) {
          return prev;
        }
        return pickNextHuntTarget(huntCompletedIds, prev);
      });
    }
  }, [mode, scenario.vocab, huntCompletedIds, pickNextHuntTarget]);

  const showTransientHuntFeedback = useCallback((kind: 'correct' | 'wrong', text: string) => {
    setHuntFeedback({ kind, text });
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setHuntFeedback(null);
    }, 3200);
  }, []);

  const markDiscovered = useCallback(
    (vocabId: string) => {
      setProgressState((prev) => {
        const current = prev.discoveredVocab[scenario.id] ?? [];
        if (current.includes(vocabId)) return prev;
        return {
          ...prev,
          xp: prev.xp + 10,
          discoveredVocab: {
            ...prev.discoveredVocab,
            [scenario.id]: [...current, vocabId],
          },
        };
      });
    },
    [scenario.id]
  );

  const handleSelectScenario = useCallback((id: ScenarioId) => {
    const next = getScenarioById(id);
    playSceneSwitchSound();
    setScenarioId(id);
    setTimeline(next.defaultProgress);
    setIsPlaying(false);
    setSelectedVocabId(null);
    setHoveredVocabId(null);
    setHuntFeedback(null);
    setHuntTargetId(null);
    setFocusRequest(null);
  }, []);

  const handlePrevScenario = useCallback(() => {
    const idx = SCENARIOS.findIndex((s) => s.id === scenarioId);
    const nextIdx = (idx - 1 + SCENARIOS.length) % SCENARIOS.length;
    handleSelectScenario(SCENARIOS[nextIdx].id);
  }, [scenarioId, handleSelectScenario]);

  const handleNextScenario = useCallback(() => {
    const idx = SCENARIOS.findIndex((s) => s.id === scenarioId);
    const nextIdx = (idx + 1) % SCENARIOS.length;
    handleSelectScenario(SCENARIOS[nextIdx].id);
  }, [scenarioId, handleSelectScenario]);

  const handleToggleBookmark = useCallback((id: ScenarioId) => {
    playClickSound();
    setProgressState((prev) => {
      const exists = prev.bookmarkedIds.includes(id);
      return {
        ...prev,
        bookmarkedIds: exists
          ? prev.bookmarkedIds.filter((item) => item !== id)
          : [...prev.bookmarkedIds, id],
      };
    });
  }, []);

  const handleSelectVocab = useCallback(
    (item: VocabItem | null, shouldFocus = false) => {
      if (!item) {
        setSelectedVocabId(null);
        return;
      }
      setSelectedVocabId(item.id);
      markDiscovered(item.id);
      if (shouldFocus && item.focusPos && item.focusTarget) {
        seqRef.current += 1;
        setFocusRequest({
          id: item.id,
          pos: item.focusPos,
          target: item.focusTarget,
          seq: seqRef.current,
        });
      }
    },
    [markDiscovered]
  );

  const handleObjectClick = useCallback(
    (vocabId: string) => {
      const item = scenario.vocab.find((v) => v.id === vocabId);
      if (!item) return;

      if (mode === 'hunt' && huntTargetId) {
        if (vocabId === huntTargetId) {
          playCorrectSound();
          speakEnglish(item.word, 0.9);
          seqRef.current += 1;
          setPulseRequest({ vocabId: item.id, seq: seqRef.current });
          showTransientHuntFeedback('correct', `Chính xác! ${item.word} (${item.meaningVi}) — +20 XP`);

          const nextCompleted = huntCompletedIds.includes(vocabId)
            ? huntCompletedIds
            : [...huntCompletedIds, vocabId];

          setProgressState((prev) => {
            const existing = prev.huntCompleted[scenario.id] ?? [];
            if (existing.includes(vocabId)) return prev;
            const prevDisc = prev.discoveredVocab[scenario.id] ?? [];
            return {
              ...prev,
              xp: prev.xp + 20,
              huntCompleted: {
                ...prev.huntCompleted,
                [scenario.id]: [...existing, vocabId],
              },
              discoveredVocab: {
                ...prev.discoveredVocab,
                [scenario.id]: prevDisc.includes(vocabId) ? prevDisc : [...prevDisc, vocabId],
              },
            };
          });

          setHuntTargetId(pickNextHuntTarget(nextCompleted, vocabId));
        } else {
          playWrongSound();
          showTransientHuntFeedback(
            'wrong',
            `Đó là "${item.word}" (${item.meaningVi}). Hãy thử tìm đúng vật thể được yêu cầu nhé!`
          );
        }
        return;
      }

      // Explore / Vocab / Quiz mode: inspect clicked object + pronounce word
      playClickSound();
      speakEnglish(item.word, 0.9);
      handleSelectVocab(item, false);
    },
    [
      scenario.id,
      scenario.vocab,
      mode,
      huntTargetId,
      huntCompletedIds,
      handleSelectVocab,
      pickNextHuntTarget,
      showTransientHuntFeedback,
    ]
  );

  const handleTogglePlay = useCallback(() => {
    playClickSound();
    setIsPlaying((prev) => {
      if (!prev && timeline >= 0.99) {
        setTimeline(0);
      }
      return !prev;
    });
  }, [timeline]);

  const handleProgressChange = useCallback((next: number) => {
    setIsPlaying(false);
    setTimeline(next);
  }, []);

  const handleProgressTick = useCallback((next: number) => {
    setTimeline(next);
    if (next >= 0.999) {
      setIsPlaying(false);
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setMutedState((prev) => {
      const next = !prev;
      setMuted(next);
      return next;
    });
  }, []);

  const handleResetCamera = useCallback(() => {
    playClickSound();
    setSelectedVocabId(null);
    setResetSignal((s) => s + 1);
  }, []);

  const handleQuizSuccess = useCallback(() => {
    setProgressState((prev) => {
      if (prev.quizCompleted[scenario.id]) return prev;
      return {
        ...prev,
        xp: prev.xp + 30,
        quizCompleted: {
          ...prev.quizCompleted,
          [scenario.id]: true,
        },
      };
    });
  }, [scenario.id]);

  // Global keyboard shortcuts: Space = Play/Pause, H = Hide/Show Dock, R = Reset Camera, [ / ] = Prev/Next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (libraryOpen) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetCamera();
      } else if (e.key === '[') {
        handlePrevScenario();
      } else if (e.key === ']') {
        handleNextScenario();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [libraryOpen, handleTogglePlay, handleResetCamera, handlePrevScenario, handleNextScenario]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0f141a]">
      {/* Full-viewport interactive 3D world */}
      <Viewport3D
        scenario={scenario}
        progress={timeline}
        isPlaying={isPlaying}
        selectedVocabId={selectedVocabId}
        resetSignal={resetSignal}
        focusRequest={focusRequest}
        pulseRequest={pulseRequest}
        onObjectClick={handleObjectClick}
        onObjectHover={setHoveredVocabId}
        onProgressTick={handleProgressTick}
      />

      {/* Minimal Top Bar */}
      <TopBar
        totalScenarios={SCENARIOS.length}
        activeScenario={scenario}
        xp={progressState.xp}
        discoveredCount={discoveredIds.length}
        totalVocabCount={scenario.vocab.length}
        muted={muted}
        onOpenLibrary={() => setLibraryOpen(true)}
        onPrevScenario={handlePrevScenario}
        onNextScenario={handleNextScenario}
        onToggleMute={handleToggleMute}
        onResetCamera={handleResetCamera}
      />

      {/* Scalable searchable Scenario Library */}
      <ScenarioLibraryModal
        open={libraryOpen}
        scenarios={SCENARIOS}
        activeScenarioId={scenario.id}
        progress={progressState}
        onClose={() => setLibraryOpen(false)}
        onSelectScenario={handleSelectScenario}
        onToggleBookmark={handleToggleBookmark}
      />

      {/* Quiet contextual hover label (hidden during Hunt mode so answers stay fair) */}
      {hoveredVocab && mode !== 'hunt' && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-20 -translate-x-1/2 rounded-lg border border-white/14 bg-[#0f141a]/88 px-3 py-1.5 text-xs text-white shadow-lg whitespace-nowrap">
          <span className="font-semibold">{hoveredVocab.word}</span>
          <span className="mx-1.5 text-slate-500">·</span>
          <span className="text-slate-300">{hoveredVocab.meaningVi}</span>
          <span className="ml-2 text-slate-500">Bấm để nghe</span>
        </div>
      )}

      {/* Sleek Collapsible Bottom Control Dock */}
      <BottomDock
        scenario={scenario}
        mode={mode}
        progress={timeline}
        isPlaying={isPlaying}
        collapsed={dockCollapsed}
        selectedVocab={selectedVocab}
        discoveredIds={discoveredIds}
        huntTargetId={huntTargetId}
        huntCompletedIds={huntCompletedIds}
        huntFeedback={huntFeedback}
        quizCompleted={Boolean(progressState.quizCompleted[scenario.id])}
        onModeChange={setMode}
        onProgressChange={handleProgressChange}
        onTogglePlay={handleTogglePlay}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        onSelectVocab={handleSelectVocab}
        onNextHuntTarget={() => {
          playClickSound();
          setHuntFeedback(null);
          setHuntTargetId((prev) => pickNextHuntTarget(huntCompletedIds, prev));
        }}
        onQuizSuccess={handleQuizSuccess}
      />
    </main>
  );
}
