// web/src/components/ai/chat-widget.tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { useLanguage } from '@/lib/i18n/language-context'

type Lang = 'nl' | 'en'
// content = het origineel (in taal `lang`), tr = vertalingen die al opgehaald zijn
type Msg = {
  id: number
  role: 'user' | 'assistant'
  content: string
  lang: Lang
  tr?: Partial<Record<Lang, string>>
  sources?: string[] // websites die Studi voor dit antwoord heeft gelezen
}
type Pos = { x: number; y: number }
type Side = 'above' | 'below'
type Size = { w: number; h: number }

const BTN = 64 // knopgrootte (px)
const GAP = 12 // ruimte tussen knop en venster
const MARGIN = 8 // minimale afstand tot de rand van het scherm
const MIN_H = 240 // kleinste hoogte waarmee het venster nog prettig te gebruiken is
const DEFAULT_SIZE: Size = { w: 352, h: 512 }
const MIN_W = 280 // smalste venster bij zelf vergroten/verkleinen
const TYPE_MS = 40 // tijd tussen twee woorden bij het uittypen van een antwoord
const FLIP_MS = 320 // duur van het omklappen
const SLACK = 24 // extra ruimte die de andere kant moet hebben, tegen heen-en-weer klappen
const OLD_POS_KEY = 'studie4su-chat-pos' // oude versies sloegen de plek op; die ruimen we op

const copy = {
  nl: {
    title: 'Studi',
    subtitle: 'Je studiekeuze-maatje',
    welcome:
      'Hoi! Ik ben Studi 👋 Ik help je uitzoeken welke studie bij jou past. Waar word je blij van: dingen bouwen, mensen helpen, cijfers, of iets heel anders?',
    placeholder: 'Typ je vraag…',
    send: 'Verstuur',
    error: 'Oeps, ik kon even niet antwoorden. Probeer het nog eens.',
    busy: 'Ik krijg even te veel vragen tegelijk 😅 Wacht een minuutje en vraag het nog eens.',
    thinking: 'Studi denkt na…',
    steps: [
      'Studi denkt na…',
      'Ik zoek de opleidingen erbij…',
      'Ik vergelijk de opties…',
      'Even de puntjes op de i zetten…',
      'Duurt iets langer dan normaal, nog heel even…',
    ],
    stepsSite: [
      'Studi denkt na…',
      'Ik open de website…',
      'Ik lees wat erop staat…',
      'Ik zet het voor je op een rij…',
      'De website is wat traag, nog heel even…',
    ],
    translating: 'Vertalen…',
    translateError: 'Vertalen lukte niet. Wissel nog eens van taal om het opnieuw te proberen.',
    disclaimer: 'AI kan fouten maken. Check belangrijke info bij de school. Deel geen persoonlijke gegevens.',
    resizeHint: 'Sleep om de grootte aan te passen',
    buttonHint: 'Sleep om te verplaatsen · dubbelklik om terug te zetten',
    source: 'Bron',
    hintMove: 'Sleep om te verplaatsen',
    hintReset: 'Dubbelklik om terug te zetten',
    reset: 'Zet terug op standaardplek',
    chips: ['Ik weet niet wat ik wil studeren', 'Wat doet een IT-student?', 'Welke studie past bij zorg?'],
  },
  en: {
    title: 'Studi',
    subtitle: 'Your study-choice buddy',
    welcome:
      "Hi! I'm Studi 👋 I'll help you figure out which study fits you. What makes you happy: building things, helping people, numbers, or something totally different?",
    placeholder: 'Type your question…',
    send: 'Send',
    error: "Oops, I couldn't answer just now. Please try again.",
    busy: 'I am getting too many questions at once 😅 Give me a minute and ask again.',
    thinking: 'Studi is thinking…',
    steps: [
      'Studi is thinking…',
      'Looking up the programs…',
      'Comparing your options…',
      'Adding the finishing touches…',
      'Taking longer than usual, hang on…',
    ],
    stepsSite: [
      'Studi is thinking…',
      'Opening the website…',
      'Reading what it says…',
      'Putting it together for you…',
      'The website is a bit slow, hang on…',
    ],
    translating: 'Translating…',
    translateError: "Couldn't translate. Switch language again to retry.",
    disclaimer: 'AI can make mistakes. Check important info with the school. Do not share personal details.',
    resizeHint: 'Drag to resize',
    buttonHint: 'Drag to move · double-click to reset',
    source: 'Source',
    hintMove: 'Drag to move',
    hintReset: 'Double-click to reset',
    reset: 'Reset position',
    chips: ["I don't know what to study", 'What does an IT student do?', 'Which study fits healthcare?'],
  },
} as const

// Zichtbare schermgrootte. Op een telefoon wordt die kleiner als het toetsenbord opent,
// zodat het tekstvak niet achter het toetsenbord verdwijnt.
function vp() {
  const v = window.visualViewport
  if (!v || Math.abs(v.scale - 1) > 0.01) return { w: window.innerWidth, h: window.innerHeight }
  return {
    w: Math.floor(Math.min(window.innerWidth, v.width)),
    h: Math.floor(Math.min(window.innerHeight, v.height)),
  }
}

function defaultPos(): Pos {
  const { w, h } = vp()
  return { x: w - BTN - 16, y: h - BTN - 16 }
}

