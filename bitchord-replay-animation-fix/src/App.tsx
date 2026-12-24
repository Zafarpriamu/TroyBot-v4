import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Archive,
  ArrowDownToLine,
  Check,
  ChevronDown,
  Download,
  FileCode2,
  Image as Picture,
  LayoutGrid,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { CHAPTERS, DUR, clock, pad, type Chapter } from './engine/data'
import { ReplayEngine, type PlayerState, INITIAL, mode } from './engine/engine'
import { downloadHtml, downloadSource } from './engine/export'
import { paint } from './engine/film'
import type { Art } from './engine/assets'

function Brand() {
  return (
    <div className="brand flex items-center" aria-label="BitChord">
      <svg width="39" height="38" viewBox="0 0 39 38" fill="none" aria-hidden="true">
        <g
          transform="translate(5 1) skewX(-9)"
          stroke="currentColor"
          strokeWidth="5.25"
          strokeLinecap="round"
        >
          <path d="M3 15v8M10 9v20M17 3v30M24 10v15M31 14v6" />
        </g>
      </svg>
      <span>BitChord</span>
    </div>
  )
}

function ScenePreview({ chapter, art, index }: { chapter: Chapter; art: Art; index: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) paint(ref.current, art, index ? chapter.hero : 0, 0, true)
  }, [art, chapter, index])
  return <canvas ref={ref} width={420} height={252} aria-hidden="true" />
}

