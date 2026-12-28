import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import {
  catalog,
  catalogRegions,
  citiesById,
  CLASSIC_SHOWCASE,
  eraOf,
  matchesQuery,
  regionLabel,
  VIDEO_TYPE_LABEL,
  videoSearchText,
} from '../lib/catalog'
import type { SkateVideo, VideoType } from '../types'
import { VideoCard } from './VideoCard'

interface ArchivePageProps {
  onOpenVideo: (video: SkateVideo) => void
}

export function ArchivePage({ onOpenVideo }: ArchivePageProps) {
  const [cityId, setCityId] = useState('all')
  const [region, setRegion] = useState('all')
  const [type, setType] = useState<'all' | VideoType>('all')
  const [era, setEra] = useState('all')
  const [classicOnly, setClassicOnly] = useState(false)
  const [query, setQuery] = useState('')

  const cityOptions = useMemo(() => {
    if (region === 'all') return catalog.cities
    return catalog.cities.filter((city) => city.region === region)
  }, [region])

  const filtered = useMemo(() => {
    return catalog.videos.filter((video) => {
      const city = citiesById.get(video.cityId)
      if (cityId !== 'all' && video.cityId !== cityId) return false
      if (region !== 'all' && city?.region !== region) return false
      if (type !== 'all' && video.type !== type) return false
      if (era !== 'all' && eraOf(video.year) !== era) return false
      if (classicOnly && !video.isClassic) return false
      if (query.trim() && !matchesQuery(videoSearchText(video, city), query)) return false
      return true
    })
  }, [cityId, region, type, era, classicOnly, query])

  function changeRegion(next: string) {
    setRegion(next)
    if (next !== 'all' && cityId !== 'all') {
      const city = citiesById.get(cityId)
      if (city?.region !== next) setCityId('all')
    }
  }

  return (
    <div className="min-h-[100svh] bg-[#0b0c0e] px-4 pb-16 pt-24 md:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-[11px] tracking-[0.2em] text-[#ff4d00]">GLOBAL ARCHIVE</p>
        <h1 className="mt-2 font-display text-5xl tracking-wide md:text-6xl">滑手影片库</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/60">
          收录 {catalog.videos.length} 部公开可看的滑板影片，覆盖 {catalog.cities.length} 座城市。片名、滑手与品牌保留原文。
        </p>

        <section className="mt-8">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-lg">滑板史必看经典</h2>
            <span className="text-xs text-white/40">横向滑动</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {CLASSIC_SHOWCASE.map((video) => (
              <div key={video.id} className="w-64 shrink-0">
                <VideoCard video={video} cityLabel={citiesById.get(video.cityId)?.name} onOpen={onOpenVideo} />
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8 grid gap-3 border border-white/10 bg-[#121418] p-4 md:grid-cols-3 xl:grid-cols-6">
          <label className="flex items-center gap-2 border border-white/15 px-2 py-2 md:col-span-2">
            <Search size={14} className="text-white/40" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索片名、滑手、品牌、据点、标签"
              className="w-full bg-transparent text-sm outline-none placeholder:text-white/30"
            />
          </label>
          <select value={region} onChange={(event) => changeRegion(event.target.value)} className="border border-white/15 bg-[#0b0c0e] px-2 py-2 text-sm">
            <option value="all">全部地区</option>
            {catalogRegions.map((id) => (
              <option key={id} value={id}>
                {regionLabel(id)}
              </option>
            ))}
          </select>
          <select value={cityId} onChange={(event) => setCityId(event.target.value)} className="border border-white/15 bg-[#0b0c0e] px-2 py-2 text-sm">
            <option value="all">全部城市</option>
            {cityOptions.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name} · {city.nameEn}
              </option>
            ))}
          </select>
          <select value={type} onChange={(event) => setType(event.target.value as 'all' | VideoType)} className="border border-white/15 bg-[#0b0c0e] px-2 py-2 text-sm">
            <option value="all">全部类型</option>
            <option value="full-length">{VIDEO_TYPE_LABEL['full-length']}</option>
            <option value="part">{VIDEO_TYPE_LABEL.part}</option>
            <option value="crew">{VIDEO_TYPE_LABEL.crew}</option>
            <option value="documentary">{VIDEO_TYPE_LABEL.documentary}</option>
          </select>
          <select value={era} onChange={(event) => setEra(event.target.value)} className="border border-white/15 bg-[#0b0c0e] px-2 py-2 text-sm">
            <option value="all">全部年代</option>
            <option value="1980s–90s">1980s–90s</option>
            <option value="2000s">2000s</option>
            <option value="2010s">2010s</option>
            <option value="2020s">2020s</option>
          </select>
          <label className="flex items-center gap-2 text-sm md:col-span-3 xl:col-span-6">
            <input type="checkbox" checked={classicOnly} onChange={(event) => setClassicOnly(event.target.checked)} />
            仅看必看经典
            <span className="text-white/40">当前 {filtered.length} 部</span>
          </label>
        </section>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              cityLabel={citiesById.get(video.cityId)?.name}
              onOpen={onOpenVideo}
            />
          ))}
        </div>
        {filtered.length === 0 && <p className="mt-8 text-sm text-white/50">没有符合筛选条件的影片。</p>}
      </div>
    </div>
  )
}
