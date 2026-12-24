import { useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Download, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { CHAPTERS, DUR } from '../engine/data';
import type { EngineState } from '../engine/engine';

function fmtClock(s: number) {
  s = Math.max(0, Math.floor(s));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

interface DockProps {
  state: EngineState;
  width: number;
  fillRef: RefObject<HTMLDivElement | null>;
  thumbRef: RefObject<HTMLDivElement | null>;
  onToggle: () => void;
  onRestart: () => void;
  onSeek: (t: number) => void;
  onSaveCard: () => void;
  onSavePoster: () => void;
  onMute: () => void;
}

export function Dock({ state, width, fillRef, thumbRef, onToggle, onRestart, onSeek, onSaveCard, onSavePoster, onMute }: DockProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [drag, setDrag] = useState(false);
  const [saved, setSaved] = useState(false);

  const seekFrom = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    onSeek(ratio * DUR);
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    setDrag(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    seekFrom(e.clientX);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging.current) seekFrom(e.clientX);
  };
  const onUp = () => {
    dragging.current = false;
    setDrag(false);
  };

  const handleSave = () => {
    onSaveCard();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  const chapter = CHAPTERS[state.chapter];

  return (
    <section className="dock" style={{ width }} aria-label="Playback controls">
      <AnimatePresence>
        {state.finale && (
          <motion.div
            className="finale-row"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 38, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <button className="pill-btn pill-primary" onClick={onRestart}>
              <RotateCcw size={14} /> Replay
            </button>
            <button className="pill-btn pill-secondary" onClick={onSavePoster}>
              <Download size={14} /> Save Poster
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="dock-meta">
        <span className="scene-lbl">{chapter.name}</span>
        <span className="meta-right">
          {String(state.chapter + 1).padStart(2, '0')} / 13 · {fmtClock(chapter.t)}
        </span>
      </div>

      <div
        className={`scrub ${drag ? 'dragging' : ''}`}
        role="slider"
        aria-label="Seek timeline"
        aria-valuemin={0}
        aria-valuemax={Math.round(DUR)}
        aria-valuenow={Math.round(state.time)}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="track" ref={trackRef}>
          <div className="fill" ref={fillRef} />
          <div className="thumb" ref={thumbRef} />
        </div>
        {CHAPTERS.slice(1).map((ch) => (
          <span key={ch.name} className="ctick" style={{ left: `${(ch.t / DUR) * 100}%` }} title={`${ch.name} · ${fmtClock(ch.t)}`} />
        ))}
      </div>

      <div className="ctrl-bar">
        <div className="ctrl-group">
          <button className="cbtn icon" onClick={onToggle} title="Play / Pause (Space)" aria-label="Play or pause">
            {state.playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          </button>
          <button className="cbtn icon" onClick={onRestart} title="Restart (R)" aria-label="Restart">
            <RotateCcw size={15} />
          </button>
          <span className="time-lbl">
            {fmtClock(state.time)} <span className="time-total dim">/ {fmtClock(DUR)}</span>
          </span>
        </div>
        <div className="ctrl-group">
          <button
            className={`cbtn save-btn ${state.saveReady ? 'ready' : ''} ${saved ? 'saved' : ''}`}
            onClick={handleSave}
            title="Save this card as a 1080×1920 poster (S)"
            aria-label="Save this card as a poster"
          >
            {saved ? <Check size={14} /> : <Download size={14} />}
            <span className="save-txt">{saved ? 'Saved' : 'Save card'}</span>
          </button>
          <button className="cbtn icon" onClick={onMute} title="Mute / Unmute (M)" aria-label="Mute or unmute">
            {state.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </div>
    </section>
  );
}
