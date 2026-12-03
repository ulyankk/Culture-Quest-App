export type Tag = { slug: string; label: string }
export type Rarity = 'common' | 'medium' | 'epic' | 'legendary'
export type Museum = {
  id: string; slug: string; name: string; shortName: string; description: string; address: string
  latitude: number; longitude: number; kind: 'gallery' | 'city' | 'kremlin'; website: string
  accessNote: string; coordinateNote: string; preview: boolean; verifiedAt: string; cardCount: number; coverImageUrl: string | null; tags: Tag[]
}
export type Card = {
  id: string; slug: string; title: string; rarity: Rarity; description: string; rewardNote: string
  imageUrl: string; imageIndex: number; imageAlt: string; rightsNote: string; preview: boolean; status: string
  museumId: string; museumSlug: string; museumName: string; museumKind: Museum['kind']; tags: Tag[]
  acquiredAt: string | null; owned: boolean; previewReward: boolean
}
export type Quest = { id: string; slug: string; title: string; description: string; sortOrder: number; stepCount: number; rewardCardIds: string[] }
export type MuseumDetail = Museum & { sources: { title: string; url: string; checkedAt: string | null; status: string }[]; cards: Card[]; quests: Quest[] }
export type Achievement = { id: string; slug: string; title: string; description: string; requiredCards: number; museumId: string | null; acquiredAt: string | null; previewReward: boolean; progress: number }
export type CollectionData = { items: Card[]; museums: Museum[]; tags: Tag[]; preview: boolean; summary: { owned: number; total: number; achievements: number }; achievements: Achievement[] }
export type QuestStep = { id: string; questId: string; title: string; story: string; question: string; options: { id: string; label: string }[]; sortOrder: number; cardId: string; questTitle: string; questOrder: number; completed: boolean }
export type Visit = { id: string; museumId: string; museumSlug: string; museumName: string; status: 'active' | 'completed'; preview: boolean; steps: QuestStep[]; cards: Card[]; completedSteps: number; totalSteps: number; currentStepId: string | null }
export type AnswerResult = { correct: boolean; message: string; explanation: string | null; questCompleted: boolean; rewardCardIds: string[]; achievementIds: string[]; visit: Visit }
export const RARITIES: Record<Rarity, { label: string; className: string }> = {
  common: { label: 'Обычная', className: 'bg-slate-100 text-slate-700' },
  medium: { label: 'Средняя', className: 'bg-sky-100 text-sky-800' },
  epic: { label: 'Эпическая', className: 'bg-violet-100 text-violet-800' },
  legendary: { label: 'Легендарная', className: 'bg-amber-100 text-amber-900' },
}
