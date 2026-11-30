// Juno's media library state. Atlas's `s.publishing.uploads` / `mediaTags` stay where they are for now.
import type { State } from '../../app/state'

export type LibraryState = Record<string, never>
export const initialLibrary = (): LibraryState => ({})

export type LibraryAction = { type: 'library/noop' }
export function reduceLibrary(s: State, _a: LibraryAction): State { return s }
