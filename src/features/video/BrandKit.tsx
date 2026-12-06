import type { ReactNode } from 'react'
import { useStore } from '../../app/store'
import { MUSIC, TEMPLATES, mediaUrl, type BrandKit as Kit } from '../../data/video'
import { Field, RadioCards, SectionHead, Seg, Switch } from '../../ui'
import { LANG_LABEL, SWATCH, type Captions, type Lang, type Swatch } from './model'
import { CaptionText } from './parts'

const SAMPLE = { s: 0, e: 2, words: [{ text: 'Free', s: 0, e: 0.4, key: true }, { text: 'repairs', s: 0.4, e: 0.9, key: true }, { text: 'forever', s: 0.9, e: 1.4, key: false }] }

/** The options and labels the brand kit and one clip share, so both read the same. */
export const PER_LINE = ['1', '2', '3', '4', '6'].map(v => ({ value: v, label: v }))
export const MUSIC_OPTIONS = [{ value: 'none', label: 'None' }, ...MUSIC.map(m => ({ value: m.id, label: m.label.split(' · ')[0] }))]
export const LABEL = {
  emoji: 'Emoji after key words', logo: 'Logo in the corner', progress: 'Progress bar',
  intro: 'Hook card for the first 2 seconds', outro: 'End card',
}

/**
 * A labelled group of controls that have no single input to point a label at (a Seg, swatches): the `Field` look
 * (`.field`, label above) with the label naming the group.
 */
export function Group({ id, label, children }: { id: string; label: ReactNode; children: ReactNode }) {
  return <div className="field" role="group" aria-labelledby={id}><span className="label" id={id}>{label}</span>{children}</div>
}

/** A still of a caption style on a dark frame. */
export function CaptionSample({ c, label }: { c: Captions; label: string }) {
  return <span className="cap-sample" role="img" aria-label={label}><CaptionText c={{ ...c, y: 38, size: 15 }} line={SAMPLE} active={1} /></span>
}

/** Pick a caption template by seeing it (matrix §18: `RadioCards`). */
export function TemplatePicker({ value, captions, onChange, name }: { value: Captions['template']; captions: Captions; onChange: (t: Captions['template']) => void; name: string }) {
  return (
    <div className="vd-tpl">
      <RadioCards name={name} label="Caption style" value={value} onChange={onChange} options={TEMPLATES.map(t => ({
        value: t.id, label: t.label, desc: t.note,
        media: <CaptionSample c={{ ...captions, template: t.id, upper: t.id === 'pop' || captions.upper }} label={`${t.label} captions`} />,
      }))} />
    </div>
  )
}

export function SwatchPicker({ value, onChange, name }: { value: Swatch; onChange: (s: Swatch) => void; name: string }) {
  return (
    <div className="swatches" role="radiogroup" aria-label="Highlight colour">
      {(Object.keys(SWATCH) as Swatch[]).map(k => (
        <label key={k} className="swatch" title={k[0].toUpperCase() + k.slice(1)}>
          <input type="radio" name={name} checked={value === k} onChange={() => onChange(k)} aria-label={k[0].toUpperCase() + k.slice(1)} />
          <span style={{ background: SWATCH[k] }} aria-hidden />
        </label>
      ))}
    </div>
  )
}

const PREVIEW_LINE = { s: 0, e: 2, words: [{ text: 'It', s: 0, e: 0.2, key: false }, { text: 'tore', s: 0.2, e: 0.5, key: true }, { text: 'after', s: 0.5, e: 0.8, key: false }, { text: '3', s: 0.8, e: 1, key: true }, { text: 'years', s: 1, e: 1.4, key: false }] }

/** A clip as the kit makes it: a still of a real video with the caption style, the logo and the progress bar. */
export function KitPreview() {
  const { s } = useStore()
  const kit = s.video.kit
  const src = s.video.sources.find(x => x.status === 'ready' && x.kind !== 'upload')
  const words = { ...PREVIEW_LINE, words: PREVIEW_LINE.words.slice(0, Math.max(kit.captions.perLine, 2)) }
  return (
    <span className="kit-preview" role="img" aria-label="A clip with your brand kit">
      {src && <img src={mediaUrl(`${src.media}/poster.jpg`)} alt="" />}
      <CaptionText c={kit.captions} line={words} active={1} />
      {kit.brand.logo && <svg className="frame-logo" viewBox="0 0 90 20" aria-hidden><text x="0" y="15" fontSize="15" fontWeight="700" fill="currentColor">fernway</text></svg>}
      {kit.brand.progress && <span className="frame-progress" />}
    </span>
  )
}

export default function BrandKit() {
  const { s, d } = useStore()
  const kit = s.video.kit
  const set = (patch: Partial<Kit>) => d({ type: 'video/kit', patch })
  const cap = (p: Partial<Captions>) => set({ captions: { ...kit.captions, ...p } })
  const brand = (p: Partial<Kit['brand']>) => set({ brand: { ...kit.brand, ...p } })
  const langs: Exclude<Lang, 'en'>[] = ['fr', 'de', 'es', 'it']
  return (
    <div className="kit stack lg">
      <section className="stack" aria-labelledby="kit-cap">
        <SectionHead as="h3" id="kit-cap" title="Captions" />
        <TemplatePicker name="kit-tpl" value={kit.captions.template} captions={kit.captions} onChange={template => cap({ template })} />
        <Group id="kit-swatch-l" label="Highlight colour"><SwatchPicker name="kit-swatch" value={kit.captions.color} onChange={color => cap({ color })} /></Group>
        <Group id="kit-per-l" label="Words per line"><Seg name="kit-per" size="sm" label="Words per line" value={String(kit.captions.perLine)} onChange={v => cap({ perLine: +v })} options={PER_LINE} /></Group>
        <Switch checked={kit.captions.emoji} onChange={emoji => cap({ emoji })} label={LABEL.emoji} />
      </section>
      <section className="stack" aria-labelledby="kit-brand">
        <SectionHead as="h3" id="kit-brand" title="On every clip" />
        <Switch checked={kit.brand.logo} onChange={logo => brand({ logo })} label={LABEL.logo} />
        <Switch checked={kit.brand.progress} onChange={progress => brand({ progress })} label={LABEL.progress} />
        <Switch checked={kit.brand.intro} onChange={intro => brand({ intro })} label={LABEL.intro} />
        <Switch checked={kit.brand.outro} onChange={outro => brand({ outro })} label={LABEL.outro} />
        <Field id="kit-outro" label="End card text"><input id="kit-outro" className="input" value={kit.outro} onChange={e => set({ outro: e.target.value })} /></Field>
        <Group id="kit-music-l" label="Music"><Seg name="kit-music" size="sm" label="Music" value={kit.brand.music ?? 'none'} onChange={v => brand({ music: v === 'none' ? undefined : v })} options={MUSIC_OPTIONS} /></Group>
      </section>
      <section className="stack" aria-labelledby="kit-lang">
        <SectionHead as="h3" id="kit-lang" title="Language versions" />
        <p className="muted t-sm">Offered first in the editor, in the speaker’s voice.</p>
        <div className="row">
          {langs.map(l => (
            <label key={l} className="vd-check"><input type="checkbox" className="check" checked={kit.langs.includes(l)} onChange={e => set({ langs: e.target.checked ? [...kit.langs, l] : kit.langs.filter(x => x !== l) })} />{LANG_LABEL[l]}</label>
          ))}
        </div>
      </section>
    </div>
  )
}
