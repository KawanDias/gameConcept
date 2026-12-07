type SoundName = 'step' | 'click' | 'collect' | 'win'
type MusicTrack = 'menu' | 'world'

const musicPatterns: Record<MusicTrack, { melody: number[]; bass: number[] }> = {
  menu: {
    melody: [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 72],
    bass: [48, 53, 50, 55],
  },
  world: {
    melody: [67, 71, 74, 79, 74, 71, 69, 72, 76, 72, 69, 67, 71, 74, 76, 72],
    bass: [43, 48, 45, 50],
  },
}

class SoundManager {
  private context: AudioContext | null = null
  private muted = false
  private musicTrack: MusicTrack | null = null
  private activeTrack: MusicTrack | null = null
  private musicSource: AudioBufferSourceNode | null = null
  private musicGain: GainNode | null = null
  private readonly musicBuffers = new Map<MusicTrack, AudioBuffer>()

  get isMuted(): boolean {
    return this.muted
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    const context = this.context
    if (!context) return

    if (muted) {
      this.musicGain?.gain.setTargetAtTime(0.0001, context.currentTime, 0.06)
      return
    }

    this.resume()
    if (this.musicTrack && !this.musicSource) this.startMusic(this.musicTrack)
    this.musicGain?.gain.setTargetAtTime(0.07, context.currentTime, 0.06)
  }

  resume(): void {
    const context = this.getContext()
    if (context?.state === 'suspended') void context.resume()
  }

  startMusic(track: MusicTrack): void {
    this.musicTrack = track
    if (this.activeTrack === track && this.musicSource) return
    this.stopMusicSource()
    if (this.muted) return

    const context = this.getContext()
    if (!context) return
    const source = context.createBufferSource()
    source.buffer = this.getMusicBuffer(context, track)
    source.loop = true
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, context.currentTime)
    gain.gain.linearRampToValueAtTime(0.07, context.currentTime + 0.8)
    source.connect(gain)
    gain.connect(context.destination)
    source.start()
    this.musicSource = source
    this.musicGain = gain
    this.activeTrack = track
  }

  stopMusic(track?: MusicTrack): void {
    if (track && this.musicTrack !== track) return
    this.musicTrack = null
    this.stopMusicSource()
  }

  play(name: SoundName): void {
    if (this.muted) return

    const context = this.getContext()
    if (!context) return
    if (context.state === 'suspended') void context.resume()
    const now = context.currentTime
    const notes: Record<SoundName, number[]> = {
      step: [185],
      click: [520],
      collect: [660, 880],
      win: [523, 659, 784, 1047],
    }

    notes[name].forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const start = now + index * 0.11
      oscillator.type = 'triangle'
      oscillator.frequency.setValueAtTime(frequency, start)
      gain.gain.setValueAtTime(0.0001, start)
      const peak = name === 'step' ? 0.025 : 0.12
      const duration = name === 'step' ? 0.07 : 0.18
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start)
      oscillator.stop(start + duration + 0.02)
    })
  }

  private getContext(): AudioContext | null {
    if (this.context) return this.context
    const AudioContextConstructor = window.AudioContext
    if (!AudioContextConstructor) return null
    this.context = new AudioContextConstructor()
    return this.context
  }

  private getMusicBuffer(context: AudioContext, track: MusicTrack): AudioBuffer {
    const cached = this.musicBuffers.get(track)
    if (cached) return cached

    const pattern = musicPatterns[track]
    const beatLength = 0.46
    const sampleRate = context.sampleRate
    const sampleCount = Math.ceil(sampleRate * beatLength * pattern.melody.length)
    const buffer = context.createBuffer(1, sampleCount, sampleRate)
    const samples = buffer.getChannelData(0)
    const frequencyForMidi = (note: number) => 440 * 2 ** ((note - 69) / 12)

    for (let index = 0; index < samples.length; index += 1) {
      const time = index / sampleRate
      const beat = Math.floor(time / beatLength)
      const beatTime = time % beatLength
      const note = pattern.melody[beat % pattern.melody.length]
      const chord = pattern.bass[Math.floor(beat / 4) % pattern.bass.length]
      const noteFrequency = frequencyForMidi(note)
      const chordFrequency = frequencyForMidi(chord)
      const noteEnvelope = Math.min(1, beatTime / 0.035, (beatLength - beatTime) / 0.09)
      const chordTime = time % (beatLength * 4)
      const chordEnvelope = Math.min(1, chordTime / 0.18, (beatLength * 4 - chordTime) / 0.18)
      const melody = (Math.sin(2 * Math.PI * noteFrequency * time) * 0.13
        + Math.sin(4 * Math.PI * noteFrequency * time) * 0.018) * Math.max(0, noteEnvelope)
      const harmony = Math.sin(2 * Math.PI * chordFrequency * time) * 0.045 * Math.max(0, chordEnvelope)
      samples[index] = melody + harmony
    }

    this.musicBuffers.set(track, buffer)
    return buffer
  }

  private stopMusicSource(): void {
    if (this.musicSource) {
      this.musicSource.stop()
      this.musicSource.disconnect()
    }
    this.musicGain?.disconnect()
    this.musicSource = null
    this.musicGain = null
    this.activeTrack = null
  }
}

export const sound = new SoundManager()
