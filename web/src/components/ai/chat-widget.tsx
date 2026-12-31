// web/src/components/ai/chat-widget.tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { Studi } from '@/components/common/studi'
import { useLanguage } from '@/lib/i18n/language-context'
import { StudiBubble } from './studi-bubble'
import { GROW_MS, StudiFigure } from './studi-figure'
import { createMovePicker, type Move } from './studi-moves'
import {
  BTN,
  chooseSide,
  clampPos,
  DEFAULT_SIZE,
  defaultPos,
  fitsBeside,
  MIN_H,
  MIN_W,
  placeOpen,
  type Pos,
  type Side,
  type Size,
} from './studi-placement'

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

const TYPE_MS = 40 // tijd tussen twee woorden bij het uittypen van een antwoord
const FLIP_MS = 320 // duur van het omklappen
const OPEN_Z = 150 // een open chat ligt boven de navigatiebalk (100), onder pop-ups (600)
const MOVE_MS = 1200 // zo lang duurt een stickman-animatie minstens, ook bij een snel antwoord
const WAVE_MS = 1800 // zwaaien na het openen, juichen of schouders ophalen na een antwoord
const INTRO_MS = 1500 // na zoveel tijd stelt Studi zich voor
const INTRO_KEY = 'studie4su-studi-intro' // voorgesteld? dan dit bezoek niet nog een keer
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
    openChat: 'Open de chat met Studi',
    closeChat: 'Sluit de chat met Studi',
    bubbleTitle: 'Hoi, ik ben Studi, je persoonlijke studiemaatje!',
    bubbleText: 'Vraag me alles over deze website: opleidingen, scholen, open dagen. Ik weet het allemaal!',
    bubbleAsk: 'Stel een vraag',
    bubbleClose: 'Sluiten',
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
    openChat: 'Open the chat with Studi',
    closeChat: 'Close the chat with Studi',
    bubbleTitle: "Hi, I'm Studi, your personal study buddy!",
    bubbleText: 'Ask me anything about this website: programs, schools, open days. I know it all!',
    bubbleAsk: 'Ask a question',
    bubbleClose: 'Close',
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
      <Studi className="h-7 w-8" />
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
  const [side, setSide] = useState<Side>('left')
  const [dragging, setDragging] = useState(false)
  const [size, setSize] = useState<Size>(DEFAULT_SIZE)
  const [resizing, setResizing] = useState<{ right: boolean } | null>(null)
  const resize = useRef<{ sx: number; sy: number; w: number; h: number; dirX: number } | null>(null)
  const [mix, setMix] = useState(0) // 0 = venster links van Studi, 1 = rechts
  const mixRef = useRef(0)
  const [visible, setVisible] = useState(false)
  const [rendered, setRendered] = useState(false) // venster staat in de pagina (ook tijdens fade-out)
  const [reduceMotion, setReduceMotion] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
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

  const sideRef = useRef<Side>('left')
  const sizeRef = useRef(size)
  sizeRef.current = size

  // ── Stickman ────────────────────────────────────────────
  const [move, setMove] = useState<Move>('idle')
  const [pickMove] = useState(() => createMovePicker())
  const moveTimer = useRef(0)
  const moveStart = useRef(0)
  // Eerst `first` (na `wait` ms), daarna weer rustig staan.
  const perform = useCallback((first: Move, wait = 0) => {
    window.clearTimeout(moveTimer.current)
    const start = () => {
      setMove(first)
      moveTimer.current = window.setTimeout(() => setMove('idle'), WAVE_MS)
    }
    if (wait > 0) moveTimer.current = window.setTimeout(start, wait)
    else start()
  }, [])
  useEffect(() => () => window.clearTimeout(moveTimer.current), [])

  // ── Tekstballon ─────────────────────────────────────────
  const [intro, setIntro] = useState(false)
  const [hover, setHover] = useState(false)

  // ── Slepen ──────────────────────────────────────────────
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const openRef = useRef(false)
  openRef.current = open
  const posRef = useRef<Pos | null>(null)
  posRef.current = pos

  // Zet de knop ergens neer en kies (met "plakkerige" regel) aan welke kant het venster hoort.
  const place = useCallback((raw: Pos) => {
    const p = clampPos(raw, vp(), openRef.current)
    setPos(p)
    const next = chooseSide(p, sideRef.current, sizeRef.current, vp())
    if (next !== sideRef.current) {
      sideRef.current = next
      setSide(next)
    }
  }, [])

  // Omklappen: per beeldje schuift `mix` naar de nieuwe kant. De plek van het venster wordt
  // steeds uit de actuele plek van de knop berekend, dus slepen en omklappen lopen samen.
  // Halverwege terugslepen keert de beweging gewoon om, zonder sprong.
  const showPanel = rendered
  useEffect(() => {
    const target = side === 'right' ? 1 : 0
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
    sizeRef.current = DEFAULT_SIZE
    setSize(DEFAULT_SIZE)
    place(defaultPos(vp()))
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
    place(defaultPos(vp()))
    const onResize = () => {
      if (posRef.current) place(posRef.current)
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

  // Openen: eerst groeit het lijf uit Studi's hoofd, daarna verschijnt het venster.
  // Sluiten: het venster verdwijnt zacht en wordt daarna pas weggehaald.
  useEffect(() => {
    if (open) {
      if (posRef.current) place(posRef.current) // rechtop staan kost ruimte
      const id = window.setTimeout(() => setRendered(true), reduceMotion ? 0 : GROW_MS)
      return () => window.clearTimeout(id)
    }
    setVisible(false)
    const id = window.setTimeout(() => setRendered(false), reduceMotion ? 0 : 220)
    return () => window.clearTimeout(id)
  }, [open, reduceMotion, place])
  useEffect(() => {
    if (!open || !rendered) return
    const id = window.setTimeout(() => setVisible(true), 16)
    return () => window.clearTimeout(id)
  }, [open, rendered])

  // Studi stelt zich één keer per bezoek voor, zodra het openingsscherm weg is.
  const endIntro = useCallback(() => {
    setIntro(false)
    try {
      window.sessionStorage.setItem(INTRO_KEY, '1')
    } catch {
      /* dan komt hij na herladen nog eens */
    }
  }, [])
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(INTRO_KEY)) return
    } catch {
      /* niet leesbaar: gewoon voorstellen */
    }
    const id = window.setInterval(() => {
      if (openRef.current) {
        window.clearInterval(id)
        return
      }
      if (document.getElementById('splash') || NO_READ.test(window.location.pathname)) return
      window.clearInterval(id)
      setIntro(true)
    }, INTRO_MS)
    return () => window.clearInterval(id)
  }, [])

  function openChat() {
    endIntro()
    setHover(false)
    if (!loading) perform('wave')
    setOpen(true)
  }

  const startDrag = useCallback(
    (e: React.PointerEvent) => {
      if (!pos || (e.pointerType === 'mouse' && e.button !== 0)) return
      suppressClick.current = false
      if (openRef.current && !fitsBeside(vp())) return // op een telefoon staat hij vast op het venster
      e.currentTarget.setPointerCapture?.(e.pointerId)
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
      place({ x: d.ox + dx, y: d.oy + dy })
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
  // De greep zit in de bovenhoek die het verst van Studi af ligt.
  function startResize(e: React.PointerEvent, right: boolean) {
    if (!pos || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const g = placeOpen(pos, side, size, vp()).panel
    resize.current = { sx: e.clientX, sy: e.clientY, w: g.w, h: g.h, dirX: right ? 1 : -1 }
    setResizing({ right })
  }
  function onResizeMove(e: React.PointerEvent) {
    const r = resize.current
    if (!r || !pos) return
    const { maxW, maxH } = placeOpen(pos, side, size, vp())
    const w = r.w + (e.clientX - r.sx) * r.dirX
    const h = r.h + r.sy - e.clientY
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
    if (open) setOpen(false)
    else openChat()
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [messages, loading, rendered])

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
    // Elke vraag krijgt een andere animatie, tot het antwoord er is.
    window.clearTimeout(moveTimer.current)
    setMove(pickMove())
    moveStart.current = Date.now()
    const finish = (m: Move) => perform(m, MOVE_MS - (Date.now() - moveStart.current))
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
        finish('shrug')
        return
      }
      const data = await res.json()
      if (!res.ok || !data.reply) throw new Error(data.error ?? 'error')
      const sources = Array.isArray(data.sources)
        ? data.sources.filter((u: unknown): u is string => typeof u === 'string' && /^https?:\/\//i.test(u)).slice(0, 3)
        : undefined
      answer({ content: data.reply, lang, sources })
      finish('cheer')
      if (!reduceMotion) setTyping({ i: next.length, n: 1 })
    } catch {
      notice('error')
      finish('shrug')
    } finally {
      setLoading(false)
    }
  }

  if (!pos) return null

  const glide = 'left .25s ease, top .25s ease, width .2s ease, height .2s ease, transform .2s ease, opacity .2s ease'
  const grow = `left ${GROW_MS}ms ease, top ${GROW_MS}ms ease, width ${GROW_MS}ms ease, height ${GROW_MS}ms ease`
  const buttonTransition = dragging || resizing || reduceMotion ? 'none' : grow
  const screen = vp()
  const at = placeOpen(pos, side, size, screen)
  const head = open ? at.head : pos
  const scale = open ? at.scale : 1
  const pathname = router?.state.location.pathname ?? window.location.pathname
  const showIntro = intro && !open && !dragging && !NO_READ.test(pathname)
  const showHint = hover && !showIntro && !open && !dragging
  const flipping = at.beside && mix !== (side === 'right' ? 1 : 0)
  // Tijdens het omklappen bepaalt `mix` de plek; een CSS-overgang op de plek zou dan achterlopen.
  const panelTransition = reduceMotion
    ? 'none'
    : flipping || dragging || resizing
      ? 'transform .2s ease, opacity .2s ease'
      : glide
  let geom: (typeof at)['panel'] | null = null
  if (showPanel) {
    geom = at.panel
    if (flipping) {
      const a = placeOpen(pos, 'left', size, screen).panel
      const b = placeOpen(pos, 'right', size, screen).panel
      const t = mix * mix * (3 - 2 * mix) // zacht beginnen en eindigen
      const between = (from: number, to: number) => from + (to - from) * t
      geom = { w: between(a.w, b.w), left: between(a.left, b.left), top: a.top, h: a.h }
    }
  }
  const handleRight = resizing ? resizing.right : at.beside && side === 'right'
  const handleCorner = handleRight
    ? 'right-0 top-0 cursor-nesw-resize rounded-tr-2xl border-r-2 border-t-2'
    : 'left-0 top-0 cursor-nwse-resize rounded-tl-2xl border-l-2 border-t-2'
  const panelStyle = geom
    ? {
        width: geom.w,
        height: geom.h,
        left: geom.left,
        top: geom.top,
        transition: panelTransition,
        // Tijdens het omklappen glijdt het venster achter Studi langs, zodat hij zichtbaar blijft.
        zIndex: flipping ? OPEN_Z - 1 : OPEN_Z + 1,
        pointerEvents: open ? ('auto' as const) : ('none' as const), // tijdens fade-out niet klikbaar
        opacity: visible ? 1 : 0,
        transform: visible ? 'scale(1)' : 'scale(0.95)',
        transformOrigin: at.beside ? `bottom ${side === 'left' ? 'right' : 'left'}` : 'top right',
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
          data-side={at.beside ? side : 'under'}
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
            <Studi className="h-10 w-11" />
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

      {(showIntro || showHint) && (
        <StudiBubble
          key={showIntro ? 'intro' : 'hint'}
          pos={pos}
          screen={screen}
          copy={c}
          onAsk={showIntro ? openChat : undefined}
          onClose={endIntro}
        />
      )}

      <button
        type="button"
        data-studi-ignore="" data-testid="chat-button"
        onPointerDown={startDrag}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onClick={toggle}
        onDoubleClick={() => {
          setOpen(false)
          resetPosition()
        }}
        style={{
          left: head.x,
          top: head.y,
          width: BTN * scale,
          height: BTN * scale,
          zIndex: showPanel ? OPEN_Z : 50,
          touchAction: 'none',
          transition: buttonTransition,
        }}
        className="fixed cursor-pointer select-none rounded-full active:cursor-grabbing"
        aria-label={open ? c.closeChat : c.openChat}
        aria-expanded={open}
      >
        <StudiFigure
          move={open ? move : showIntro ? 'hop' : 'rest'}
          grown={open && at.body}
          scale={scale}
          animate={!reduceMotion}
        />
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