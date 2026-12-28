import { useState } from 'react'
import { Play } from 'lucide-react'

interface YoutubePlayerProps {
  youtubeId: string
  title: string
  thumbnailUrl: string
}

export function YoutubePlayer({ youtubeId, title, thumbnailUrl }: YoutubePlayerProps) {
  const [playing, setPlaying] = useState(false)
  const [thumbFailed, setThumbFailed] = useState(false)

  if (playing) {
    return (
      <iframe
        title={title}
        src={`https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1&autoplay=1`}
        className="h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative block h-full w-full overflow-hidden bg-[#0b0c0e] text-left"
      aria-label={`播放 ${title}`}
    >
      {!thumbFailed ? (
        <img
          src={thumbnailUrl}
          alt=""
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          onError={() => setThumbFailed(true)}
        />
      ) : (
        <div className="grid h-full place-items-center bg-[#121418] px-6 text-center text-sm text-white/75">{title}</div>
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/10" />
      <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#ff4d00] text-[#0b0c0e] shadow-[0_0_0_10px_rgba(255,77,0,0.28)] transition group-hover:scale-105">
        <Play size={28} fill="currentColor" className="ml-0.5" />
      </span>
    </button>
  )
}
