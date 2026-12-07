import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookHeart, CalendarDays, Heart, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import WorldMap from './components/world/WorldMap'
import StoryDialog from './components/StoryDialog'
import SlidingPuzzle from './components/minigames/SlidingPuzzle'
import ConstellationGame from './components/minigames/ConstellationGame'
import CatchGame from './components/minigames/CatchGame'
import CabinInterior from './components/world/CabinInterior'
import TitleScreen from './components/ui/TitleScreen'
import { places, storyData, type FragmentId, type PoiId, type StoryPlace } from './data/storyData'
import { clearProgress, loadProgress, saveProgress } from './utils/storage'
import { sound } from './utils/sound'

type ModalState =
  | { type: 'place'; id: PoiId }
  | { type: 'reward'; id: PoiId }
  | { type: 'chest' }
  | { type: 'cabin' }
  | { type: 'diary' }
  | { type: 'reset' }
  | null

const fragmentIds: FragmentId[] = [1, 2, 3, 4]

function GameModal({ children, title, subtitle, icon, onClose, wide = false }: {
  children: React.ReactNode
  title: string
  subtitle: string
  icon: string
  onClose: () => void
  wide?: boolean
}) {
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <motion.section className={`game-modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ type: 'spring', damping: 24, stiffness: 280 }}>
        <header className="modal-header">
          <div className="modal-emblem">{icon}</div>
          <div className="modal-heading"><span className="eyebrow">{subtitle}</span><h2>{title}</h2></div>
          <button className="icon-button modal-close" type="button" aria-label={storyData.ui.close} onClick={onClose}><X size={19} /></button>
        </header>
        <div className="modal-content">{children}</div>
      </motion.section>
    </motion.div>
  )
}

function RewardCard({ place, onClose }: { place: StoryPlace; onClose: () => void }) {
  return (
    <div className="reward-card">
      <motion.div className="reward-stamp" initial={{ scale: 0.4, rotate: -22 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }}>✦</motion.div>
      <span className="eyebrow">{storyData.ui.fragmentLabel.toUpperCase()} {String(place.fragment).padStart(2, '0')} · {storyData.ui.collectedMemory}</span>
      <h3>{place.rewardTitle}</h3>
      <p>{place.rewardMessage}</p>
      <div className="reward-fragment"><span>✦</span> {storyData.ui.fragmentLabel} {place.fragment} {storyData.ui.of} 4 <span>✦</span></div>
      <button className="button button-gold" type="button" onClick={onClose}>{storyData.ui.continue} <span>↗</span></button>
    </div>
  )
}

function Confetti() {
  return <div className="confetti-layer" aria-hidden="true">{Array.from({ length: 34 }, (_, index) => <i key={index} style={{ left: `${(index * 37) % 100}%`, animationDelay: `${(index % 9) * 0.16}s`, backgroundColor: ['#f6d67a', '#f08caa', '#b69cf5', '#88d5c1'][index % 4] }} />)}</div>
}

function Diary({ fragments, onRead }: { fragments: FragmentId[]; onRead: (id: PoiId) => void }) {
  const unlocked = places.filter((place) => fragments.includes(place.fragment))
  return (
    <div className="diary-content">
      <div className="diary-intro"><BookHeart size={19} /><p>{unlocked.length ? storyData.diary.intro : storyData.diary.empty}</p></div>
      {unlocked.map((place) => (
        <article className="diary-entry" key={place.id}>
          <div className="diary-entry-icon">{place.icon}</div>
          <div className="diary-entry-copy"><span>{storyData.ui.fragmentLabel.toUpperCase()} {String(place.fragment).padStart(2, '0')}</span><h3>{place.rewardTitle}</h3><p>{place.rewardMessage}</p></div>
          <button className="diary-read" type="button" onClick={() => onRead(place.id)} aria-label={`${storyData.diary.replay}: ${place.name}`}>↗</button>
        </article>
      ))}
    </div>
  )
}

export default function App() {
  const [fragments, setFragments] = useState<FragmentId[]>(() => loadProgress().fragments)
  const [modal, setModal] = useState<ModalState>(null)
  const [muted, setMuted] = useState(false)
  const [started, setStarted] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | null>(null)
  const place = modal?.type === 'place' || modal?.type === 'reward' ? places.find((entry) => entry.id === modal.id) : undefined

  useEffect(() => saveProgress({ fragments }), [fragments])
  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current) }, [])

  const interact = useCallback((id: PoiId | 'chest' | 'cabin') => {
    sound.play('click')
    if (id === 'chest') {
      setModal({ type: 'chest' })
      return
    }
    if (id === 'cabin') {
      setModal({ type: 'cabin' })
      return
    }
    const selected = places.find((entry) => entry.id === id)
    if (selected && fragments.includes(selected.fragment)) setModal({ type: 'reward', id })
    else setModal({ type: 'place', id })
  }, [fragments])

  const collect = (id: PoiId) => {
    const selected = places.find((entry) => entry.id === id)
    if (!selected) return
    if (!fragments.includes(selected.fragment)) {
      setFragments((current) => [...current, selected.fragment].sort())
      sound.play('collect')
      setToast(storyData.ui.fragmentStored.replace('{number}', String(selected.fragment)))
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      toastTimer.current = window.setTimeout(() => setToast(''), 2600)
    }
    setModal({ type: 'reward', id })
  }

  const toggleSound = () => {
    const next = !muted
    setMuted(next)
    sound.setMuted(next)
    if (!next) sound.play('click')
  }

  const reset = () => {
    clearProgress()
    setFragments([])
    setModal(null)
    setToast('')
  }

  const openDiaryEntry = (id: PoiId) => setModal({ type: 'reward', id })
  const finished = fragments.length === 4

  useEffect(() => {
    if (modal?.type !== 'chest' || !finished) return
    sound.stopMusic('world')
    sound.play('win')
    return () => sound.startMusic('world')
  }, [modal, finished])

  const beginNewGame = () => {
    clearProgress()
    setFragments([])
    setModal(null)
    setToast('')
    sound.play('click')
    setStarted(true)
    sound.startMusic('world')
  }

  const continueAdventure = () => {
    sound.play('click')
    setStarted(true)
    sound.startMusic('world')
  }

  if (!started) return <TitleScreen fragments={fragments} muted={muted} onToggleSound={toggleSound} onNewGame={beginNewGame} onContinue={continueAdventure} />

  return (
    <main className="app-shell">
      <header className="game-header">
        <a className="brand" href="#" onClick={(event) => event.preventDefault()} aria-label={storyData.title}>
          <span className="brand-mark"><Heart size={17} fill="currentColor" /></span>
          <span className="brand-name">{storyData.world.brandName}<span>{storyData.world.brandHighlight}</span><i>™</i></span>
        </a>
        <div className="header-center"><span className="header-save-dot" /> {storyData.ui.progressSaved}</div>
        <div className="header-actions">
          <div className="fragment-counter" aria-label={`${fragments.length} de 4 fragmentos encontrados`}>
            {fragmentIds.map((id) => <span className={`fragment-gem ${fragments.includes(id) ? 'gem-collected' : ''}`} key={id} title={`Fragmento ${id}`}>✦</span>)}
            <span className="fragment-count" aria-label={`${fragments.length} ${storyData.ui.fragmentsFound}`}>{fragments.length}<i>/4</i></span>
          </div>
          <span className="header-divider" />
          <button className="icon-button" type="button" aria-label={muted ? storyData.ui.soundOn : storyData.ui.soundOff} title={muted ? storyData.ui.soundOn : storyData.ui.soundOff} onClick={toggleSound}>{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
          <button className="icon-button" type="button" aria-label={storyData.diary.title} title={storyData.diary.title} onClick={() => setModal({ type: 'diary' })}><BookHeart size={17} /></button>
          <button className="icon-button reset-button" type="button" aria-label={storyData.ui.reset} title={storyData.ui.reset} onClick={() => setModal({ type: 'reset' })}><RotateCcw size={16} /></button>
        </div>
      </header>

      <div className="game-main">
        <WorldMap fragments={fragments} onInteract={interact} enabled={modal === null} />
      </div>
      <footer className="game-footer"><span>{storyData.ui.madeWithLove} <Heart size={11} fill="currentColor" /> {storyData.ui.forYou}</span><span>{storyData.ui.footerTagline}</span></footer>

      <AnimatePresence>
        {modal?.type === 'place' && place && (
          <GameModal title={place.name} subtitle={place.subtitle} icon={place.icon} onClose={() => setModal(null)} wide={place.id === 'garden' || place.id === 'arcade'}>
            {place.id === 'origin' && <StoryDialog place={place} onComplete={() => collect(place.id)} />}
            {place.id === 'garden' && <SlidingPuzzle onComplete={() => collect(place.id)} />}
            {place.id === 'constellation' && <ConstellationGame onComplete={() => collect(place.id)} />}
            {place.id === 'arcade' && <CatchGame onComplete={() => collect(place.id)} />}
          </GameModal>
        )}
        {modal?.type === 'reward' && place && (
          <GameModal title={place.name} subtitle={storyData.ui.cardForYou} icon={place.icon} onClose={() => setModal(null)}>
            <RewardCard place={place} onClose={() => setModal(null)} />
          </GameModal>
        )}
        {modal?.type === 'chest' && (
          <GameModal title={storyData.chest.name} subtitle={finished ? storyData.ui.memoriesGathered : storyData.ui.secretWaiting} icon={finished ? '🎁' : '🗝️'} onClose={() => setModal(null)} wide={finished}>
            {finished ? (
              <div className="final-reveal">
                <Confetti />
                <motion.div className="final-gift" initial={{ scale: 0.5, y: 18 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', delay: 0.15 }}>🎁</motion.div>
                <span className="eyebrow">{storyData.ui.giftUnlocked} · 4/4</span>
                <h3>{storyData.chest.finalTitle}</h3>
                <p className="final-letter">{storyData.chest.finalLetter}</p>
                <motion.div className="final-love" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', delay: 0.3 }}>TE AMO</motion.div>
                <div className="final-date"><CalendarDays size={15} strokeWidth={1.7} /> {storyData.chest.date}</div>
                <p className="final-signoff">{storyData.chest.completedTitle} <Heart size={14} fill="currentColor" /></p>
                <div className="final-video">
                  <iframe
                    src={storyData.chest.musicVideoUrl}
                    title={storyData.chest.musicVideoTitle}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              </div>
            ) : (
              <div className="locked-chest"><div className="locked-illustration"><span>✦</span><b>🔒</b><i>✧</i></div><span className="eyebrow">{storyData.ui.fragments.toUpperCase()} {storyData.ui.lockedFoundLabel}</span><div className="locked-count">{fragments.length}<i> / 4 {storyData.ui.fragmentsCollected}</i></div><h3>{storyData.chest.lockedTitle}</h3><p>{storyData.chest.lockedMessage}</p><p className="chest-hint">{storyData.ui.chestHint.replace('{number}', String(4 - fragments.length))}</p><div className="fragment-progress">{fragmentIds.map((id) => <span key={id} className={fragments.includes(id) ? 'progress-on' : ''}>{fragments.includes(id) ? '✦' : '·'}</span>)}</div></div>
            )}
          </GameModal>
        )}
        {modal?.type === 'cabin' && <CabinInterior onClose={() => setModal(null)} />}
        {modal?.type === 'diary' && (
          <GameModal title={storyData.diary.title} subtitle={storyData.ui.fragmentProgress.replace('{current}', String(fragments.length))} icon="📖" onClose={() => setModal(null)} wide>
            <Diary fragments={fragments} onRead={openDiaryEntry} />
          </GameModal>
        )}
        {modal?.type === 'reset' && (
          <GameModal title={storyData.ui.resetConfirmTitle} subtitle={storyData.ui.resetConfirmSubtitle} icon="↻" onClose={() => setModal(null)}>
            <div className="reset-confirm"><p>{storyData.ui.resetConfirm}</p><div><button className="button button-quiet" type="button" onClick={() => setModal(null)}>{storyData.ui.resetCancel}</button><button className="button button-danger" type="button" onClick={reset}>{storyData.ui.resetAccept}</button></div></div>
          </GameModal>
        )}
      </AnimatePresence>
      <AnimatePresence>{toast && <motion.div className="toast-message" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>✦ {toast}</motion.div>}</AnimatePresence>
    </main>
  )
}
