import { useEffect, useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { catalog, matchesQuery, tutorialSearchText } from '../lib/catalog'
import { loadProgress, nextProgress, PROGRESS_LABEL, saveProgress } from '../lib/progress'
import type { ProgressState, TrickCategory, TrickDifficulty, Tutorial } from '../types'

const CATEGORIES: { id: 'all' | TrickCategory; label: string }[] = [
  { id: 'all', label: '全部教学' },
  { id: 'basics', label: '基础入门' },
  { id: 'flatground', label: '平地动作' },
  { id: 'grinds-slides', label: '杆子与台子' },
  { id: 'transition', label: '弧面道具' },
  { id: 'switch-nollie', label: '反脚与进阶' },
]

const DIFFICULTIES: { id: 'all' | TrickDifficulty; label: string }[] = [
  { id: 'all', label: '全部难度' },
  { id: 'beginner', label: '初级' },
  { id: 'intermediate', label: '中级' },
  { id: 'advanced', label: '高级' },
]

const DIFFICULTY_LABEL: Record<TrickDifficulty, string> = {
  beginner: '初级',
  intermediate: '中级',
  advanced: '高级',
}

export function AcademyPage() {
  const [category, setCategory] = useState<'all' | TrickCategory>('all')
  const [difficulty, setDifficulty] = useState<'all' | TrickDifficulty>('all')
  const [query, setQuery] = useState('')
  const [progress, setProgress] = useState<Record<string, ProgressState>>(() => loadProgress())
  const [active, setActive] = useState<Tutorial | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filtered = useMemo(() => {
    return catalog.tutorials.filter((tutorial) => {
      if (category !== 'all' && tutorial.category !== category) return false
      if (difficulty !== 'all' && tutorial.difficulty !== difficulty) return false
      if (query.trim() && !matchesQuery(tutorialSearchText(tutorial), query)) return false
      return true
    })
  }, [category, difficulty, query])

  const mastered = catalog.tutorials.filter((tutorial) => progress[tutorial.id] === 'mastered').length
  const practicing = catalog.tutorials.filter((tutorial) => progress[tutorial.id] === 'practicing').length
  const percent = catalog.tutorials.length === 0 ? 0 : Math.round((mastered / catalog.tutorials.length) * 100)

  function cycle(id: string) {
    setProgress((current) => {
      const next = { ...current, [id]: nextProgress(current[id] ?? 'unlearned') }
      saveProgress(next)
      return next
    })
  }

  return (
    <div className="min-h-[100svh] bg-[#0b0c0e] px-4 pb-16 pt-24 md:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-[11px] tracking-[0.2em] text-[#c6ff00]">TRICK ACADEMY</p>
        <h1 className="mt-2 font-display text-5xl tracking-wide md:text-6xl">滑板教学中心</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/60">
          {catalog.tutorials.length} 堂课，从起步滑行到 Laser Flip。进度保存在本机浏览器。
        </p>

        <div className="mt-6 border border-white/10 bg-[#121418] p-4">
          <div className="flex items-center justify-between text-sm">
            <span>总体掌握进度</span>
            <span className="text-[#c6ff00]">
              {mastered}/{catalog.tutorials.length} 已掌握 · {practicing} 练习中 · {percent}%
            </span>
          </div>
          <div className="mt-3 h-2 bg-white/10">
            <div className="h-full bg-[#c6ff00]" style={{ width: `${percent}%` }} />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={`px-3 py-2 text-sm ${category === item.id ? 'bg-[#ff4d00] text-[#0b0c0e]' : 'border border-white/15'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {DIFFICULTIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDifficulty(item.id)}
              className={`px-3 py-1.5 text-xs ${difficulty === item.id ? 'bg-[#c6ff00] text-[#0b0c0e]' : 'border border-white/15 text-white/75'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="mt-4 flex items-center gap-2 border border-white/15 bg-[#121418] px-3 py-2 text-sm">
          <Search size={14} className="text-white/40" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索动作、课程或讲师"
            className="w-full bg-transparent outline-none placeholder:text-white/30"
          />
          <span className="shrink-0 text-xs text-white/40">{filtered.length} 堂</span>
        </label>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.length === 0 && <p className="text-sm text-white/50">没有符合筛选条件的课程。</p>}
          {filtered.map((tutorial) => {
            const state = progress[tutorial.id] ?? 'unlearned'
            return (
              <article key={tutorial.id} className="border border-white/10 bg-[#121418]">
                <button type="button" onClick={() => setActive(tutorial)} className="block w-full text-left">
                  <div className="relative aspect-video bg-black">
                    <img
                      src={tutorial.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                    <span className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 text-[10px]">{tutorial.duration}</span>
                  </div>
                  <div className="space-y-1 p-3">
                    <p className="text-sm">
                      {tutorial.title} <span className="text-white/45">{tutorial.trickEn}</span>
                    </p>
                    <p className="text-xs text-white/50">
                      {tutorial.instructor} · {DIFFICULTY_LABEL[tutorial.difficulty]}
                    </p>
                  </div>
                </button>
                <div className="flex items-center justify-between border-t border-white/10 px-3 py-2">
                  <span
                    className={`text-xs ${
                      state === 'mastered' ? 'text-[#c6ff00]' : state === 'practicing' ? 'text-[#ff4d00]' : 'text-white/45'
                    }`}
                  >
                    {PROGRESS_LABEL[state]}
                  </span>
                  <button type="button" onClick={() => cycle(tutorial.id)} className="border border-white/15 px-2 py-1 text-xs">
                    更新进度
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>

      {active && (
        <LessonModal
          tutorial={active}
          state={progress[active.id] ?? 'unlearned'}
          onCycle={() => cycle(active.id)}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  )
}

function LessonModal({
  tutorial,
  state,
  onCycle,
  onClose,
}: {
  tutorial: Tutorial
  state: ProgressState
  onCycle: () => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 md:items-center md:p-6">
      <button type="button" className="absolute inset-0" aria-label="关闭课程" onClick={onClose} />
      <div className="relative z-10 max-h-[94vh] w-full max-w-3xl overflow-y-auto border border-white/15 bg-[#121418]">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div>
            <p className="text-[11px] tracking-[0.16em] text-[#c6ff00]">{DIFFICULTY_LABEL[tutorial.difficulty]}</p>
            <h2 className="text-xl">
              {tutorial.title} <span className="text-white/45">{tutorial.trickEn}</span>
            </h2>
          </div>
          <button type="button" onClick={onClose} className="border border-white/15 p-2" aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="aspect-video bg-black">
          <iframe
            title={tutorial.trickEn}
            src={`https://www.youtube-nocookie.com/embed/${tutorial.youtubeId}`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <div className="space-y-4 px-4 py-4 text-sm">
          <p className="text-white/55">
            讲师 {tutorial.instructor} · {tutorial.duration}
          </p>
          <div>
            <h3 className="text-[#ff4d00]">动作分解</h3>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-white/80">
              {tutorial.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="text-[#c6ff00]">常见错误</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-white/80">
              {tutorial.commonMistakes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <button type="button" onClick={onCycle} className="border border-[#c6ff00] px-3 py-2 text-sm text-[#c6ff00]">
            当前进度：{PROGRESS_LABEL[state]} · 点击切换
          </button>
        </div>
      </div>
    </div>
  )
}
