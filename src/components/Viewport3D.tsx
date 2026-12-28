import { useEffect, useRef, useState } from 'react';
import { SceneLinguaEngine } from '../three/engine';
import { ScenarioDefinition } from '../types/scenario';

interface Viewport3DProps {
  scenario: ScenarioDefinition;
  progress: number;
  isPlaying: boolean;
  selectedVocabId: string | null;
  resetSignal: number;
  focusRequest: { id: string; pos: [number, number, number]; target: [number, number, number]; seq: number } | null;
  pulseRequest: { vocabId: string; seq: number } | null;
  onObjectClick: (vocabId: string) => void;
  onObjectHover: (vocabId: string | null) => void;
  onProgressTick: (nextProgress: number) => void;
}

export function Viewport3D({
  scenario,
  progress,
  isPlaying,
  selectedVocabId,
  resetSignal,
  focusRequest,
  pulseRequest,
  onObjectClick,
  onObjectHover,
  onProgressTick,
}: Viewport3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneLinguaEngine | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const callbacksRef = useRef({ onObjectClick, onObjectHover, onProgressTick });
  callbacksRef.current = { onObjectClick, onObjectHover, onProgressTick };

  // Mount WebGL engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let engine: SceneLinguaEngine | null = null;
    try {
      engine = new SceneLinguaEngine(el, {
        onObjectClick: (vocabId) => callbacksRef.current.onObjectClick(vocabId),
        onObjectHover: (vocabId) => callbacksRef.current.onObjectHover(vocabId),
        onProgressTick: (next) => callbacksRef.current.onProgressTick(next),
        onContextLost: (lost) => setContextLost(lost),
      });
      engineRef.current = engine;
      setWebglError(false);
    } catch {
      setWebglError(true);
      return;
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Switch active scenario
  useEffect(() => {
    engineRef.current?.loadScenario(
      scenario.id,
      scenario.defaultProgress,
      scenario.cameraPos,
      scenario.cameraTarget
    );
  }, [scenario.id, scenario.defaultProgress, scenario.cameraPos, scenario.cameraTarget]);

  // Sync timeline scrubber value
  useEffect(() => {
    engineRef.current?.setProgress(progress);
  }, [progress]);

  // Sync playback state
  useEffect(() => {
    engineRef.current?.setPlaying(isPlaying);
  }, [isPlaying]);

  // Sync highlighted 3D vocab object
  useEffect(() => {
    engineRef.current?.setSelectedVocab(selectedVocabId);
  }, [selectedVocabId]);

  // Reset camera signal
  useEffect(() => {
    if (resetSignal > 0) {
      engineRef.current?.focusCamera(scenario.cameraPos, scenario.cameraTarget);
    }
  }, [resetSignal, scenario.cameraPos, scenario.cameraTarget]);

  // Focus specific vocab item
  useEffect(() => {
    if (focusRequest) {
      engineRef.current?.focusCamera(focusRequest.pos, focusRequest.target);
    }
  }, [focusRequest]);

  // Celebration pulse on correct 3D Object Hunt click
  useEffect(() => {
    if (pulseRequest) {
      engineRef.current?.triggerSuccessPulse(pulseRequest.vocabId);
    }
  }, [pulseRequest]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0f141a]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {(contextLost || webglError) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0f141a]/95 text-center p-6">
          <div className="max-w-sm space-y-3">
            <p className="text-base font-semibold text-white">Không thể khởi tạo đồ họa 3D</p>
            <p className="text-sm text-slate-300">
              Trình duyệt vừa tạm khóa WebGL cho tab này. Hãy bấm tải lại trang để khôi phục khung cảnh 3D.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-[#0f141a] transition-colors hover:bg-amber-400 cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
