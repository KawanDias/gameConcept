import type { FragmentId } from '../data/storyData'

const STORAGE_KEY = 'nosso-pequeno-mundo-progress-v1'

export interface SavedProgress {
  fragments: FragmentId[]
}

export function loadProgress(): SavedProgress {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return { fragments: [] }
    const parsed: unknown = JSON.parse(stored)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'fragments' in parsed &&
      Array.isArray(parsed.fragments)
    ) {
      const fragments = parsed.fragments.filter(
        (value): value is FragmentId => value === 1 || value === 2 || value === 3 || value === 4,
      )
      return { fragments: [...new Set(fragments)] }
    }
    return { fragments: [] }
  } catch (error) {
    console.error('Não foi possível carregar o progresso salvo.', error)
    return { fragments: [] }
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch (error) {
    console.error('Não foi possível salvar o progresso.', error)
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Não foi possível apagar o progresso salvo.', error)
  }
}
