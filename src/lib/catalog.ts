import catalogJson from '../data/skate_catalog.json'
import type { City, SkateCatalog, SkateVideo, Tutorial, VideoType } from '../types'

export const catalog = catalogJson as SkateCatalog

export const citiesById = new Map(catalog.cities.map((city) => [city.id, city]))

export function videosForCity(cityId: string): SkateVideo[] {
  return catalog.videos.filter((video) => video.cityId === cityId)
}

export function videoCountByCity(): Map<string, number> {
  const counts = new Map<string, number>()
  for (const city of catalog.cities) counts.set(city.id, 0)
  for (const video of catalog.videos) {
    counts.set(video.cityId, (counts.get(video.cityId) ?? 0) + 1)
  }
  return counts
}

export const VIDEO_TYPE_LABEL: Record<VideoType, string> = {
  'full-length': '经典全长',
  part: '个人 Part',
  crew: '街头团队',
  scene: '街头团队',
  documentary: '纪录片',
}

export function isCrewVideo(type: VideoType): boolean {
  return type === 'crew' || type === 'scene'
}

export const REGION_LABEL: Record<string, string> = {
  'north-america': '北美',
  'North America': '北美',
  europe: '欧洲',
  Europe: '欧洲',
  asia: '亚洲',
  Asia: '亚洲',
  'south-america': '南美',
  'South America': '南美',
  oceania: '大洋洲',
  Oceania: '大洋洲',
  africa: '非洲',
  Africa: '非洲',
}

export function regionLabel(region: string): string {
  return REGION_LABEL[region] ?? region
}

export const catalogRegions = [...new Set(catalog.cities.map((city) => city.region))]

export function eraOf(year: number): string {
  if (year < 2000) return '1980s–90s'
  if (year < 2010) return '2000s'
  if (year < 2020) return '2010s'
  return '2020s'
}

export function matchesQuery(haystack: string, query: string): boolean {
  return haystack.toLowerCase().includes(query.trim().toLowerCase())
}

export function videoSearchText(video: SkateVideo, city?: City): string {
  return [
    video.title,
    video.skater,
    video.brand,
    video.spot,
    video.description,
    video.tags.join(' '),
    city?.name ?? '',
    city?.nameEn ?? '',
    city?.country ?? '',
  ].join(' ')
}

export function tutorialSearchText(tutorial: Tutorial): string {
  return [tutorial.title, tutorial.trickEn, tutorial.instructor, tutorial.steps.join(' ')].join(' ')
}

export const CLASSIC_SHOWCASE = catalog.videos.filter((video) => video.isClassic).slice(0, 16)