// Hoeveel ruimte is er boven of onder de knop voor het venster?
function sideSpace(p: Pos, side: Side) {
  const v = vp()
  return side === 'above' ? p.y - GAP - MARGIN : v.h - (p.y + BTN) - GAP - MARGIN
}

// Het venster blijft aan dezelfde kant zolang daar genoeg ruimte is (het wordt dan alleen lager).
// Pas als de ruimte te klein wordt én de andere kant meer ruimte heeft, klapt het om.
// Dat gebeurt dus alleen vlak bij de boven- of onderrand, nooit "zomaar in het midden".
function chooseSide(p: Pos, prev: Side): Side {
  const above = sideSpace(p, 'above')
  const below = sideSpace(p, 'below')
  const min = Math.min(MIN_H, Math.max(above, below))
  if (prev === 'above') return above >= min || above + SLACK >= below ? 'above' : 'below'
  return below >= min || below + SLACK >= above ? 'below' : 'above'
}

// Plek en grootte van het venster. Horizontaal schuift het mee langs de rand van het scherm
// (de knop kan dus tegen elke rand liggen), verticaal past de hoogte zich aan de ruimte aan.
function panelGeom(p: Pos, side: Side, size: Size) {
  const v = vp()
  const w = Math.max(0, Math.min(size.w, v.w - MARGIN * 2))
  const floor = Math.min(160, Math.max(0, v.h - MARGIN * 2)) // header + tekstvak moeten altijd passen
  const h = Math.max(Math.min(size.h, sideSpace(p, side)), floor)
  const left = Math.max(MARGIN, Math.min(p.x + BTN - w, v.w - w - MARGIN))
  const top =
    side === 'above' ? Math.max(MARGIN, p.y - GAP - h) : Math.min(p.y + BTN + GAP, v.h - MARGIN - h)
  return { w, h, left, top }
}

// De knop mag overal op het scherm staan.
function clampCircle(p: Pos): Pos {
  const v = vp()
  return {
    x: Math.max(MARGIN, Math.min(p.x, Math.max(MARGIN, v.w - BTN - MARGIN))),
    y: Math.max(MARGIN, Math.min(p.y, Math.max(MARGIN, v.h - BTN - MARGIN))),
  }
}

// Golfanimatie in de knop, in de kleuren van de site: een rustige gloed die ronddrijft,
// zachte golven van licht die door de cirkel trekken en rustig van kleur wisselen vanuit het midden, en een fijn stippenraster dat als golven meebuigt.
const WAVE_CSS = `
.studi-waves { position: absolute; inset: 0; overflow: hidden; border-radius: 9999px; pointer-events: none;
  background: radial-gradient(circle at 50% 40%, #0f2f22, #1b4a35 100%); }
.studi-waves span { position: absolute; }
.studi-glow { inset: -35%; filter: blur(7px);
  background:
    radial-gradient(circle at 25% 40%, rgba(61,160,138,.75), transparent 34%),
    radial-gradient(circle at 75% 30%, rgba(45,122,79,.9), transparent 36%),
    radial-gradient(circle at 60% 80%, rgba(232,184,75,.5), transparent 36%);
  animation: studi-drift 11s ease-in-out infinite alternate; }
.studi-ring { inset: -50%; opacity: 0; background-color: #4fbfa3;
  will-change: transform, opacity;
  -webkit-mask-image: linear-gradient(90deg, transparent 38%, #000 50%, transparent 62%);
  mask-image: linear-gradient(90deg, transparent 38%, #000 50%, transparent 62%);
  -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }
.studi-dots { inset: -25%; filter: url(#studi-warp);
  background: radial-gradient(circle, rgba(250,246,238,.85) .7px, transparent 1.2px) 0 0 / 3.4px 3.4px;
  -webkit-mask-image: radial-gradient(ellipse 55% 50% at 50% 50%, transparent 10%, #000 42%, transparent 78%);
  mask-image: radial-gradient(ellipse 55% 50% at 50% 50%, transparent 10%, #000 42%, transparent 78%);
  animation: studi-dots-drift 12s ease-in-out infinite alternate; }
.studi-dots-gold { inset: -25%; filter: url(#studi-warp);
  background: radial-gradient(circle, rgba(232,184,75,.85) .62px, transparent 1.1px) 1px 1px / 3.9px 3.9px;
  -webkit-mask-image: radial-gradient(ellipse 50% 55% at 55% 55%, transparent 12%, #000 45%, transparent 80%);
  mask-image: radial-gradient(ellipse 50% 55% at 55% 55%, transparent 12%, #000 45%, transparent 80%);
  opacity: .55; animation: studi-dots-drift 16s ease-in-out infinite alternate-reverse; }
@keyframes studi-drift { from { transform: rotate(-40deg) scale(1); } to { transform: rotate(160deg) scale(1.2); } }
@keyframes studi-dots-drift {
  from { transform: translate(-7%, -5%) rotate(-8deg) scale(1); }
  to { transform: translate(6%, 7%) rotate(10deg) scale(1.12); } }
@media (prefers-reduced-motion: reduce) { .studi-glow, .studi-dots, .studi-dots-gold { animation: none; } }
`


const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]
// Kleuren van de site waar de golven rustig tussen wisselen.
const WAVE_COLORS = ['#4fbfa3', '#3da08a', '#e8b84b', '#faf6ee', '#4fbfa3'] as const
const shuffle = <T,>(list: readonly T[]): T[] => [...list].sort(() => Math.random() - 0.5)

