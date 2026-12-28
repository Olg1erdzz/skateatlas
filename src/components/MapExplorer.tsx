import { useEffect, useMemo, useRef, useState } from 'react'
import { Map, Marker, NavigationControl } from 'maplibre-gl'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { ArrowLeft, ExternalLink, Search, X } from 'lucide-react'
import '../lib/mapWorker'
import { catalog, matchesQuery, videoCountByCity, videosForCity } from '../lib/catalog'
import type { City, MapBase, SkateVideo, StreetMode, VideoType } from '../types'
import { VideoCard } from './VideoCard'

const DARK_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
const VOYAGER_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'

const SATELLITE_STYLE = {
  version: 8 as const,
  sources: {
    satellite: {
      type: 'raster' as const,
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      attribution: 'Esri, Maxar, Earthstar Geographics',
    },
  },
  layers: [{ id: 'satellite', type: 'raster' as const, source: 'satellite' }],
}

const WORLD = { center: [12, 18] as [number, number], zoom: 1.55, pitch: 0, bearing: 0 }

function worldView() {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return { center: [8, 18] as [number, number], zoom: 0.05, pitch: 0, bearing: 0 }
  }
  return WORLD
}

type DrawerFilter = 'all' | VideoType

interface MarkerRecord {
  city: City
  marker: Marker
}

interface MapExplorerProps {
  onOpenVideo: (video: SkateVideo) => void
}

function styleFor(base: MapBase) {
  if (base === 'voyager') return VOYAGER_STYLE
  if (base === 'satellite') return SATELLITE_STYLE
  return DARK_STYLE
}

function rasterTiles(base: MapBase) {
  const path = base === 'voyager' ? 'rastertiles/voyager' : 'dark_all'
  return ['a', 'b', 'c', 'd'].map((host) => `https://${host}.basemaps.cartocdn.com/${path}/{z}/{x}/{y}.png`)
}

function ensureRasterUnderlay(map: MapLibreMap, base: MapBase) {
  if (base === 'satellite' || !map.isStyleLoaded()) return
  if (map.getLayer('raster-underlay')) map.removeLayer('raster-underlay')
  if (map.getSource('raster-underlay')) map.removeSource('raster-underlay')
  map.addSource('raster-underlay', {
    type: 'raster',
    tiles: rasterTiles(base),
    tileSize: 256,
    attribution: '© OpenStreetMap © CARTO',
  })
  const layers = map.getStyle().layers ?? []
  const backgroundIndex = layers.findIndex((layer) => layer.type === 'background')
  const beforeId = layers[backgroundIndex + 1]?.id
  map.addLayer(
    {
      id: 'raster-underlay',
      type: 'raster',
      source: 'raster-underlay',
      paint: { 'raster-opacity': 1 },
    },
    beforeId,
  )
}

function spreadMarkers(map: MapLibreMap, records: MarkerRecord[]) {
  if (map.getZoom() >= 4.6) {
    records.forEach(({ marker }) => marker.setOffset([0, 0]))
    return
  }
  const points = records.map((record) => {
    const point = map.project([record.city.lng, record.city.lat])
    return { record, x: point.x, y: point.y, ox: 0, oy: 0 }
  })
  for (let step = 0; step < 10; step += 1) {
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const a = points[i]
        const b = points[j]
        const dx = b.x + b.ox - (a.x + a.ox)
        const dy = b.y + b.oy - (a.y + a.oy)
        const dist = Math.hypot(dx, dy) || 0.01
        const min = window.innerWidth < 768 ? 46 : 36
        if (dist < min) {
          const push = (min - dist) / 2
          const ux = dx / dist
          const uy = dy / dist
          a.ox -= ux * push
          a.oy -= uy * push
          b.ox += ux * push
          b.oy += uy * push
        }
      }
    }
  }
  points.forEach(({ record, ox, oy }) => record.marker.setOffset([ox, oy]))
}

