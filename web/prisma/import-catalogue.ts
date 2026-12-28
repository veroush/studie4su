// prisma/import-catalogue.ts
// Zet de catalogus (catalogue.ts) in de database zonder handmatige aanpassingen te overschrijven.
//
//   pnpm exec tsx prisma/import-catalogue.ts           -> proefdraaien, schrijft niets
//   pnpm exec tsx prisma/import-catalogue.ts --apply   -> echt uitvoeren
//
// Een veld wordt alleen gevuld als het leeg is of nog de oude seedwaarde heeft
// (legacy-seed-values.json). Andere waarden zijn via het adminpaneel aangepast en blijven staan.
import { pathToFileURL } from 'node:url'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { config as loadEnv } from 'dotenv'
import { PROGRAMS, SCHOOLS } from './catalogue'
import legacy from './legacy-seed-values.json'

type Row = Record<string, unknown> & { id: string }
type Change = { field: string; from: unknown; to: unknown }
type Update = { id: string; label: string; changes: Change[] }

/** MBO-scholen, hun open dagen en een opleiding in afbouw: horen niet op een hbo/universiteit-site. */
const REMOVE = {
  schools: ['school_natin', 'school_imeao'],
  openHouses: ['oh_natin_march', 'oh_imeao_april'],
  programs: ['prog_aa12'],
}

const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
const isEmpty = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '')
const levelOf = (description: unknown) => {
  const level = norm(description).match(/niveau:\s*((?:pre |post )?(?:master|bachelor)|associate degree)/)
  return level ? level[1] : 'bachelor'
}

/** Verdeelt de velden in "aanpassen" en "behouden" (door het team bewerkt). */
function compare(row: Row, wanted: Row, old: Record<string, unknown> | undefined) {
  const changes: Change[] = []
  const kept: Change[] = []
  for (const [field, to] of Object.entries(wanted)) {
    const from = row[field] ?? null
    if (field === 'id' || from === to || isEmpty(to)) continue
    const isOldSeed = old !== undefined && field in old && old[field] === from
    ;(isEmpty(from) || isOldSeed ? changes : kept).push({ field, from, to })
  }
  return { changes, kept }
}

async function findBlockers(prisma: PrismaClient) {
  const blockers: string[] = []
  const add = (count: number, text: string) => {
    if (count > 0) blockers.push(`${count}x ${text}`)
  }
  const schoolId = { in: REMOVE.schools }
  const programId = { in: REMOVE.programs }
  add(await prisma.studyProgram.count({ where: { schoolId } }), 'opleiding bij NATIN/IMEAO')
  add(
    await prisma.openHouse.count({ where: { schoolId, id: { notIn: REMOVE.openHouses } } }),
    'andere open dag bij NATIN/IMEAO',
  )
  add(await prisma.favoriteSchool.count({ where: { schoolId } }), 'favoriet op NATIN/IMEAO')
  add(await prisma.favoriteProgram.count({ where: { programId } }), 'favoriet op een te verwijderen opleiding')
  add(await prisma.quizResult.count({ where: { programId } }), 'quizresultaat met een te verwijderen opleiding')
  const openHouses = await prisma.openHouse.findMany({
    where: { id: { in: REMOVE.openHouses } },
    include: { _count: true },
  })
  for (const oh of openHouses) {
    for (const [relation, count] of Object.entries(oh._count)) add(count, `${relation} bij open dag "${oh.title}"`)
  }
  return blockers
}

