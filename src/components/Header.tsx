import { Globe2, GraduationCap, Clapperboard } from 'lucide-react'
import type { AppTab } from '../types'

const TABS: { id: AppTab; label: string; icon: typeof Globe2 }[] = [
  { id: 'map', label: '世界地图', icon: Globe2 },
  { id: 'archive', label: '影片库', icon: Clapperboard },
  { id: 'academy', label: '教学中心', icon: GraduationCap },
]

interface HeaderProps {
  tab: AppTab
  onTab: (tab: AppTab) => void
  overlay?: boolean
}

export function Header({ tab, onTab, overlay = false }: HeaderProps) {
  return (
    <header
      className={`z-50 flex items-center justify-between gap-3 px-4 py-3 md:px-6 ${
        overlay
          ? 'absolute inset-x-0 top-0 bg-gradient-to-b from-[#0b0c0e]/95 to-transparent'
          : 'sticky top-0 border-b border-white/10 bg-[#0b0c0e]/95 backdrop-blur'
      }`}
    >
      <div className="min-w-0">
        <p className="font-display text-3xl leading-none tracking-wide text-[#f4f4f5] md:text-4xl">
          SKATEATLAS
        </p>
        <p className="mt-1 text-[11px] tracking-[0.22em] text-[#c6ff00]">滑板世界图鉴</p>
      </div>
      <nav className="flex items-center gap-1 border border-white/15 bg-[#121418]/90 p-1">
        {TABS.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTab(item.id)}
              aria-label={item.label}
              className={`flex items-center gap-1.5 px-2.5 py-2 text-xs md:px-3 md:text-sm ${
                active ? 'bg-[#ff4d00] text-[#0b0c0e]' : 'text-[#f4f4f5] hover:bg-white/5'
              }`}
            >
              <Icon size={15} />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          )
        })}
      </nav>
    </header>
  )
}
