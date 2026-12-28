import { useState } from 'react'
import { VIDEO_TYPE_LABEL } from '../lib/catalog'
import type { SkateVideo } from '../types'

interface VideoCardProps {
  video: SkateVideo
  cityLabel?: string
  onOpen: (video: SkateVideo) => void
}

export function VideoCard({ video, cityLabel, onOpen }: VideoCardProps) {
  const [thumbFailed, setThumbFailed] = useState(false)

  return (
    <button
      type="button"
      onClick={() => onOpen(video)}
      className="group w-full border border-white/10 bg-[#0b0c0e] text-left hover:border-[#ff4d00]"
    >
      <div className="relative aspect-video overflow-hidden bg-black">
        {!thumbFailed ? (
          <img
            src={video.thumbnailUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover opacity-90 transition group-hover:scale-[1.03]"
            onError={() => setThumbFailed(true)}
          />
        ) : (
          <div className="grid h-full place-items-center px-3 text-center text-xs text-white/45">{video.title}</div>
        )}
        <span className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 text-[10px] text-white">
          {video.duration}
        </span>
        {video.isClassic && (
          <span className="absolute left-2 top-2 bg-[#c6ff00] px-1.5 py-0.5 text-[10px] font-semibold text-[#0b0c0e]">
            经典
          </span>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="line-clamp-2 text-sm text-[#f4f4f5]">{video.title}</p>
        <p className="text-xs text-white/55">
          {video.skater} · {video.brand} · {video.year}
        </p>
        <p className="text-[11px] text-[#ff4d00]">
          {VIDEO_TYPE_LABEL[video.type]}
          {cityLabel ? ` · ${cityLabel}` : ''} · {video.spot}
        </p>
      </div>
    </button>
  )
}
