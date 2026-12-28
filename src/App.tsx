import { useEffect, useState } from 'react'
import { AcademyPage } from './components/AcademyPage'
import { ArchivePage } from './components/ArchivePage'
import { Header } from './components/Header'
import { MapExplorer } from './components/MapExplorer'
import { VideoModal } from './components/VideoModal'
import type { AppTab, SkateVideo } from './types'

function tabFromHash(): AppTab {
  const hash = window.location.hash.replace('#', '')
  if (hash === 'archive' || hash === 'academy' || hash === 'map') return hash
  return 'map'
}

export default function App() {
  const [tab, setTab] = useState<AppTab>(() => tabFromHash())
  const [activeVideo, setActiveVideo] = useState<SkateVideo | null>(null)

  useEffect(() => {
    const onHash = () => {
      setTab(tabFromHash())
      setActiveVideo(null)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveVideo(null)
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  function changeTab(next: AppTab) {
    setTab(next)
    window.location.hash = next
  }

  return (
    <div className="min-h-[100svh] bg-[#0b0c0e] text-[#f4f4f5]">
      <div className="grain" />
      <Header tab={tab} onTab={changeTab} overlay={tab === 'map'} />
      {tab === 'map' && <MapExplorer onOpenVideo={setActiveVideo} />}
      {tab === 'archive' && <ArchivePage onOpenVideo={setActiveVideo} />}
      {tab === 'academy' && <AcademyPage />}
      {activeVideo && <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />}
    </div>
  )
}