// Laat de golfanimatie willekeurig bewegen: de gloed en de stippen drijven telkens naar een nieuwe
// plek, de lichtgolf komt op wisselende momenten, op een andere plek, in een andere vorm en kleur,
// en de golven in de stippen krijgen telkens nieuwe waarden. Geeft een functie terug die alles stopt.
function startWaveRandomness(root: HTMLElement): () => void {
  let dead = false
  const anims = new Set<Animation>()
  const timers = new Set<number>()
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      if (!dead) fn()
    }, ms)
    timers.add(id)
  }
  const run = (el: HTMLElement, frames: Keyframe[], opts: KeyframeAnimationOptions, done: () => void) => {
    const a = el.animate(frames, opts)
    anims.add(a)
    a.onfinish = () => {
      anims.delete(a)
      if (!dead) done()
    }
  }

  // Gloed en stippen: blijven naar een nieuwe willekeurige stand drijven.
  const wander = (sel: string, make: () => string, minS: number, maxS: number) => {
    const el = root.querySelector<HTMLElement>(sel)
    if (!el) return
    let cur = make()
    const step = () => {
      const next = make()
      run(el, [{ transform: cur }, { transform: next }], { duration: rand(minS, maxS) * 1000, easing: 'ease-in-out', fill: 'forwards' }, step)
      cur = next
    }
    step()
  }
  wander('.studi-glow', () => `translate(${rand(-9, 9)}%, ${rand(-9, 9)}%) rotate(${rand(-180, 180)}deg) scale(${rand(1, 1.35)})`, 6, 13)
  wander('.studi-dots', () => `translate(${rand(-10, 10)}%, ${rand(-10, 10)}%) rotate(${rand(-18, 18)}deg) scale(${rand(1, 1.2)})`, 8, 16)
  wander('.studi-dots-gold', () => `translate(${rand(-10, 10)}%, ${rand(-10, 10)}%) rotate(${rand(-18, 18)}deg) scale(${rand(1, 1.2)})`, 9, 18)

  // Golven van licht: een of meer zachte banen trekken in een willekeurige richting door de cirkel.
  // De kleur wisselt ondertussen vloeiend tussen de kleuren van de site.
  const ring = root.querySelector<HTMLElement>('.studi-ring')
  const pass = () => {
    if (!ring) return
    // 1 tot 3 banen achter elkaar, met een willekeurige breedte en afstand.
    const n = pick([1, 2, 2])
    // Elke baan is een kronkelende lijn (twee golven door elkaar), zodat de golf zelf krom is.
    const paths: string[] = []
    const spread = n === 1 ? 0 : rand(22, 30)
    for (let i = 0; i < n; i++) {
      const cx = 50 - spread / 2 + i * spread
      const a1 = rand(9, 17)
      const a2 = rand(2, 6)
      const l1 = rand(34, 62)
      const l2 = rand(16, 30)
      const p1 = rand(0, Math.PI * 2)
      const p2 = rand(0, Math.PI * 2)
      const pts: string[] = []
      for (let y = -10; y <= 110; y += 3) {
        const x = cx + a1 * Math.sin((y / l1) * Math.PI * 2 + p1) + a2 * Math.sin((y / l2) * Math.PI * 2 + p2)
        pts.push(`${x.toFixed(1)},${y}`)
      }
      paths.push(
        `<polyline points='${pts.join(' ')}' fill='none' stroke='black' stroke-width='${rand(7, 11).toFixed(1)}' stroke-linecap='round' stroke-linejoin='round'/>`,
      )
    }
    const blurAmount = rand(2.2, 3.6).toFixed(1)
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><defs><filter id='b' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='${blurAmount}'/></filter></defs><g filter='url(#b)'>${paths.join('')}</g></svg>`
    const mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
    ring.style.maskImage = mask
    ring.style.webkitMaskImage = mask
    const angle = rand(0, 360)
    const dir = Math.random() < 0.5 ? 1 : -1
    const from = -76 * dir
    const to = 76 * dir
    const peak = rand(0.32, 0.46)
    const dur = rand(5, 9) * 1000
    // De kleur verschuift tijdens de baan willekeurig tussen de kleuren van de site.
    const palette = shuffle(WAVE_COLORS.slice(0, 4))
    const steps = palette.slice(0, pick([3, 4]))
    const tint = ring.animate(
      steps.map((color) => ({ backgroundColor: color })),
      { duration: dur, easing: 'ease-in-out', fill: 'none' },
    )
    anims.add(tint)
    tint.onfinish = () => anims.delete(tint)
    run(
      ring,
      [
        { transform: `rotate(${angle}deg) translateX(${from}%)`, opacity: 0 },
        { opacity: peak, offset: 0.2 },
        { opacity: peak, offset: 0.8 },
        { transform: `rotate(${angle + rand(-25, 25)}deg) translateX(${to}%)`, opacity: 0 },
      ],
      { duration: dur, easing: 'ease-in-out', fill: 'none' },
      () => later(pass, rand(0, 1.5) * 1000),
    )
  }
  later(pass, rand(0.3, 1.5) * 1000)

  // Golven in de stippen: telkens nieuwe willekeurige golfwaarden. Begin- en eindwaarde blijven gelijk,
  // zodat er geen sprong zit tussen twee rondes.
  const turb = root.querySelector<SVGAnimateElement>('#studi-warp animate')
  const warp = () => {
    if (!turb) return
    const first = '0.02 0.032'
    const pair = () => `${rand(0.014, 0.036).toFixed(3)} ${rand(0.014, 0.04).toFixed(3)}`
    const dur = rand(11, 22)
    turb.setAttribute('values', `${first};${pair()};${pair()};${pair()};${first}`)
    turb.setAttribute('dur', `${dur.toFixed(1)}s`)
    turb.beginElement?.()
    later(warp, dur * 1000)
  }
  warp()

  return () => {
    dead = true
    for (const t of timers) window.clearTimeout(t)
    for (const a of anims) {
      a.onfinish = null
      a.cancel()
    }
  }
}

// Pagina's waar Studi nooit meeleest (inloggen, instellingen, beheer).
const NO_READ = /^\/(login|forgot-password|reset-password|settings|admin)(\/|$)/
const PAGE_TEXT_MAX = 4000
const CHOSEN =
  'input[type="radio"]:checked,input[type="checkbox"]:checked,[aria-checked="true"],[aria-pressed="true"],[aria-selected="true"],[data-state="checked"]'

// Leest wat de bezoeker nu op het scherm ziet: de zichtbare tekst van de pagina, de gekozen antwoorden
// (bijv. in de quiz) en eventueel geselecteerde tekst. Zo werkt het ook als een pagina later wordt aangepast,
// zonder dat hier iets hoeft te veranderen. Ingevulde velden (zoals wachtwoorden of e-mail) worden NIET gelezen.
function readScreen(path: string) {
  if (NO_READ.test(path)) return { pageText: '', selection: '' }
  const root = document.querySelector('main') ?? document.body
  const lines: string[] = []
  let used = 0
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const el = node.parentElement
      if (!el || !node.nodeValue?.trim()) return NodeFilter.FILTER_REJECT
      if (el.closest('[data-studi-ignore],script,style,noscript,textarea,input,select,svg,[aria-hidden="true"]')) {
        return NodeFilter.FILTER_REJECT
      }
      if (el.checkVisibility && !el.checkVisibility()) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })
  for (let n = walker.nextNode(); n && used < PAGE_TEXT_MAX; n = walker.nextNode()) {
    const t = (n.nodeValue ?? '').replace(/\s+/g, ' ').trim()
    if (t && t !== lines[lines.length - 1]) {
      lines.push(t)
      used += t.length + 1
    }
  }
  const chosen = Array.from(root.querySelectorAll<HTMLElement>(CHOSEN))
    .filter((el) => !el.closest('[data-studi-ignore]'))
    .map((el) => (el.closest('label')?.textContent ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 20)
  const text =
    lines.join('\n').slice(0, PAGE_TEXT_MAX) + (chosen.length ? `\n\nGekozen of aangevinkt: ${chosen.join(' | ')}` : '')
  const sel = window.getSelection()
  const inChat = sel?.anchorNode?.parentElement?.closest('[data-studi-ignore]')
  return { pageText: text, selection: inChat ? '' : (sel?.toString().trim().slice(0, 500) ?? '') }
}

// Waar de bezoeker nu is: het pad, de vergelijklijst en wat er op het scherm staat.
// Gegevens uit de database zoekt de server zelf op.
function pageContext(path: string | undefined) {
  const pathname = path ?? window.location.pathname
  let compareIds: string[] = []
  try {
    const stored = JSON.parse(window.localStorage.getItem('program_compare') ?? '[]')
    if (Array.isArray(stored)) compareIds = stored.filter((id) => typeof id === 'string').slice(0, 3)
  } catch {
    // vergelijklijst niet leesbaar: geen probleem
  }
  let screen = { pageText: '', selection: '' }
  try {
    screen = readScreen(pathname)
  } catch {
    // pagina niet leesbaar: Studi gaat gewoon door zonder
  }
  return { path: pathname, title: document.title.slice(0, 120), compareIds, ...screen }
}

// "Studi denkt na": golfjes in de kleuren van de site en een melding die per paar seconden verandert.
const THINK_AT = [0, 3, 7, 13, 22] // seconden waarop de volgende melding komt
const THINK_CSS = `
.studi-think-bar { width: 3px; height: 14px; border-radius: 3px; transform-origin: center;
  background: linear-gradient(to top, #3da08a, #e8b84b); }
.studi-think-bar.on { animation: studi-think 1.1s ease-in-out infinite; }
@keyframes studi-think { 0%, 100% { transform: scaleY(.3); opacity: .5; } 50% { transform: scaleY(1.15); opacity: 1; } }
.studi-think-text.on { animation: studi-think-in .4s ease-out; }
@keyframes studi-think-in { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
`

function Thinking({ steps, animate }: { steps: readonly string[]; animate: boolean }) {
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const id = window.setInterval(() => setSecs((Date.now() - start) / 1000), 500)
    return () => window.clearInterval(id)
  }, [])
  let step = 0
  THINK_AT.forEach((t, i) => {
    if (secs >= t && i < steps.length) step = i
  })
  const on = animate ? 'on' : ''
  return (
    <div className="flex items-center gap-2 text-xs italic text-[#8aab96]" role="status" data-testid="chat-thinking">
      <style>{THINK_CSS}</style>
      <span className="flex h-4 items-center gap-[3px]" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`studi-think-bar ${on}`} style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </span>
      <span key={step} className={`studi-think-text ${on}`}>
        {steps[step]}
      </span>
    </div>
  )
}

export function ChatWidget() {
  const { lang } = useLanguage()
  const c = copy[lang]
  const router = useRouter({ warn: false }) // undefined als er geen router is
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [siteQuestion, setSiteQuestion] = useState(false) // vraagt de bezoeker om een website te lezen?
  const [pos, setPos] = useState<Pos | null>(null)
  const [side, setSide] = useState<Side>('above')
  const [dragging, setDragging] = useState(false)
  const [size, setSize] = useState<Size>(DEFAULT_SIZE)
  const [resizing, setResizing] = useState<{ right: boolean } | null>(null)
  const resize = useRef<{ sx: number; sy: number; w: number; h: number; dirX: number; dirY: number } | null>(null)
  const [mix, setMix] = useState(0) // 0 = venster boven de knop, 1 = eronder
  const mixRef = useRef(0)
  const [visible, setVisible] = useState(false)
  const [rendered, setRendered] = useState(false) // venster staat in de pagina (ook tijdens fade-out)
  const [reduceMotion, setReduceMotion] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const wavesRef = useRef<HTMLSpanElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  // Welk antwoord wordt nu uitgetypt, en hoeveel woorden staan er al?
  const [typing, setTyping] = useState<{ i: number; n: number } | null>(null)
  const [translating, setTranslating] = useState(0)
  const [translateFailed, setTranslateFailed] = useState(false)
  const asked = useRef(new Set<string>()) // vertalingen die al aangevraagd zijn
  const nextId = useRef(0)
  const stick = useRef(true) // meescrollen, behalve als de gebruiker zelf omhoog scrolt
  const lastTop = useRef(0)
  const [scroll, setScroll] = useState({ overflow: false, pct: 0 })

  const sideRef = useRef<Side>('above')

  // ── Slepen ──────────────────────────────────────────────
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const openRef = useRef(false)
  openRef.current = open
  const posRef = useRef<Pos | null>(null)
  posRef.current = pos

  // Zet de knop ergens neer en kies (met "plakkerige" regel) aan welke kant het venster hoort.
  const place = useCallback((p: Pos) => {
    setPos(p)
    const next = chooseSide(p, sideRef.current)
    if (next !== sideRef.current) {
      sideRef.current = next
      setSide(next)
    }
  }, [])

  // Omklappen: per beeldje schuift `mix` naar de nieuwe kant. De plek van het venster wordt
  // steeds uit de actuele plek van de knop berekend, dus slepen en omklappen lopen samen.
  // Halverwege terugslepen keert de beweging gewoon om, zonder sprong.
  const showPanel = open || rendered
  useEffect(() => {
    const target = side === 'below' ? 1 : 0
    if (!showPanel || reduceMotion) {
      mixRef.current = target
      setMix(target)
      return
    }
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const step = Math.min(50, Math.max(0, now - last)) / FLIP_MS
      last = now
      const m = mixRef.current
      mixRef.current = target > m ? Math.min(target, m + step) : Math.max(target, m - step)
      setMix(mixRef.current)
      if (mixRef.current !== target) frame = requestAnimationFrame(tick)
    }
    if (mixRef.current !== target) frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [side, showPanel, reduceMotion])

  // Terug naar de standaardplek (rechtsonder), met een zachte beweging.
  function resetPosition() {
    place(clampCircle(defaultPos()))
    setSize(DEFAULT_SIZE)
  }
  const resetRef = useRef(resetPosition)
  resetRef.current = resetPosition

  // Beginpositie is altijd rechtsonder: de plek wordt bewust NIET onthouden.
  useEffect(() => {
    setReduceMotion(!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    try {
      window.localStorage.removeItem(OLD_POS_KEY)
    } catch {
      /* niets op te ruimen */
    }
    place(clampCircle(defaultPos()))
    const onResize = () => {
      if (posRef.current) place(clampCircle(posRef.current))
    }
    // Terug via de "vorige"-knop van de browser (pagina komt uit het geheugen terug).
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) resetRef.current()
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('pageshow', onShow)
    window.visualViewport?.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pageshow', onShow)
      window.visualViewport?.removeEventListener('resize', onResize)
    }
  }, [place])

  // Nieuwe pagina op de site geopend → Studi gaat terug naar de standaardplek.
  useEffect(() => {
    if (!router) return
    let last = router.state.location.pathname
    return router.subscribe('onResolved', () => {
      const now = router.state.location.pathname
      if (now !== last) {
        last = now
        resetRef.current()
      }
    })
  }, [router])

  // Zacht verschijnen als het venster opent en zacht verdwijnen als het sluit.
  // Bij sluiten blijft het venster nog even in beeld (fade-out) en wordt daarna pas weggehaald.
  useEffect(() => {
    if (open) {
      setRendered(true)
      const id = window.setTimeout(() => setVisible(true), 16)
      return () => window.clearTimeout(id)
    }
    setVisible(false)
    const id = window.setTimeout(() => setRendered(false), reduceMotion ? 0 : 220)
    return () => window.clearTimeout(id)
  }, [open, reduceMotion])

  const startDrag = useCallback(
    (e: React.PointerEvent) => {
      if (!pos || (e.pointerType === 'mouse' && e.button !== 0)) return
      e.currentTarget.setPointerCapture?.(e.pointerId)
      suppressClick.current = false
      drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false }
    },
    [pos],
  )
  const onMove = useCallback(
    (e: React.PointerEvent) => {
      const d = drag.current
      if (!d) return
      const dx = e.clientX - d.sx
      const dy = e.clientY - d.sy
      if (!d.moved && Math.hypot(dx, dy) < 5) return // klein trillen = nog steeds een klik
      if (!d.moved) setDragging(true)
      d.moved = true
      const raw = { x: d.ox + dx, y: d.oy + dy }
      place(clampCircle(raw))
    },
    [place],
  )

  const onUp = useCallback(() => {
    const d = drag.current
    drag.current = null
    setDragging(false)
    if (d?.moved) suppressClick.current = true // voorkom dat loslaten ook het venster opent/sluit
  }, [])

  // ── Grootte aanpassen ───────────────────────────────────
  // De greep zit in de hoek die het verst van de knop af ligt.
  function startResize(e: React.PointerEvent, right: boolean) {
    if (!pos || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const g = panelGeom(pos, side, size)
    resize.current = { sx: e.clientX, sy: e.clientY, w: g.w, h: g.h, dirX: right ? 1 : -1, dirY: side === 'above' ? -1 : 1 }
    setResizing({ right })
  }
  function onResizeMove(e: React.PointerEvent) {
    const r = resize.current
    if (!r || !pos) return
    const maxW = vp().w - MARGIN * 2
    const maxH = sideSpace(pos, side)
    const w = r.w + (e.clientX - r.sx) * r.dirX
    const h = r.h + (e.clientY - r.sy) * r.dirY
    setSize({
      w: Math.max(Math.min(MIN_W, maxW), Math.min(w, maxW)),
      h: Math.max(Math.min(MIN_H, maxH), Math.min(h, maxH)),
    })
  }
  function endResize() {
    resize.current = null
    setResizing(null)
  }

  function toggle() {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    setOpen((o) => !o)
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [messages, loading, open])

  // Taal gewisseld: stop met uittypen.
  useEffect(() => {
    setTyping(null)
    setTranslateFailed(false)
  }, [lang])

  // Haal ontbrekende vertalingen op. Elke vertaling wordt bewaard, dus terugwisselen is direct.
  useEffect(() => {
    const missing = messages.filter(
      (m) => m.lang !== lang && !m.tr?.[lang] && !asked.current.has(`${m.id}:${lang}`),
    )
    for (let i = 0; i < missing.length; i += 10) {
      const batch = missing.slice(i, i + 10)
      for (const m of batch) asked.current.add(`${m.id}:${lang}`)
      setTranslating((n) => n + 1)
      fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, texts: batch.map((m) => m.content) }),
      })
        .then(async (res) => {
          const data = await res.json()
          if (!res.ok || data.texts?.length !== batch.length) throw new Error('translate')
          const done = new Map<number, string>(batch.map((m, j) => [m.id, data.texts[j]]))
          setMessages((all) =>
            all.map((m) => (done.has(m.id) ? { ...m, tr: { ...m.tr, [lang]: done.get(m.id) } } : m)),
          )
        })
        .catch(() => {
          for (const m of batch) asked.current.delete(`${m.id}:${lang}`)
          setTranslateFailed(true)
        })
        .finally(() => setTranslating((n) => n - 1))
    }
  }, [lang, messages])

  // Antwoord woord voor woord tonen. Lange antwoorden gaan met meer woorden tegelijk.
  useEffect(() => {
    if (!typing) return
    const total = wordsOf(textOf(messages[typing.i], lang)).length
    if (typing.n >= total) {
      setTyping(null)
      return
    }
    const id = window.setTimeout(
      () => setTyping({ i: typing.i, n: typing.n + Math.ceil(total / 150) }),
      TYPE_MS,
    )
    return () => window.clearTimeout(id)
  }, [typing, messages, lang])
  useEffect(() => {
    const el = listRef.current
    if (typing && el && stick.current) el.scrollTop = el.scrollHeight
  }, [typing])

  function onListScroll() {
    const el = listRef.current
    if (!el) return
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 24) stick.current = true
    else if (el.scrollTop < lastTop.current) stick.current = false
    lastTop.current = el.scrollTop
    measureScroll()
  }

  // Gouden scrolllijn, net als die van de pagina.
  const measureScroll = useCallback(() => {
    const el = listRef.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    const overflow = max > 1
    const pct = overflow ? Math.min(100, Math.max(0, (el.scrollTop / max) * 100)) : 0
    setScroll((s) => (s.overflow === overflow && s.pct === pct ? s : { overflow, pct }))
  }, [])
  // Na elke render opnieuw meten: berichten en de hoogte van het venster kunnen veranderd zijn.
  useEffect(measureScroll)

  async function send(text: string) {
    const content = text.trim()
    if (!content || loading) return
    const next: Msg[] = [...messages, { id: nextId.current++, role: 'user', content, lang }]
    // Antwoorden worden achteraan toegevoegd, zodat tussendoor opgehaalde vertalingen blijven staan.
    const answer = (m: Omit<Msg, 'id' | 'role'>) =>
      setMessages((all) => [...all, { ...m, id: nextId.current++, role: 'assistant' }])
    // Vaste meldingen hebben we al in beide talen.
    const notice = (key: 'busy' | 'error') =>
      answer({ content: copy[lang][key], lang, tr: { nl: copy.nl[key], en: copy.en[key] } })
    setMessages(next)
    setInput('')
    setLoading(true)
    setSiteQuestion(/https?:\/\/|www\.|website|webpagina|\bsite\b|\blink\b/i.test(content))
    setTyping(null)
    stick.current = true
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next.map((m) => ({ role: m.role, content: textOf(m, lang) })),
          lang,
          context: pageContext(router?.state.location.pathname),
        }),
      })
      if (res.status === 429 || res.status === 503) {
        notice('busy')
        return
      }
      const data = await res.json()
      if (!res.ok || !data.reply) throw new Error(data.error ?? 'error')
      const sources = Array.isArray(data.sources)
        ? data.sources.filter((u: unknown): u is string => typeof u === 'string' && /^https?:\/\//i.test(u)).slice(0, 3)
        : undefined
      answer({ content: data.reply, lang, sources })
      if (!reduceMotion) setTyping({ i: next.length, n: 1 })
    } catch {
      notice('error')
    } finally {
      setLoading(false)
    }
  }

  const ready = !!pos
  useEffect(() => {
    if (!ready || reduceMotion || !wavesRef.current) return
    return startWaveRandomness(wavesRef.current)
  }, [ready, reduceMotion])

  if (!pos) return null

  const glide = 'left .25s ease, top .25s ease, width .2s ease, height .2s ease, transform .2s ease, opacity .2s ease'
  const buttonTransition = dragging || reduceMotion ? 'none' : glide
  const flipping = mix !== (side === 'below' ? 1 : 0)
  // Tijdens het omklappen bepaalt `mix` de plek; een CSS-overgang op de plek zou dan achterlopen.
  const panelTransition = reduceMotion
    ? 'none'
    : flipping || dragging || resizing
      ? 'transform .2s ease, opacity .2s ease'
      : glide
  let geom: ReturnType<typeof panelGeom> | null = null
  if (showPanel) {
    const up = panelGeom(pos, 'above', size)
    const down = panelGeom(pos, 'below', size)
    const t = mix * mix * (3 - 2 * mix) // zacht beginnen en eindigen
    const between = (a: number, b: number) => a + (b - a) * t
    geom = { w: up.w, left: up.left, top: between(up.top, down.top), h: between(up.h, down.h) }
  }
  // Staat het venster tegen de linkerrand, dan groeit het naar rechts en zit de greep rechts.
  const handleRight = resizing ? resizing.right : !!geom && pos.x + BTN - geom.w < MARGIN
  const handleCorner =
    side === 'above'
      ? handleRight
        ? 'right-0 top-0 cursor-nesw-resize rounded-tr-2xl border-r-2 border-t-2'
        : 'left-0 top-0 cursor-nwse-resize rounded-tl-2xl border-l-2 border-t-2'
      : handleRight
        ? 'bottom-0 right-0 cursor-nwse-resize rounded-br-2xl border-b-2 border-r-2'
        : 'bottom-0 left-0 cursor-nesw-resize rounded-bl-2xl border-b-2 border-l-2'
  const panelStyle = geom
    ? {
        width: geom.w,
        height: geom.h,
        left: geom.left,
        top: geom.top,
        transition: panelTransition,
        // Tijdens het omklappen glijdt het venster ONDER de knop langs, zodat de knop zichtbaar blijft.
        zIndex: flipping ? 49 : 51,
        pointerEvents: open ? ('auto' as const) : ('none' as const), // tijdens fade-out niet klikbaar
        opacity: visible ? 1 : 0,
        transform: visible ? 'scale(1)' : 'scale(0.95)',
        transformOrigin: `${side === 'above' ? 'bottom' : 'top'} right`,
      }
    : undefined

  return (
    <>
      {showPanel && panelStyle && (
        <div
          className="fixed flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#122b1e] shadow-2xl"
          style={panelStyle}
          role="dialog"
          aria-label={c.title}
          data-studi-ignore="" data-testid="chat-panel"
          data-flipping={flipping ? 'true' : 'false'}
          data-side={side}
        >
          <div
            className={`absolute z-10 h-4 w-4 border-[#e8b84b]/70 hover:border-[#e8b84b] ${handleCorner}`}
            style={{ touchAction: 'none' }}
            title={c.resizeHint}
            data-testid="chat-resize"
            onPointerDown={(e) => startResize(e, handleRight)}
            onPointerMove={onResizeMove}
            onPointerUp={endResize}
            onPointerCancel={endResize}
          />

          <div
            className="flex select-none items-center gap-3 border-b border-white/10 bg-[#0d2b1f] px-4 py-3"
            data-testid="chat-header"
          >
            <img src="/img/stickman-exploring1.svg" alt="" className="h-9 w-9" draggable={false} />
            <div className="flex-1">
              <p className="font-display text-base font-bold text-[#e8b84b]">{c.title}</p>
              <p className="text-xs text-[#8aab96]">{c.subtitle}</p>
            </div>
            <button
              onClick={resetPosition}
              className="-mr-2 flex h-11 w-9 items-center justify-center text-lg text-[#8aab96] hover:text-white"
              aria-label={c.reset}
              title={c.reset}
              data-testid="chat-reset"
            >
              ↺
            </button>
            <button
              onClick={() => setOpen(false)}
              className="-mr-2 flex h-11 w-11 items-center justify-center text-lg text-[#8aab96] hover:text-white"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          <div className="relative min-h-0 flex-1">
          <div
            ref={listRef}
            onScroll={onListScroll}
            className="h-full space-y-3 overflow-y-auto px-4 py-3 text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <Bubble role="assistant" text={c.welcome} />
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {c.chips.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => send(chip)}
                    className="rounded-full border border-[#e8b84b]/40 px-3 py-1 text-xs text-[#e8b84b] hover:bg-[#e8b84b]/10"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <Bubble
                key={m.id}
                role={m.role}
                text={typing?.i === i ? wordsOf(textOf(m, lang)).slice(0, typing.n).join('') : textOf(m, lang)}
                sources={typing?.i === i ? undefined : m.sources}
                sourceLabel={c.source}
              />
            ))}
            {loading && <Thinking steps={siteQuestion ? c.stepsSite : c.steps} animate={!reduceMotion} />}
            {translating > 0 && <p className="text-xs italic text-[#8aab96]">{c.translating}</p>}
            {translateFailed && !translating && <p className="text-xs italic text-[#8aab96]">{c.translateError}</p>}
            <div ref={bottomRef} />
          </div>
          {scroll.overflow && (
            <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-full w-[4px] bg-white/[0.06]">
              <div
                className="w-full bg-[var(--gold)] shadow-[0_0_8px_rgba(232,184,75,0.6)]"
                style={{ height: `${scroll.pct}%` }}
              />
            </div>
          )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="border-t border-white/10 p-3"
          >
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={c.placeholder}
                maxLength={2000}
                className="flex-1 rounded-lg border border-white/10 bg-[#0d2b1f] px-3 py-2 text-sm text-[#f0ebe0] outline-none placeholder:text-[#8aab96] focus:border-[#e8b84b]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="rounded-lg bg-[#e8b84b] px-3 py-2 text-sm font-semibold text-[#0d2b1f] disabled:opacity-40"
              >
                {c.send}
              </button>
            </div>
            <p className="mt-2 text-center text-xs text-[#8aab96]">{c.disclaimer}</p>
          </form>
        </div>
      )}

      <button
        data-studi-ignore="" data-testid="chat-button"
        onPointerDown={startDrag}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClick={toggle}
        onDoubleClick={() => {
          resetPosition()
          setOpen(false)
        }}
        style={{ left: pos.x, top: pos.y, width: BTN, height: BTN, touchAction: 'none', transition: buttonTransition }}
        className="group fixed z-50 flex cursor-grab select-none items-center justify-center rounded-full border-2 border-[#e8b84b] bg-[#122b1e] shadow-xl active:cursor-grabbing"
        aria-label={c.title}
      >
        <style>{WAVE_CSS}</style>
        <span className="studi-waves" aria-hidden="true" data-testid="chat-waves" ref={wavesRef}>
          <span className="studi-glow" />
          <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
            <filter id="studi-warp" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.02 0.032" numOctaves="1" seed="4" result="n">
                {!reduceMotion && (
                  <animate
                    attributeName="baseFrequency"
                    dur="16s"
                    values="0.02 0.032;0.03 0.02;0.022 0.036;0.02 0.032"
                    repeatCount="indefinite"
                  />
                )}
              </feTurbulence>
              <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>
          <span className="studi-dots" />
          <span className="studi-dots-gold" />
          <span className="studi-ring" />
        </span>
        {!dragging && (
          <span
            role="tooltip"
            data-testid="chat-button-hint"
            className={`pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 whitespace-nowrap rounded-xl border border-[#e8b84b]/60 bg-[#0d2b1f]/95 px-3 py-2 text-left text-xs leading-snug text-[#f0ebe0] opacity-0 shadow-lg shadow-black/30 backdrop-blur transition-opacity duration-200 [@media(hover:hover)]:group-hover:opacity-100 ${
              pos.x > vp().w / 2 ? 'right-[calc(100%+10px)]' : 'left-[calc(100%+10px)]'
            }`}
          >
            <span className="flex items-center gap-2 font-semibold text-[#e8b84b]">
              <span aria-hidden="true">✥</span>
              {c.hintMove}
            </span>
            <span className="mt-0.5 flex items-center gap-2 text-[#8aab96]">
              <span aria-hidden="true">↺</span>
              {c.hintReset}
            </span>
          </span>
        )}
      </button>
    </>
  )
}

// Toon de vertaling als die er is, anders het origineel.
function textOf(m: Msg | undefined, lang: Lang): string {
  if (!m) return ''
  return (m.lang !== lang && m.tr?.[lang]) || m.content
}

// Elk woord houdt zijn eigen spaties en enters, zodat de opmaak gelijk blijft.
function wordsOf(text: string): string[] {
  return text.match(/\S+\s*/g) ?? []
}

function Bubble({ role, text, sources, sourceLabel }: { role: Msg['role']; text: string; sources?: string[]; sourceLabel?: string }) {
  const mine = role === 'user'
  return (
    <div className={mine ? 'flex justify-end' : 'flex justify-start'}>
      <div
        className={
          mine
            ? 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-[#2d7a4f] px-3 py-2 text-white'
            : 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-white/5 px-3 py-2 text-[#f0ebe0]'
        }
      >
        {text}
        {!mine && sources && sources.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/10 pt-2 text-xs text-[#8aab96]">
            <span>{sourceLabel}:</span>
            {sources.map((u) => (
              <a
                key={u}
                href={u}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#e8b84b] underline decoration-[#e8b84b]/40 underline-offset-2 hover:decoration-[#e8b84b]"
              >
                {hostOf(u)}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function hostOf(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}