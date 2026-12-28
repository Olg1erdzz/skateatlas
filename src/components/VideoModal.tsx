import { ExternalLink, X } from 'lucide-react'
import { VIDEO_TYPE_LABEL, citiesById } from '../lib/catalog'
import type { SkateVideo } from '../types'

interface VideoModalProps {
  video: SkateVideo
  onClose: () => void
}

export function VideoModal({ video, onClose }: VideoModalProps) {
  const city = citiesById.get(video.cityId)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 md:items-center md:p-6">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="关闭影片" onClick={onClose} />
      <div className="relative z-10 flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden border border-white/15 bg-[#121418]">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div>
            <p className="text-[11px] tracking-[0.18em] text-[#ff4d00]">
              {VIDEO_TYPE_LABEL[video.type]} · {video.year}
            </p>
            <h2 className="mt-1 text-xl font-medium text-[#f4f4f5]">{video.title}</h2>
          </div>
          <button type="button" onClick={onClose} className="border border-white/15 p-2 hover:bg-white/5" aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="aspect-video bg-black">
          <iframe
            title={video.title}
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <div className="space-y-3 overflow-y-auto px-4 py-4 text-sm text-white/80">
          <p>{video.description}</p>
          <dl className="grid grid-cols-2 gap-3 text-xs md:grid-cols-4">
            <div>
              <dt className="text-white/45">滑手 / 队伍</dt>
              <dd className="mt-1 text-[#f4f4f5]">{video.skater}</dd>
            </div>
            <div>
              <dt className="text-white/45">品牌</dt>
              <dd className="mt-1 text-[#f4f4f5]">{video.brand}</dd>
            </div>
            <div>
              <dt className="text-white/45">拍摄地点</dt>
              <dd className="mt-1 text-[#f4f4f5]">
                {video.spot}
                {city ? ` · ${city.name}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-white/45">时长</dt>
              <dd className="mt-1 text-[#f4f4f5]">{video.duration}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            {video.isClassic && (
              <span className="bg-[#c6ff00] px-2 py-1 text-[11px] font-semibold text-[#0b0c0e]">经典</span>
            )}
            {video.tags.map((tag) => (
              <span key={tag} className="border border-white/15 px-2 py-1 text-[11px] text-white/70">
                {tag}
              </span>
            ))}
          </div>
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 border border-[#ff4d00] px-3 py-2 text-sm text-[#ff4d00] hover:bg-[#ff4d00] hover:text-[#0b0c0e]"
          >
            在 YouTube 打开原片
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  )
}
