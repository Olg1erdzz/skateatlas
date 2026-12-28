import type { ProgressState } from '../types'

const STORAGE_KEY = 'skateatlas-trick-progress'

export const PROGRESS_LABEL: Record<ProgressState, string> = {
  unlearned: '未学习',
  practicing: '练习中',
  mastered: '已掌握',
}

export function loadProgress(): Record<string, ProgressState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ProgressState>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveProgress(progress: Record<string, ProgressState>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
}

export function nextProgress(current: ProgressState): ProgressState {
  if (current === 'unlearned') return 'practicing'
  if (current === 'practicing') return 'mastered'
  return 'unlearned'
}
