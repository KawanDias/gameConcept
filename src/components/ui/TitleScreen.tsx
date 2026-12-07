import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Heart, Sparkles, Volume2, VolumeX } from 'lucide-react'
import WorldMap from '../world/WorldMap'
import { storyData } from '../../data/storyData'
import { sound } from '../../utils/sound'

interface TitleScreenProps {
  fragments: number[]
  muted: boolean
  onToggleSound: () => void
  onNewGame: () => void
  onContinue: () => void
}

export default function TitleScreen({ fragments, muted, onToggleSound, onNewGame, onContinue }: TitleScreenProps) {
  const hasProgress = fragments.length > 0

  useEffect(() => {
    sound.startMusic('menu')
    return () => sound.stopMusic('menu')
  }, [])

  return (
    <main className="title-screen" onPointerDownCapture={() => sound.resume()}>
      <WorldMap fragments={fragments} onInteract={() => undefined} enabled={false} preview />
      <div className="title-backdrop" />
      <div className="title-starry-sky" aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => (
          <motion.span
            key={index}
            style={{ left: `${(index * 37 + 8) % 96}%`, top: `${(index * 53 + 11) % 90}%` }}
            animate={{ opacity: [0.1, 0.85, 0.1], y: [0, -18, -38], x: [0, index % 2 ? 7 : -7, 0], scale: [0.7, 1.15, 0.7] }}
            transition={{ duration: 3.5 + (index % 4) * 0.7, delay: (index % 7) * 0.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            {index % 3 === 0 ? '✦' : '✧'}
          </motion.span>
        ))}
      </div>
      <button
        className="title-sound-button"
        type="button"
        aria-label={muted ? storyData.ui.soundOn : storyData.ui.soundOff}
        title={muted ? storyData.ui.soundOn : storyData.ui.soundOff}
        onClick={onToggleSound}
      >
        {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
      <motion.section className="title-card" initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }}>
        <motion.div className="title-emblem" animate={{ y: [0, -5, 0] }} transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}>
          <Heart size={20} fill="currentColor" /><Sparkles className="emblem-sparkle" size={12} />
        </motion.div>
        <span className="title-overline">{storyData.world.titleHint}</span>
        <h1>{storyData.title}</h1>
        <p>{storyData.greeting}</p>
        <div className="press-start"><i /> {storyData.world.titlePrompt} <i /></div>
        <div className="title-buttons">
          {hasProgress ? (
            <>
              <button type="button" className="title-start-button" onClick={onContinue}>
                {storyData.ui.continueAdventure}<span>↗</span>
              </button>
              <span className="title-save-status">{fragments.length}/4 {storyData.ui.savedFragments}</span>
              <button type="button" className="title-option-button" onClick={onNewGame}>{storyData.ui.startAdventure}</button>
            </>
          ) : (
            <>
              <button type="button" className="title-start-button" onClick={onNewGame}>
                {storyData.ui.startAdventure}<span>↗</span>
              </button>
              <button type="button" className="title-option-button title-option-disabled" disabled>
                <span>{storyData.ui.continueAdventure}</span><small>{storyData.ui.continueUnavailable}</small>
              </button>
            </>
          )}
        </div>
        <div className="title-controls">
          <span>{storyData.ui.titleKeyboardControls}</span>
          <span>{storyData.ui.titleMobileControls}</span>
          <span>{storyData.ui.titleTouchHint}</span>
        </div>
      </motion.section>
      <div className="title-version">{storyData.ui.footerTagline}</div>
    </main>
  )
}
