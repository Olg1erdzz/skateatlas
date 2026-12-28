export type VideoType = 'full-length' | 'part' | 'crew' | 'scene' | 'documentary'
export type TrickCategory = 'basics' | 'flatground' | 'grinds-slides' | 'transition' | 'switch-nollie'
export type TrickDifficulty = 'beginner' | 'intermediate' | 'advanced'
export type ProgressState = 'unlearned' | 'practicing' | 'mastered'
export type AppTab = 'map' | 'archive' | 'academy'
export type MapBase = 'dark' | 'voyager' | 'satellite'
export type StreetMode = 'street' | 'map3d' | 'satellite'

export interface StreetViewInfo {
  lat: number
  lng: number
  heading: number
  pitch: number
  spotName: string
  streetPhotoUrl: string
}

export interface City {
  id: string
  name: string
  nameEn: string
  country: string
  countryEn: string
  region: string
  lat: number
  lng: number
  famousSpots: string[]
  spotDescription: string
  streetView: StreetViewInfo
}

export interface SkateVideo {
  id: string
  title: string
  skater: string
  brand: string
  year: number
  type: VideoType
  cityId: string
  spot: string
  duration: string
  youtubeId: string
  url: string
  thumbnailUrl: string
  tags: string[]
  isClassic: boolean
  description: string
}

export interface Tutorial {
  id: string
  title: string
  trickEn: string
  category: TrickCategory
  difficulty: TrickDifficulty
  instructor: string
  youtubeId: string
  url: string
  thumbnailUrl: string
  duration: string
  steps: string[]
  commonMistakes: string[]
}

export interface SkateCatalog {
  cities: City[]
  videos: SkateVideo[]
  tutorials: Tutorial[]
}
