import { Frown, HelpCircle, Meh, Smile } from 'lucide-react'
import type { Sentiment } from '../../data/listening'

/** Sentiment, said the same way on every Listening surface (matrix §6): its word, its icon, its tone. */
export const SENT_LABEL: Record<Sentiment, string> = { positive: 'Positive', neutral: 'Neutral', negative: 'Negative', undefined: 'Undefined' }
export const MOOD_ICON = { positive: Smile, neutral: Meh, negative: Frown, undefined: HelpCircle } as const
export const SENT_TONE: Record<Sentiment, 'ok' | 'alert' | undefined> = { positive: 'ok', negative: 'alert', neutral: undefined, undefined: undefined }
export const MOODS: Sentiment[] = ['positive', 'neutral', 'negative', 'undefined']