export function MapExplorer({ onOpenVideo }: MapExplorerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markersRef = useRef<MarkerRecord[]>([])
  const flightRef = useRef(0)
  const moveHandlerRef = useRef<(() => void) | null>(null)
  const styleReady = useRef(false)
  const baseRef = useRef<MapBase>('dark')
  const [base, setBase] = useState<MapBase>('dark')
  const [selected, setSelected] = useState<City | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [streetOpen, setStreetOpen] = useState(false)
  const [streetMode, setStreetMode] = useState<StreetMode>('street')
  const [zoomed, setZoomed] = useState(false)
  const counts = useMemo(() => videoCountByCity(), [])

  useEffect(() => {
    baseRef.current = base
  }, [base])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = new Map({
      container: containerRef.current,
      style: DARK_STYLE,
      center: worldView().center,
      zoom: worldView().zoom,
      pitch: 0,
      bearing: 0,
      maxPitch: 85,
      attributionControl: { compact: true },
    })
    map.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-left')
    mapRef.current = map

    const syncZoomLabel = () => setZoomed(map.getZoom() >= 4.2)
    const relayout = () => spreadMarkers(map, markersRef.current)
    map.on('zoom', syncZoomLabel)
    map.on('moveend', relayout)
    map.on('zoomend', relayout)
    map.on('load', () => {
      ensureRasterUnderlay(map, baseRef.current)
      map.resize()
      if (window.innerWidth < 768) {
        const home = worldView()
        map.jumpTo({ center: home.center, zoom: home.zoom, pitch: 0, bearing: 0 })
      }
      relayout()
    })
    let styleTries = 0
    map.on('error', () => {
      if (map.isStyleLoaded() || styleTries >= 3) return
      styleTries += 1
      window.setTimeout(() => {
        if (!mapRef.current || map.isStyleLoaded()) return
        map.setStyle(styleFor(baseRef.current))
      }, 700 * styleTries)
    })
    const resize = () => map.resize()
    const observer = new ResizeObserver(resize)
    observer.observe(containerRef.current)
    window.addEventListener('resize', resize)
    requestAnimationFrame(resize)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
      markersRef.current.forEach(({ marker }) => marker.remove())
      markersRef.current = []
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const apply = () => {
      markersRef.current.forEach(({ marker }) => marker.remove())
      markersRef.current = catalog.cities.map((city) => {
        const count = counts.get(city.id) ?? 0
        const el = document.createElement('button')
        el.type = 'button'
        el.className = `city-marker${selected?.id === city.id ? ' is-active' : ''}`
        el.setAttribute('aria-label', `${city.name}，${count} 部影片`)
        const size = Math.min(42, 26 + Math.round(Math.log2(count + 1) * 3))
        el.innerHTML = `<span class="badge" style="min-width:${size}px;height:${size}px">${count}</span><span class="label">${city.name}</span>`
        el.addEventListener('click', (event) => {
          event.stopPropagation()
          flyToCity(city)
        })
        return { city, marker: new Marker({ element: el, anchor: 'bottom' }).setLngLat([city.lng, city.lat]).addTo(map) }
      })
      spreadMarkers(map, markersRef.current)
    }
    if (map.isStyleLoaded()) apply()
    else map.once('load', apply)
  }, [counts, selected])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!styleReady.current) {
      styleReady.current = true
      return
    }
    map.setStyle(styleFor(base))
    map.once('style.load', () => {
      ensureRasterUnderlay(map, base)
      map.resize()
      markersRef.current.forEach(({ marker }) => marker.addTo(map))
      spreadMarkers(map, markersRef.current)
    })
  }, [base])

  function clearFlight(map: MapLibreMap) {
    if (moveHandlerRef.current) {
      map.off('moveend', moveHandlerRef.current)
      moveHandlerRef.current = null
    }
  }

  function flyToCity(city: City) {
    const map = mapRef.current
    if (!map) return
    const token = ++flightRef.current
    clearFlight(map)
    setSelected(city)
    setDrawerOpen(true)
    setStreetOpen(false)
    setStreetMode('street')
    map.resize()
    map.flyTo({
      center: [city.lng, city.lat],
      zoom: 11.2,
      pitch: 28,
      bearing: 8,
      duration: 900,
      essential: true,
      padding: drawerPadding(),
    })
    const afterFirst = () => {
      if (flightRef.current !== token) return
      moveHandlerRef.current = null
      map.resize()
      map.flyTo({
        center: [city.streetView.lng, city.streetView.lat],
        zoom: 16.5,
        pitch: 60,
        bearing: 25,
        duration: 2200,
        essential: true,
        padding: drawerPadding(),
      })
      const afterSecond = () => {
        if (flightRef.current !== token) return
        moveHandlerRef.current = null
        map.resize()
        setStreetOpen(true)
      }
      moveHandlerRef.current = afterSecond
      map.once('moveend', afterSecond)
    }
    moveHandlerRef.current = afterFirst
    map.once('moveend', afterFirst)
  }

  function flyHome() {
    const map = mapRef.current
    if (!map) return
    flightRef.current += 1
    clearFlight(map)
    setStreetOpen(false)
    setSelected(null)
    setDrawerOpen(false)
    setBase('dark')
    map.resize()
    const home = worldView()
    map.flyTo({
      center: home.center,
      zoom: home.zoom,
      pitch: 0,
      bearing: 0,
      duration: 1800,
      essential: true,
      padding: { top: 0, bottom: 0, left: 0, right: 0 },
    })
  }

  function drawerPadding() {
    if (window.innerWidth < 768) return { top: 72, bottom: 280, left: 16, right: 16 }
    return { top: 80, bottom: 24, left: 24, right: 440 }
  }

  function changeStreetMode(mode: StreetMode) {
    setStreetMode(mode)
    const map = mapRef.current
    if (!map || !selected) return
    if (mode === 'satellite') setBase('satellite')
    if (mode === 'map3d' || mode === 'street') setBase('dark')
    map.easeTo({
      center: [selected.streetView.lng, selected.streetView.lat],
      zoom: 16.5,
      pitch: mode === 'satellite' ? 0 : 60,
      bearing: mode === 'satellite' ? 0 : 25,
      duration: 800,
      padding: drawerPadding(),
    })
  }

  return (
    <div
      className={`relative h-[100svh] overflow-hidden bg-[#0b0c0e] ${zoomed ? 'map-zoomed' : ''} ${
        drawerOpen ? 'drawer-open' : ''
      }`}
    >
      <div className="absolute inset-0">
        <div ref={containerRef} className="h-full w-full" />
      </div>

      <div className="absolute left-3 top-20 z-20 flex flex-wrap gap-2 md:left-5">
        {(
          [
            ['dark', '暗色地图'],
            ['voyager', '城市路网'],
            ['satellite', '卫星图'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setBase(id)}
            className={`border px-2.5 py-1.5 text-xs ${
              base === id ? 'border-[#c6ff00] bg-[#c6ff00] text-[#0b0c0e]' : 'border-white/20 bg-[#121418]/90 text-white'
            }`}
          >
            {label}
          </button>
        ))}
        {selected && !drawerOpen && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="border border-[#ff4d00] bg-[#121418]/90 px-2.5 py-1.5 text-xs text-[#ff4d00]"
          >
            打开影片列表
          </button>
        )}
      </div>

      {!selected && (
        <div className="pointer-events-none absolute bottom-24 left-3 z-10 hidden max-w-xs border border-white/10 bg-[#0b0c0e]/80 p-3 text-xs text-white/70 md:block">
          <p className="text-[#ff4d00]">世界地图影片检索</p>
          <p className="mt-1">橙色标点上的数字是该城市收录的影片数量。点击城市后，地图会飞入标志性滑板据点。</p>
        </div>
      )}

      {streetOpen && selected && streetMode !== 'map3d' && (
        <StreetCard
          key={`street-${selected.id}`}
          city={selected}
          mode={streetMode}
          drawerOpen={drawerOpen}
          onMode={changeStreetMode}
          onHome={flyHome}
        />
      )}

      {streetOpen && selected && streetMode === 'map3d' && (
        <div className="absolute bottom-4 left-3 z-20 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-2 md:bottom-5 md:left-5">
          <StreetModeButtons mode={streetMode} onMode={changeStreetMode} />
          <button type="button" onClick={flyHome} className="border border-white/20 bg-[#121418] px-3 py-2 text-xs">
            返回世界地图
          </button>
        </div>
      )}

      <CityDrawer
        key={`drawer-${selected?.id ?? 'none'}`}
        city={selected}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onOpenVideo={onOpenVideo}
        onHome={flyHome}
      />
    </div>
  )
}

