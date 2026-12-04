// Helpers of the standard list (matrix §4, §14). Its CSS (list.css) is loaded once by src/ui.
import type { MouseEvent, ReactNode } from 'react'
import { Pill } from './index'
import { Why } from './More'

/** A status that isn't the filter's own, and its reason one click away (matrix §13–14). */
export const Status = ({ label, tone, why }: { label: ReactNode; tone?: 'alert' | 'caution' | 'ok'; why?: ReactNode }) =>
  <><Pill tone={tone}>{label}</Pill>{why && <Why title={<>Why “{label}”</>}>{why}</Why>}</>

/** Row buttons sit inside a clickable row: they act, the row doesn't open. */
export const stop = (f: () => void) => (e: MouseEvent) => { e.stopPropagation(); f() }

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
