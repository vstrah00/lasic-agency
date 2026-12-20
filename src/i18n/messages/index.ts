import type { Locale } from '../config'
import { de } from './de'
import { en, type Messages } from './en'
import { hr } from './hr'

const ALL: Record<Locale, Messages> = { hr, en, de }

/** Site text for a language. Server-side only; pass the pieces client components need as props. */
export const getMessages = (locale: Locale): Messages => ALL[locale]

export type { Messages }
