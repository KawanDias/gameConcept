import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Heart, X } from 'lucide-react'
import { storyData } from '../../data/storyData'
import { resolvePublicAsset } from '../../utils/assets'

interface CabinInteriorProps {
  onClose: () => void
}

type CabinPhoto = (typeof storyData.cabin.photos)[number]

export default function CabinInterior({ onClose }: CabinInteriorProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<CabinPhoto | null>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (selectedPhoto) setSelectedPhoto(null)
      else onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, selectedPhoto])

  return (
    <motion.main
      className="cabin-interior-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cabin-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="cabin-room-art" aria-hidden="true">
        <div className="cabin-room-wall" />
        <div className="cabin-ceiling" />
        <div className="cabin-sidewall cabin-sidewall-left" />
        <div className="cabin-sidewall cabin-sidewall-right" />
        <div className="cabin-room-window"><i /><i /><i /><i /></div>
        <div className="cabin-floor" />
        <div className="cabin-rug" />
        <div className="cabin-dresser"><i /><i /><b /></div>
        <div className="cabin-lantern"><i /></div>
      </div>

      <header className="cabin-interior-header">
        <button className="cabin-exit-button" type="button" onClick={onClose}>
          <ArrowLeft size={17} /> {storyData.cabin.exitLabel}
        </button>
        <div className="cabin-interior-title">
          <span>{storyData.cabin.subtitle}</span>
          <h1 id="cabin-title">{storyData.cabin.name}</h1>
        </div>
        <Heart className="cabin-title-heart" size={19} fill="currentColor" />
      </header>

      <section className="cabin-gallery" aria-label={storyData.cabin.hint}>
        {storyData.cabin.photos.map((photo) => (
          <button
            className="cabin-picture-frame"
            type="button"
            key={photo.src}
            aria-label={storyData.cabin.openPhotoLabel.replace('{title}', photo.title)}
            onClick={() => setSelectedPhoto(photo)}
          >
            <span className="cabin-frame-image"><img src={resolvePublicAsset(photo.src)} alt={photo.alt} /></span>
            <span className="cabin-frame-title">{photo.title}</span>
          </button>
        ))}
      </section>

      <p className="cabin-interior-hint">{storyData.cabin.hint}</p>

      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            className="cabin-photo-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedPhoto(null)
            }}
          >
            <motion.figure
              className="cabin-photo-card"
              role="dialog"
              aria-modal="true"
              aria-label={selectedPhoto.title}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            >
              <button
                className="cabin-photo-close"
                type="button"
                aria-label={storyData.ui.close}
                onClick={() => setSelectedPhoto(null)}
              >
                <X size={19} />
              </button>
              <img src={resolvePublicAsset(selectedPhoto.src)} alt={selectedPhoto.alt} />
              <figcaption>
                <span>{selectedPhoto.title}</span>
                <p>{selectedPhoto.caption}</p>
              </figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  )
}