function StreetModeButtons({ mode, onMode }: { mode: StreetMode; onMode: (mode: StreetMode) => void }) {
  return (
    <div className="flex border border-white/15 bg-[#121418]">
      {(
        [
          ['street', '街景视图'],
          ['map3d', '3D 街道图'],
          ['satellite', '卫星图'],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onMode(id)}
          className={`px-2.5 py-2 text-xs ${mode === id ? 'bg-[#ff4d00] text-[#0b0c0e]' : 'text-white'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function StreetCard({
  city,
  mode,
  drawerOpen,
  onMode,
  onHome,
}: {
  city: City
  mode: StreetMode
  drawerOpen: boolean
  onMode: (mode: StreetMode) => void
  onHome: () => void
}) {
  const [svFailed, setSvFailed] = useState(false)
  const [photoFailed, setPhotoFailed] = useState(false)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const sv = city.streetView
  const embed = `https://maps.google.com/maps?q=${sv.lat},${sv.lng}&layer=c&cbll=${sv.lat},${sv.lng}&cbp=12,${sv.heading},,0,${sv.pitch}&output=svembed`
  const streetLink = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${sv.lat},${sv.lng}&heading=${sv.heading}&pitch=${sv.pitch}`

  return (
    <aside
      className={`absolute left-3 right-3 top-[7.4rem] z-20 w-auto overflow-y-auto border border-white/15 bg-[#121418]/95 shadow-2xl md:bottom-5 md:left-5 md:right-auto md:top-auto md:max-h-[calc(100svh-7.5rem)] md:w-[min(100%-1.5rem,420px)] ${
        drawerOpen ? 'bottom-[calc(48vh+0.5rem)]' : 'bottom-3'
      }`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-3 py-2">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-[#c6ff00]">城市街景视图</p>
          <h2 className="text-lg text-white">
            {city.name} <span className="text-sm text-white/50">{city.nameEn}</span>
          </h2>
          <p className="text-xs text-white/55">{sv.spotName}</p>
        </div>
        <button type="button" onClick={onHome} className="flex items-center gap-1 border border-white/15 px-2 py-1 text-xs">
          <ArrowLeft size={12} />
          返回世界地图
        </button>
      </div>
      <div className="flex flex-wrap gap-2 px-3 py-2">
        <StreetModeButtons mode={mode} onMode={onMode} />
      </div>
      {mode === 'street' && (
        <div className="space-y-2 px-3 pb-3">
          <div
            className="photo-stage relative h-36 overflow-hidden border border-white/10 bg-[#0b0c0e] md:h-52"
            onWheel={(event) => {
              event.preventDefault()
              setScale((value) => Math.min(3, Math.max(1, value + (event.deltaY > 0 ? -0.12 : 0.12))))
            }}
            onPointerDown={(event) => {
              drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }
              event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onPointerMove={(event) => {
              if (!drag.current) return
              setOffset({
                x: drag.current.ox + event.clientX - drag.current.x,
                y: drag.current.oy + event.clientY - drag.current.y,
              })
            }}
            onPointerUp={() => {
              drag.current = null
            }}
          >
            {!photoFailed ? (
              <img
                src={sv.streetPhotoUrl}
                alt={sv.spotName}
                draggable={false}
                className="h-full w-full object-contain"
                style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
                onError={() => setPhotoFailed(true)}
              />
            ) : (
              <p className="grid h-full place-items-center px-4 text-center text-xs text-white/55">
                实景照片暂时无法加载，可改看下方 3D 街道图或卫星图。
              </p>
            )}
            <span className="absolute bottom-2 left-2 bg-black/70 px-1.5 py-0.5 text-[10px]">实景照片 · 拖动 / 滚轮缩放</span>
          </div>
          {!svFailed ? (
            <iframe
              title={`${city.name} 街景`}
              src={embed}
              className="h-28 w-full border border-white/10 bg-black md:h-40"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              onError={() => setSvFailed(true)}
            />
          ) : (
            <p className="border border-[#ff4d00]/40 bg-[#ff4d00]/10 px-2 py-2 text-xs text-[#ffb089]">
              当前网络无法嵌入 Google 街景，已切换为据点实景照片与倾斜街道图。
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="text-[11px] text-white/50 underline" onClick={() => setSvFailed(true)}>
              街景无法显示？改看实景照片
            </button>
            <a
              href={streetLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[#c6ff00] underline"
            >
              在 Google 地图打开街景
              <ExternalLink size={11} />
            </a>
          </div>
        </div>
      )}
      {mode === 'satellite' && (
        <p className="px-3 pb-3 text-xs text-white/60">已切换到卫星影像，并停留在 {sv.spotName} 上空。</p>
      )}
      <div className="border-t border-white/10 px-3 py-3 text-xs text-white/70">
        <p>{city.spotDescription}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {city.famousSpots.map((spot) => (
            <span key={spot} className="border border-white/15 px-1.5 py-0.5 text-[11px] text-[#c6ff00]">
              {spot}
            </span>
          ))}
        </div>
        <p className="mt-2 text-white/40">
          {city.country} · {sv.lat.toFixed(4)}, {sv.lng.toFixed(4)}
        </p>
      </div>
    </aside>
  )
}

function CityDrawer({
  city,
  open,
  onClose,
  onOpenVideo,
  onHome,
}: {
  city: City | null
  open: boolean
  onClose: () => void
  onOpenVideo: (video: SkateVideo) => void
  onHome: () => void
}) {
  const [filter, setFilter] = useState<DrawerFilter>('all')
  const [query, setQuery] = useState('')

  const videos = useMemo(() => {
    if (!city) return []
    return videosForCity(city.id).filter((video) => {
      if (filter === 'full-length' && video.type !== 'full-length') return false
      if (filter === 'part' && video.type !== 'part') return false
      if (filter === 'crew' && video.type !== 'crew') return false
      if (!query.trim()) return true
      return matchesQuery([video.title, video.skater, video.brand, video.spot, video.tags.join(' ')].join(' '), query)
    })
  }, [city, filter, query])

  if (!city) return null

  return (
    <aside
      className={`absolute z-30 flex flex-col border-white/10 bg-[#121418] transition-transform duration-300 ${
        open ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-x-full md:translate-y-0'
      } inset-x-0 bottom-0 h-[48vh] border-t md:bottom-0 md:left-auto md:right-0 md:top-[76px] md:h-auto md:w-[420px] md:border-l md:border-t-0`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-[#ff4d00]">该地区影片</p>
          <h2 className="text-xl">
            {city.name} <span className="text-sm text-white/45">{city.nameEn}</span>
          </h2>
          <p className="text-xs text-white/50">
            {city.country} · {videosForCity(city.id).length} 部
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onHome} className="border border-white/15 px-2 py-1 text-xs md:hidden">
            返回
          </button>
          <button type="button" onClick={onClose} className="border border-white/15 p-2" aria-label="关闭列表">
            <X size={14} />
          </button>
        </div>
      </div>
      <div className="space-y-2 border-b border-white/10 px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['all', '全部'],
              ['full-length', '经典全长'],
              ['part', '个人 Part'],
              ['crew', '街头团队'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-2 py-1 text-xs ${filter === id ? 'bg-[#ff4d00] text-[#0b0c0e]' : 'border border-white/15 text-white/75'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 border border-white/15 px-2 py-2 text-sm">
          <Search size={14} className="text-white/40" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="在本城市检索片名、滑手、据点"
            className="w-full bg-transparent outline-none placeholder:text-white/30"
          />
        </label>
      </div>
      <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-4">
        {videos.length === 0 && <p className="text-sm text-white/50">没有符合条件的影片。</p>}
        {videos.map((video) => (
          <VideoCard key={video.id} video={video} onOpen={onOpenVideo} />
        ))}
      </div>
      <p className="border-t border-white/10 px-4 py-2 text-[11px] text-white/35">
        纪录片会出现在「全部」中，可用影片库按类型筛选。
      </p>
    </aside>
  )
}
