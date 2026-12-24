import { useCallback, useEffect, useRef, useState } from 'react';
import { ReplayEngine, type EngineState } from './engine/engine';
import { CHAPTERS, DUR, chapterIndex } from './engine/data';
import { StartCurtain } from './components/StartCurtain';
import { Dock } from './components/Dock';

const INITIAL: EngineState = {
  started: false,
  playing: false,
  time: 0,
  chapter: 0,
  saveReady: false,
  finale: false,
  ended: false,
  muted: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const engineRef = useRef<ReplayEngine | null>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<EngineState>(INITIAL);
  const [fit, setFit] = useState({ s: 1, w: 540, h: 960 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const audio = audioRef.current;
    if (!canvas || !audio) return;

    const engine = new ReplayEngine(canvas, audio, {
      onState: (s) => setState(s),
      onFrame: (t) => {
        const pct = (t / DUR) * 100;
        if (fillRef.current) fillRef.current.style.width = `${pct}%`;
        if (thumbRef.current) thumbRef.current.style.left = `${pct}%`;
      },
    });
    engineRef.current = engine;
    (window as unknown as { __replay?: ReplayEngine }).__replay = engine;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        engine.toggle();
      } else if (e.code === 'ArrowRight') {
        engine.seek(engine.t + 5);
      } else if (e.code === 'ArrowLeft') {
        engine.seek(engine.t - 5);
      } else if (e.key === 'r' || e.key === 'R') {
        engine.start(true);
      } else if (e.key === 'm' || e.key === 'M') {
        engine.setMuted(!engine.audio.muted);
      } else if (e.key === 's' || e.key === 'S') {
        engine.saveCard(chapterIndex(engine.t));
      }
    };
    const onMove = (e: PointerEvent) => {
      engine.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointermove', onMove);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onMove);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const compute = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dockH = vw < 700 || vh < 780 ? 152 : 146;
      const padX = vw < 640 ? 10 : 28;
      const s = Math.max(0.2, Math.min((vw - padX * 2) / 540, (vh - dockH - 18) / 960));
      setFit({ s, w: Math.round(540 * s), h: Math.round(960 * s) });
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty('--ambient', CHAPTERS[state.chapter].bg);
  }, [state.chapter]);

  const onToggle = useCallback(() => engineRef.current?.toggle(), []);
  const onRestart = useCallback(() => engineRef.current?.start(true), []);
  const onSeek = useCallback((t: number) => engineRef.current?.seek(t), []);
  const onSaveCard = useCallback(() => {
    const eng = engineRef.current;
    if (eng) eng.saveCard(chapterIndex(eng.t));
  }, []);
  const onSavePoster = useCallback(() => engineRef.current?.saveCard(12), []);
  const onMute = useCallback(() => {
    const eng = engineRef.current;
    if (eng) eng.setMuted(!eng.audio.muted);
  }, []);

  return (
    <div className="app">
      <div className="ambient" aria-hidden />
      <main className="theater">
        <section className="stage-slot" style={{ width: fit.w, height: fit.h }}>
          <div className="stage" style={{ transform: `scale(${fit.s})` }}>
            <canvas
              ref={canvasRef}
              width={1080}
              height={1920}
              className="stage-canvas"
              onClick={() => engineRef.current?.toggle()}
            />
            <div className="grain" aria-hidden />
            <StartCurtain started={state.started} onStart={() => engineRef.current?.start(true)} />
          </div>
        </section>
        <Dock
          state={state}
          width={Math.min(520, Math.max(292, fit.w))}
          fillRef={fillRef}
          thumbRef={thumbRef}
          onToggle={onToggle}
          onRestart={onRestart}
          onSeek={onSeek}
          onSaveCard={onSaveCard}
          onSavePoster={onSavePoster}
          onMute={onMute}
        />
      </main>
      <audio ref={audioRef} src="/audio/replay26.mp3" preload="auto" />
    </div>
  );
}