function ScenePicker({
  art,
  active,
  onClose,
  onChoose,
}: {
  art: Art
  active: number
  onClose: () => void
  onChoose: (index: number) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
    return () => el.close()
  }, [])
  return (
    <dialog
      className="scene-dialog"
      aria-labelledby="scenes-heading"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dialog-inside">
        <header className="flex items-center justify-between">
          <h2 id="scenes-heading">
            Scenes <span>{CHAPTERS.length}</span>
          </h2>
          <button className="icon-button" onClick={onClose} aria-label="Close scenes">
            <X size={23} />
          </button>
        </header>
        <div className="scene-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {CHAPTERS.map((ch, i) => (
            <button
              key={ch.name}
              aria-current={i === active}
              className="scene-choice group text-left"
              onClick={() => onChoose(i)}
            >
              <div className="preview relative overflow-hidden">
                <ScenePreview chapter={ch} art={art} index={i} />
                <time>{clock(ch.t)}</time>
                <span className="scene-play">
                  <Play fill="currentColor" size={15} />
                </span>
              </div>
              <span className="scene-name">
                <b>{pad(i + 1)}</b>
                {ch.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
}

function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ReplayEngine | null>(null)
  const rail = useRef<HTMLDivElement>(null)
  const seekInput = useRef<HTMLInputElement>(null)
  const menuBox = useRef<HTMLDivElement>(null)
  const menuToggle = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)
  const hideTimer = useRef(0)
  const resume = useRef(false)
  const dragging = useRef(false)
  const tabFocus = useRef(false)
  const [state, setState] = useState<PlayerState>(INITIAL)
  const [picker, setPicker] = useState<Art | null>(null)
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [preview, setPreview] = useState<{ fraction: number; time: number; name: string } | null>(null)

  const notify = useCallback((message: string) => {
    clearTimeout(timer.current)
    setToast(message)
    timer.current = window.setTimeout(() => setToast(''), 2200)
  }, [])

  useEffect(() => {
    const engine = new ReplayEngine(
      canvas.current!,
      setState,
      (t) => {
        rail.current?.style.setProperty('--pos', `${(100 * t) / DUR}%`)
        if (seekInput.current) seekInput.current.value = t.toString()
      },
      notify,
    )
    player.current = engine
    const changed = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', changed)
    return () => {
      document.removeEventListener('fullscreenchange', changed)
      clearTimeout(timer.current)
      clearTimeout(hideTimer.current)
      engine.destroy()
      player.current = null
    }
  }, [notify])

  const toggleFull = useCallback(async () => {
    setMenu(false)
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => setFullscreen(false))
    } else if (fullscreen) setFullscreen(false)
    else {
      try {
        await document.documentElement.requestFullscreen()
      } catch {
        setFullscreen(true)
      }
    }
  }, [fullscreen])

  const save = useCallback(
    async (what: 'frame' | 'poster' | 'html' | 'card' | 'source' = 'card') => {
      const engine = player.current
      setMenu(false)
      if (!engine?.ready || saving) return
      setSaving(true)
      try {
        if (what === 'html') await downloadHtml()
        else if (what === 'source') await downloadSource()
        else await engine.saveCard(what)
        notify(
          {
            html: 'Animation downloaded',
            source: 'Source files downloaded',
            card: engine.chapter === 12 ? 'Poster saved' : 'Card saved',
            poster: 'Poster saved',
            frame: 'Frame saved',
          }[what],
        )
      } catch {
        notify('Download failed. Please try again.')
      } finally {
        setSaving(false)
      }
    },
    [notify, saving],
  )

  const openPicker = () => {
    if (!player.current?.ready) return
    setMenu(false)
    resume.current = player.current.playing
    player.current.pause()
    setPicker(player.current.art ?? null)
  }
  const closePicker = () => {
    setPicker(null)
    if (resume.current) player.current?.play()
  }
  const choose = (i: number) => {
    setPicker(null)
    player.current?.jump(i)
  }

  useEffect(() => {
    const clickOutside = (event: PointerEvent) => {
      tabFocus.current = false
      if (!menuBox.current?.contains(event.target as Node)) setMenu(false)
    }
    const key = (event: KeyboardEvent) => {
      const engine = player.current
      if (!engine || picker || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement
      if (event.key === 'Tab') tabFocus.current = true
      if (event.key === 'Escape') {
        if (menu) {
          setMenu(false)
          menuToggle.current?.focus()
        } else if (fullscreen && !document.fullscreenElement) setFullscreen(false)
        return
      }
      if (
        target.tagName === 'INPUT' &&
        ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)
      )
        return
      if (event.key === ' ' && tabFocus.current && target.matches('button')) return
      switch (event.key.toLowerCase()) {
        case ' ':
        case 'k':
          engine.toggle()
          break
        case 'r':
          engine.start(true)
          break
        case 'm':
          engine.setMuted(!engine.muted)
          break
        case 's':
          void save()
          break
        case 'f':
          void toggleFull()
          break
        case 'arrowleft':
          if (event.shiftKey) engine.jump(engine.chapter - 1)
          else engine.seek(engine.t - 5)
          break
        case 'arrowright':
          if (event.shiftKey) engine.jump(engine.chapter + 1)
          else engine.seek(engine.t + 5)
          break
        case 'home':
          engine.seek(0)
          break
        case 'end':
          engine.seek(DUR)
          break
        default:
          return
      }
      event.preventDefault()
    }
    document.addEventListener('pointerdown', clickOutside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', clickOutside)
      document.removeEventListener('keydown', key)
    }
  }, [picker, fullscreen, menu, save, toggleFull])

  const showControls = useCallback(() => {
    clearTimeout(hideTimer.current)
    setHidden(false)
    if (fullscreen && state.playing && !menu)
      hideTimer.current = window.setTimeout(() => setHidden(true), 2400)
  }, [fullscreen, state.playing, menu])
  useEffect(() => {
    const id = requestAnimationFrame(showControls)
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(hideTimer.current)
    }
  }, [showControls])

  const chapter = CHAPTERS[state.chapter]
  const muted = state.muted || state.volume === 0
  const scrubEnd = () => {
    if (!dragging.current) return
    dragging.current = false
    if (resume.current && (player.current?.t ?? DUR) < DUR) player.current?.play()
  }
  const clean = mode.render || mode.clean
  return (
    <main
      className={`theater${fullscreen ? ' full' : ''}${hidden ? ' hide-controls' : ''}${clean ? ' clean' : ''}${mode.render ? ' render' : ''}`}
      onPointerMove={showControls}
      onPointerDown={showControls}
      onFocusCapture={showControls}
    >
      <h1 className="sr-only">BitChord Replay 2026 — Your year in music</h1>
      {!clean && (
        <header className="app-head flex items-center justify-between">
          <Brand />
          <div className="head-actions flex items-center">
            <button
              className="scenes-btn inline-flex items-center justify-center"
              onClick={openPicker}
              aria-haspopup="dialog"
              aria-label="Scenes"
              disabled={!state.ready}
            >
              <LayoutGrid size={17} strokeWidth={2.2} />
              <span>Scenes</span>
            </button>
            <div className="save-wrap relative" ref={menuBox}>
              <div className="save-group flex items-center">
                <button
                  className="save-card flex items-center justify-center"
                  disabled={!state.ready || saving}
                  onClick={() => save()}
                  title="Save a portrait card (S)"
                >
                  {saving ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Download size={17} strokeWidth={2.35} />
                  )}
                  <span>Save {state.chapter === 12 ? 'poster' : 'card'}</span>
                </button>
                <button
                  ref={menuToggle}
                  className="more-save"
                  onClick={() => setMenu(!menu)}
                  aria-label="More download options"
                  title="More downloads"
                  aria-expanded={menu}
                  disabled={!state.ready}
                >
                  <ChevronDown size={16} strokeWidth={2.4} />
                </button>
              </div>
              {menu && (
                <div className="download-menu" role="group" aria-label="Download options">
                  <button onClick={() => save('frame')}>
                    <Picture size={19} />
                    <span>
                      Current frame<small>PNG · Original aspect ratio</small>
                    </span>
                  </button>
                  <button onClick={() => save('poster')}>
                    <ArrowDownToLine size={19} />
                    <span>
                      Final poster<small>PNG · 1080 × 1920</small>
                    </span>
                  </button>
                  {import.meta.env.PROD && !window.__REPLAY_MEDIA__ && (
                    <button onClick={() => save('source')}>
                      <Archive size={19} />
                      <span>
                        Project source<small>ZIP · Editable files and assets</small>
                      </span>
                    </button>
                  )}
                  {import.meta.env.PROD && (
                    <button onClick={() => save('html')}>
                      <FileCode2 size={19} />
                      <span>
                        Download animation<small>HTML · Plays offline</small>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
      )}
      <div className="film relative overflow-hidden">
        <canvas
          className="film-canvas"
          ref={canvas}
          width="1080"
          height="1920"
          onClick={() => {
            if (!mode.render) player.current?.toggle()
          }}
          aria-label={`BitChord Replay 2026. Scene ${state.chapter + 1}: ${chapter.name}. ${chapter.description}`}
        />
        {toast && (
          <div className="notification" role="status">
            <Check size={16} />
            {toast}
          </div>
        )}
      </div>
      {!clean && (
        <section className="dock" aria-label="Playback controls">
          <div className="progress-row flex items-center">
            <time>{clock(state.time)}</time>
            <div
              className="track-hit relative"
              ref={rail}
              onPointerMove={(e) => {
                const box = e.currentTarget.getBoundingClientRect()
                const fraction = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width))
                const at = fraction * DUR
                const name = CHAPTERS.filter((c) => c.t <= at).at(-1)!.name
                setPreview({ fraction, time: at, name })
              }}
              onPointerLeave={() => setPreview(null)}
            >
              <div className="track-lines absolute inset-x-0 flex items-center" aria-hidden="true">
                {CHAPTERS.slice(1).map((c) => (
                  <span key={c.name} style={{ left: `${(100 * c.t) / DUR}%` }} />
                ))}
              </div>
              <div className="track-marker" />
              <input
                className="seek-input cursor-pointer absolute inset-0 w-full"
                type="range"
                min="0"
                max={DUR}
                step="0.001"
                defaultValue={0}
                ref={seekInput}
                aria-label="Seek timeline"
                aria-valuetext={`${clock(state.time)} of ${clock(DUR)}, ${chapter.name}`}
                onPointerDown={(e) => {
                  if (!player.current) return
                  dragging.current = true
                  resume.current = player.current.playing
                  player.current.pause()
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerUp={scrubEnd}
                onLostPointerCapture={scrubEnd}
                onPointerCancel={scrubEnd}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault()
                    player.current?.seek((player.current?.t ?? 0) + (e.key === 'ArrowLeft' ? -1 : 1))
                  }
                }}
                onChange={(e) => player.current?.seek(e.currentTarget.valueAsNumber)}
              />
              {preview && (
                <div
                  className="seek-tip"
                  style={{ left: `clamp(64px, ${preview.fraction * 100}%, calc(100% - 64px))` }}
                >
                  {preview.name} <b>{clock(preview.time)}</b>
                </div>
              )}
            </div>
            <time>{clock(DUR)}</time>
          </div>
          <div className="controls-grid grid items-center">
            <button
              className="now-playing flex items-center"
              aria-label={`Scenes: ${chapter.name}, ${state.chapter + 1} of ${CHAPTERS.length}`}
              onClick={openPicker}
            >
              <span className="chapter-num">
                <b>{pad(state.chapter + 1)}</b>
                <span>/</span>
                {CHAPTERS.length}
              </span>
              <span className="chapter-title">{chapter.name}</span>
            </button>
            <div className="transport flex items-center justify-center">
              <button
                className="icon-button skip"
                onClick={() => player.current?.jump(state.chapter - 1)}
                title="Previous scene (Shift + ←)"
                aria-label="Previous scene"
              >
                <SkipBack fill="currentColor" strokeWidth={1.8} />
              </button>
              <button
                className="primary-play flex items-center justify-center"
                onClick={() => player.current?.toggle()}
                aria-label={state.ended ? 'Replay' : state.playing ? 'Pause' : 'Play'}
                title={state.playing ? 'Pause (Space)' : 'Play (Space)'}
                disabled={!state.ready}
              >
                {state.ended ? (
                  <RotateCcw strokeWidth={2.6} />
                ) : state.playing ? (
                  <Pause fill="currentColor" strokeWidth={1.4} />
                ) : (
                  <Play fill="currentColor" strokeWidth={1.4} className="ml-[3px]" />
                )}
              </button>
              <button
                className="icon-button skip"
                onClick={() => player.current?.jump(state.chapter + 1)}
                title="Next scene (Shift + →)"
                aria-label="Next scene"
              >
                <SkipForward fill="currentColor" strokeWidth={1.8} />
              </button>
            </div>
            <div className="options flex items-center justify-end">
              <button
                className="icon-button restart"
                aria-label="Restart"
                title="Restart (R)"
                onClick={() => player.current?.start(true)}
              >
                <RotateCcw size={21} />
              </button>
              <div className="sound-controls flex items-center">
                <button
                  className="icon-button"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  title="Mute / Unmute (M)"
                  onClick={() => player.current?.setMuted(!muted)}
                >
                  {muted ? (
                    <VolumeX size={23} />
                  ) : state.volume < 0.5 ? (
                    <Volume1 size={23} />
                  ) : (
                    <Volume2 size={23} />
                  )}
                </button>
                <input
                  aria-label="Volume"
                  className="volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  style={{ backgroundSize: `${muted ? 0 : state.volume * 100}% 100%` }}
                  value={muted ? 0 : state.volume}
                  onChange={(e) => player.current?.setVolume(e.target.valueAsNumber)}
                />
              </div>
              <button
                className="icon-button expand"
                onClick={toggleFull}
                aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                title="Fullscreen (F)"
              >
                {fullscreen ? <Minimize size={22} /> : <Maximize size={21} />}
              </button>
            </div>
          </div>
        </section>
      )}
      {picker && <ScenePicker art={picker} active={state.chapter} onClose={closePicker} onChoose={choose} />}
    </main>
  )
}

export default App
