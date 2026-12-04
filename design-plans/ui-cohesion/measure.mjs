// UI cohesion measures (§1 / §8). Run: node design-plans/ui-cohesion/measure.mjs
// Same rules before and after; the rules are written in measures.md.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = new URL('../../', import.meta.url).pathname
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p] })
const files = walk(join(root, 'src')).filter(f => /\.(tsx?|css)$/.test(f) && !/\.test\.tsx?$/.test(f))
const rel = f => relative(root, f)
const area = f => { const r = rel(f); const m = r.match(/^src\/features\/([^/]+)/); return m ? m[1] : r.startsWith('src/ui') ? 'ui' : r.startsWith('src/styles') ? 'styles' : r.startsWith('src/app') ? 'app' : r.startsWith('src/data') ? 'data' : 'other' }
const SCALE = new Set([12, 13, 14, 16, 19, 24, 32])
// Written exceptions (matrix « Exceptions »): network previews imitate each network; text on a video frame is sized to
// the frame; generated photos and network glyphs carry their own colours; the wordmark is a logo. Counted apart.
const EXEMPT_FILE = /src\/ui\/(Photo|SocialAvatar)\.tsx$|publishing\/previews\/|publishing\/Previews\.tsx$/
const EXEMPT_SEL = /(^|[\s,>])\.(pv|ig|tt|yt|li|fb|x|g)(\b|-)|\.frame-|\.cover-text|\.cap-|\.wordmark/
const exempt = { hex: 0, font: 0, radius: 0 }
const out = { inlineStyle: 0, inlineStatic: 0, hex: 0, fontOff: 0, fontLiteral: 0, radiusLiteral: 0, btnRestyle: 0, rawButton: 0 }
const by = {}
const bump = (k, f, n = 1) => { out[k] += n; const a = area(f); (by[a] ??= {})[k] = ((by[a] ??= {})[k] ?? 0) + n }

for (const f of files) {
  const src = readFileSync(f, 'utf8')
  const isCss = f.endsWith('.css'), isTsx = f.endsWith('.tsx')
  // 1. inline style={{ … }}: static = after removing strings, numbers and keys, no identifier is left
  if (isTsx) {
    for (const m of src.matchAll(/style=\{\{([\s\S]*?)\}\}/g)) {
      bump('inlineStyle', f)
      const body = m[1].replace(/`[^`]*`/g, s => (s.includes('${') ? ' X ' : "''")).replace(/'[^']*'|"[^"]*"/g, "''")
        .replace(/\[''\s*as\s*string\]/g, '').replace(/\b[A-Za-z_$][\w$]*\s*:/g, '').replace(/\b\d+(\.\d+)?\b/g, '')
      if (!/[A-Za-z_$]/.test(body)) bump('inlineStatic', f)
    }
    // raw <button> written by hand in features (not Btn)
    if (area(f) !== 'ui') for (const _ of src.matchAll(/<button\b/g)) bump('rawButton', f)
  }
  const units = isCss ? [...src.matchAll(/([^{}]*)\{([^{}]*)\}/g)].map(m => ({ sel: m[1], body: m[2] })) : [{ sel: '', body: src }]
  const fileExempt = EXEMPT_FILE.test(rel(f))
  for (const { sel, body } of units) {
  const ex = fileExempt || (isCss && EXEMPT_SEL.test(sel))
  // 2. hex colours outside tokens.css (CSS and TSX, SVG included); src/data counted apart
  if (!f.endsWith('tokens.css')) for (const _ of body.matchAll(/#[0-9a-fA-F]{3,8}\b(?![\w-])/g)) ex ? exempt.hex++ : bump('hex', f)
  // 3. font sizes: literal px off the 12·13·14·16·19·24·32 scale, and literal px at all (should be var(--t-*))
  const fonts = isCss ? [...body.matchAll(/font-size:\s*([\d.]+)px/g)] : [...body.matchAll(/fontSize:\s*['"]?([\d.]+)(?:px)?['"]?/g)]
  for (const m of fonts) { if (ex) { exempt.font++; continue } bump('fontLiteral', f); if (!SCALE.has(Number(m[1]))) bump('fontOff', f) }
  // 4. border-radius literals that are not var(--r-*), 50%, 999px/9999px (round), 0 or inherit
  const radii = isCss ? [...body.matchAll(/border-radius:\s*([^;]+);/g)] : [...body.matchAll(/borderRadius:\s*([^,}]+)/g)]
  for (const m of radii) { const v = m[1].trim(); if (ex) { exempt.radius++; continue } if (!/var\(--r-|^['"]?(50%|999+px|0|inherit)['"]?$/.test(v) && !/ROUND|\?/.test(v)) bump('radiusLiteral', f) }
  }
  // 5. CSS outside src/ui + base.css that restyles a button: selectors naming .btn or button
  if (isCss && !rel(f).startsWith('src/ui') && !f.endsWith('base.css')) {
    for (const m of src.matchAll(/([^{}]+)\{/g)) if (/(^|[\s,>+~])(\.btn\b|button\b)/.test(m[1].replace(/\/\*[\s\S]*?\*\//g, ''))) bump('btnRestyle', f)
  }
}

const label = { inlineStyle: 'style={{ }} inline (total)', inlineStatic: '… dont non dynamiques', hex: 'hex hors tokens.css', fontOff: 'font-size px hors échelle', fontLiteral: 'font-size px littéraux (toutes valeurs)', radiusLiteral: 'border-radius littéraux hors --r-*', btnRestyle: 'règles CSS de feature qui restylent un bouton', rawButton: '<button> écrits à la main hors src/ui' }
console.log('| Mesure | Total |\n|---|---|')
for (const k in out) console.log(`| ${label[k]} | ${out[k]} |`)
console.log(`\nExceptions écrites, comptées à part : hex ${exempt.hex} · polices ${exempt.font} · rayons ${exempt.radius}`)
console.log('\n| Zone | ' + Object.keys(out).join(' | ') + ' |\n|---|' + Object.keys(out).map(() => '---').join('|') + '|')
for (const a of Object.keys(by).sort()) console.log(`| ${a} | ` + Object.keys(out).map(k => by[a][k] ?? 0).join(' | ') + ' |')

// 6. Local look-alikes the audits named (local-duplicates.json): how many are still styled somewhere in src.
const dups = JSON.parse(readFileSync(new URL('./local-duplicates.json', import.meta.url), 'utf8'))
const css = files.filter(f => f.endsWith('.css')).map(f => readFileSync(f, 'utf8')).join('\n')
const alive = dups.filter(c => new RegExp(`\\.${c}(?![\\w-])`).test(css))
console.log(`\nLook-alikes locaux nommés par l'audit encore stylés : ${alive.length} / ${dups.length}`)