export async function importCatalogue(prisma: PrismaClient, { dryRun }: { dryRun: boolean }) {
  const dbSchools = (await prisma.school.findMany()) as Row[]
  const dbPrograms = (await prisma.studyProgram.findMany()) as Row[]
  const oldSchools = legacy.schools as Record<string, Record<string, unknown>>
  const oldPrograms = legacy.programs as Record<string, Record<string, unknown>>

  const plan = {
    createSchools: [] as typeof SCHOOLS,
    updateSchools: [] as Update[],
    createPrograms: [] as typeof PROGRAMS,
    updatePrograms: [] as Update[],
    kept: [] as Update[],
    unknownRows: [] as string[],
  }

  // Scholen: eerst op ID, dan op afkorting of naam (scholen uit het adminpaneel hebben een ander ID).
  const schoolIds = new Map<string, string>()
  const usedSchools = new Set<string>()
  for (const school of SCHOOLS) {
    const row =
      dbSchools.find((r) => r.id === school.id) ??
      dbSchools.find((r) => norm(r.shortName) === norm(school.shortName) || norm(r.name) === norm(school.name))
    schoolIds.set(school.id, row?.id ?? school.id)
    if (!row) {
      plan.createSchools.push(school)
      continue
    }
    usedSchools.add(row.id)
    const { changes, kept } = compare(row, school, oldSchools[row.id])
    if (changes.length) plan.updateSchools.push({ id: row.id, label: school.shortName, changes })
    if (kept.length) plan.kept.push({ id: row.id, label: `school ${school.shortName}`, changes: kept })
  }

  // Opleidingen: eerst op ID, dan op naam en niveau binnen dezelfde school.
  const catalogueIds = new Set(PROGRAMS.map((p) => p.id))
  const usedPrograms = new Set<string>()
  for (const program of PROGRAMS) {
    const wanted = { ...program, schoolId: schoolIds.get(program.schoolId) ?? program.schoolId }
    const row =
      dbPrograms.find((r) => r.id === wanted.id) ??
      dbPrograms.find(
        (r) =>
          !catalogueIds.has(r.id) &&
          !usedPrograms.has(r.id) &&
          r.schoolId === wanted.schoolId &&
          norm(r.name) === norm(wanted.name) &&
          levelOf(r.description) === levelOf(wanted.description),
      )
    if (!row) {
      plan.createPrograms.push(wanted)
      continue
    }
    usedPrograms.add(row.id)
    const { changes, kept } = compare(row, wanted, oldPrograms[row.id])
    const label = `${program.name} (${levelOf(program.description)}, ${program.schoolId})`
    if (changes.length) plan.updatePrograms.push({ id: row.id, label, changes })
    if (kept.length) plan.kept.push({ id: row.id, label, changes: kept })
  }

  const remove = {
    schools: dbSchools.filter((r) => REMOVE.schools.includes(r.id)),
    programs: dbPrograms.filter((r) => REMOVE.programs.includes(r.id)),
    openHouses: await prisma.openHouse.findMany({ where: { id: { in: REMOVE.openHouses } } }),
  }
  for (const r of dbSchools) {
    if (!usedSchools.has(r.id) && !remove.schools.includes(r)) plan.unknownRows.push(`school ${r.name}`)
  }
  for (const r of dbPrograms) {
    if (!usedPrograms.has(r.id) && !remove.programs.includes(r)) plan.unknownRows.push(`opleiding ${r.name}`)
  }

  const blockers = await findBlockers(prisma)
  if (!dryRun) {
    if (blockers.length) throw new Error(`Niets gewijzigd. Eerst oplossen: ${blockers.join(', ')}`)
    const data = (u: Update) => Object.fromEntries(u.changes.map((c) => [c.field, c.to]))
    // Alles of niets: één transactie.
    await prisma.$transaction([
      prisma.school.createMany({ data: plan.createSchools }),
      ...plan.updateSchools.map((u) => prisma.school.update({ where: { id: u.id }, data: data(u) })),
      prisma.studyProgram.createMany({ data: plan.createPrograms }),
      ...plan.updatePrograms.map((u) => prisma.studyProgram.update({ where: { id: u.id }, data: data(u) })),
      prisma.openHouse.deleteMany({ where: { id: { in: REMOVE.openHouses } } }),
      prisma.studyProgram.deleteMany({ where: { id: { in: REMOVE.programs } } }),
      prisma.school.deleteMany({ where: { id: { in: REMOVE.schools } } }),
    ])
  }
  return { ...plan, remove, blockers }
}

type Result = Awaited<ReturnType<typeof importCatalogue>>

export function summarize(r: Result) {
  return [
    `Scholen: ${r.createSchools.length} nieuw, ${r.updateSchools.length} aangepast, ${r.remove.schools.length} verwijderd`,
    `Opleidingen: ${r.createPrograms.length} nieuw, ${r.updatePrograms.length} aangepast, ${r.remove.programs.length} verwijderd`,
    `Open dagen: ${r.remove.openHouses.length} verwijderd`,
  ].join('\n')
}

function printDetails(r: Result) {
  const short = (v: unknown) => {
    const text = v === null ? '(leeg)' : String(v).replace(/\s+/g, ' ')
    return text.length > 110 ? `${text.slice(0, 110)}…` : text
  }
  const section = (title: string, lines: string[]) => {
    if (lines.length) console.log(`\n== ${title} (${lines.length})\n${lines.join('\n')}`)
  }
  const updates = (list: Update[]) =>
    list.map((u) => `~ ${u.label}\n${u.changes.map((c) => `    ${c.field}: ${short(c.from)} -> ${short(c.to)}`).join('\n')}`)
  section('Nieuwe scholen', r.createSchools.map((s) => `+ ${s.name}`))
  section('Nieuwe opleidingen', r.createPrograms.map((p) => `+ ${p.name} (${p.schoolId})`))
  section('Aangepaste scholen', updates(r.updateSchools))
  section('Aangepaste opleidingen', updates(r.updatePrograms))
  section('Verwijderen', [
    ...r.remove.schools.map((s) => `- school ${s.name}`),
    ...r.remove.programs.map((p) => `- opleiding ${p.name}`),
    ...r.remove.openHouses.map((o) => `- open dag ${o.title}`),
  ])
  section('Behouden: door het team aangepast', updates(r.kept))
  section('Niet in de catalogus, blijft staan', r.unknownRows)
  section('BLOKKADES', r.blockers)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  loadEnv({ path: '.env.local', quiet: true })
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL ontbreekt in .env.local')
  const isLocal = url.includes('localhost') || url.includes('127.0.0.1')
  const adapter = new PrismaPg({ connectionString: url, ssl: isLocal ? false : { rejectUnauthorized: false } })
  const prisma = new PrismaClient({ adapter })
  const dryRun = !process.argv.includes('--apply')
  try {
    const result = await importCatalogue(prisma, { dryRun })
    printDetails(result)
    console.log(`\n${summarize(result)}`)
    console.log(dryRun ? '\nProefdraai: er is niets geschreven. Gebruik --apply om uit te voeren.' : '\nKlaar: opgeslagen.')
  } finally {
    await prisma.$disconnect()
  }
}
