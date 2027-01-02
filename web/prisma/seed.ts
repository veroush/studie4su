// prisma/seed.ts
// Ported from the v1 (MySQL) seed script — same schools/programs/
// questions/open-houses data, adapted to this project's ESM +
// Prisma 7 driver-adapter conventions (matches src/db.ts).
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { PROGRAMS, SCHOOLS } from './catalogue'
import { importCatalogue, summarize } from './import-catalogue'

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
})

const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding database...');

  // ── Scholen en opleidingen ───────────────────────────────
  // Staan in prisma/catalogue.ts, met bronnen. Handmatige aanpassingen blijven staan.
  const imported = await importCatalogue(prisma, { dryRun: false });
  console.log(summarize(imported));

  // ── Raksha: 6 open houses with stable string IDs ─────────────
  // Using stable IDs (not auto-generated cuids) so favorites work
  // correctly even when API is unavailable and FALLBACK_EVENTS is used.
  const openHouses = [
    {
      id:          'oh_adekus_march',
      title:       'Open Dag AdeKUS',
      schoolId:    'school_adekus',
      date:        new Date('2026-03-14T10:00:00'),
      location:    'Leysweg 86, Paramaribo',
      description: 'Ontdek alle universitaire opleidingen en spreek met docenten en studenten van AdeKUS. Rondleidingen door de campus zijn beschikbaar.',
      isOnline:    false,
      isActive:    true,
    },
    {
      id:          'oh_iol_march',
      title:       'Open Dag IOL',
      schoolId:    'school_iol',
      date:        new Date('2026-03-28T10:00:00'),
      location:    'Dr. Sophie Redmondstraat, Paramaribo',
      description: 'Leer alles over de lerarenopleiding. Spreek met studenten en docenten over het vak en de toekomstmogelijkheden.',
      isOnline:    false,
      isActive:    true,
    },
    {
      id:          'oh_covab_april',
      title:       'Open Dag COVAB',
      schoolId:    'school_covab',
      date:        new Date('2026-04-11T09:00:00'),
      location:    'Flustraat 8, Paramaribo',
      description: 'Ontdek de opleidingen in de verpleegkunde en de zorg. Spreek met studenten en docenten van COVAB.',
      isOnline:    false,
      isActive:    true,
    },
    {
      id:          'oh_ptc_april',
      title:       'Open Dag PTC',
      schoolId:    'school_ptc',
      date:        new Date('2026-04-25T09:00:00'),
      location:    'Meerzorgweg, Paramaribo',
      description: 'Bekijk de technische opleidingen van PTC. Demonstraties van leerlingen in de werkplaatsen en ateliers.',
      isOnline:    false,
      isActive:    true,
    },
    {
      id:          'oh_igsr_may',
      title:       'Open Dag IGSR',
      schoolId:    'school_igsr',
      date:        new Date('2026-05-09T10:00:00'),
      location:    'Paramaribo',
      description: 'Open dag van IGSR. Ontmoet de studenten en docenten en leer meer over de beschikbare HBO-programma\'s.',
      isOnline:    false,
      isActive:    true,
    },
    {
      id:          'oh_adekus_may',
      title:       'Open Dag AdeKUS — Internationaal',
      schoolId:    'school_adekus',
      date:        new Date('2026-05-23T09:00:00'),
      location:    'Leysweg 86, Paramaribo',
      description: 'Tweede open dag van AdeKUS gericht op internationale studenten en samenwerkingsprogramma\'s.',
      isOnline:    false,
      isActive:    true,
    },
  ];

  for (const oh of openHouses) {
    await prisma.openHouse.upsert({
      where:  { id: oh.id },
      update: oh,
      create: oh,
    });
    console.log(`  ✅ Open house: ${oh.title}`);
  }

// ── Quiz Questions & Answer Options ─────────────────────────
  // Questions of the former traditional quiz. The Studi Quiz only uses the
  // options of q_diplomas, for its first question. Uses stable string IDs so
  // re-running the seed is always safe (upsert).
  // textEn = English translation, text = Dutch (NL) default.
  // weights = cluster scoring map of the former quiz, no longer used.

  const questions = [
    {
      id:        'q_diplomas',
      text:      'Welke diploma\'s heb jij behaald?',
      textEn:    'Which diplomas have you completed?',
      type:      'multiple',
      orderIndex: 1,
      options: [
        { id: 'qa_diplomas_1', text: 'MULO',                   textEn: 'MULO',                  weights: {} },
        { id: 'qa_diplomas_2', text: 'LBO / LTO',              textEn: 'LBO / LTO',             weights: {} },
        { id: 'qa_diplomas_3', text: 'HAVO',                   textEn: 'HAVO',                  weights: {} },
        { id: 'qa_diplomas_4', text: 'VWO',                    textEn: 'VWO',                   weights: {} },
        { id: 'qa_diplomas_5', text: 'MBO',                    textEn: 'MBO',                   weights: {} },
        { id: 'qa_diplomas_6', text: 'HBO',                    textEn: 'HBO',                   weights: {} },
        { id: 'qa_diplomas_7', text: 'Universitair diploma',   textEn: 'University degree',     weights: {} },
        { id: 'qa_diplomas_8', text: 'NATIN diploma',          textEn: 'NATIN diploma',         weights: {} },
        { id: 'qa_diplomas_9', text: 'Geen diploma',           textEn: 'No diploma',            weights: {} },
      ],
    },
    {
      id:        'q_certificates',
      text:      'Heb je certificaten of extra opleidingen gevolgd?',
      textEn:    'Do you have any certificates or extra training?',
      type:      'multiple',
      orderIndex: 2,
      options: [
        { id: 'qa_cert_1', text: 'ICT certificaten (bijv. CISCO, CompTIA)',    textEn: 'ICT certificates (e.g. CISCO, CompTIA)',         weights: { TECH: 2 } },
        { id: 'qa_cert_2', text: 'Talenopleidingen (bijv. Engels, Spaans)',    textEn: 'Language courses (e.g. English, Spanish)',       weights: { SOC: 1, EDU: 1 } },
        { id: 'qa_cert_3', text: 'Bedrijfskunde / Management cursus',          textEn: 'Business / Management course',                  weights: { BUS: 2 } },
        { id: 'qa_cert_4', text: 'Gezondheidszorg cursus',                     textEn: 'Healthcare course',                             weights: { MED: 2 } },
        { id: 'qa_cert_5', text: 'Technische cursus (bijv. lassen, elektra)',  textEn: 'Technical course (e.g. welding, electrical)',    weights: { TECH: 2 } },
        { id: 'qa_cert_6', text: 'Landbouw / Natuur cursus',                   textEn: 'Agriculture / Nature course',                   weights: { SCI: 2 } },
        { id: 'qa_cert_7', text: 'Juridische / Bestuurskunde cursus',          textEn: 'Legal / Public Administration course',          weights: { LAW: 2 } },
        { id: 'qa_cert_8', text: 'Onderwijscursus / Pedagogie',                textEn: 'Education course / Pedagogy',                   weights: { EDU: 2 } },
        { id: 'qa_cert_9', text: 'Geen certificaten',                          textEn: 'No certificates',                               weights: {} },
      ],
    },
    {
      id:        'q_educationstatus',
      text:      'Wat is jouw huidige situatie?',
      textEn:    'What is your current situation?',
      type:      'single',
      orderIndex: 3,
      options: [
        { id: 'qa_edu_1', text: 'Ik studeer momenteel',                          textEn: 'I am currently studying',                        weights: {} },
        { id: 'qa_edu_2', text: 'Ik heb mijn studie net afgerond',               textEn: 'I recently finished my studies',                  weights: {} },
        { id: 'qa_edu_3', text: 'Ik werk en wil verder studeren',                textEn: 'I am working and want to continue studying',      weights: {} },
        { id: 'qa_edu_4', text: 'Ik ben op zoek naar mijn eerste studie',        textEn: 'I am looking for my first study program',         weights: {} },
        { id: 'qa_edu_5', text: 'Ik wil wisselen van studierichting',            textEn: 'I want to change my field of study',              weights: {} },
      ],
    },
    {
      id:        'q_interests',
      text:      'Wat zijn jouw interesses?',
      textEn:    'What are your interests?',
      type:      'multiple',
      orderIndex: 4,
      options: [
        { id: 'qa_int_1', text: 'Technologie en computers',                   textEn: 'Technology and computers',          weights: { TECH: 3 } },
        { id: 'qa_int_2', text: 'Gezondheidszorg en medisch',                 textEn: 'Healthcare and medical',            weights: { MED: 3 } },
        { id: 'qa_int_3', text: 'Economie en business',                       textEn: 'Economics and business',            weights: { BUS: 3 } },
        { id: 'qa_int_4', text: 'Onderwijs en jongeren',                      textEn: 'Education and youth',               weights: { EDU: 3 } },
        { id: 'qa_int_5', text: 'Natuur en milieu',                           textEn: 'Nature and environment',            weights: { SCI: 3 } },
        { id: 'qa_int_6', text: 'Recht en bestuur',                           textEn: 'Law and governance',                weights: { LAW: 3 } },
        { id: 'qa_int_7', text: 'Kunst en creatief',                          textEn: 'Art and creative work',             weights: { SOC: 2 } },
        { id: 'qa_int_8', text: 'Landbouw en biologie',                       textEn: 'Agriculture and biology',           weights: { SCI: 2, TECH: 1 } },
        { id: 'qa_int_9', text: 'Sociale wetenschappen en hulpverlening',     textEn: 'Social sciences and welfare',       weights: { SOC: 3 } },
      ],
    },
    {
      id:        'q_subjectstrengths',
      text:      'In welke vakken ben jij sterk?',
      textEn:    'Which subjects are you strong in?',
      type:      'multiple',
      orderIndex: 5,
      options: [
        { id: 'qa_sub_1',  text: 'Wiskunde',                        textEn: 'Mathematics',                  weights: { TECH: 2, SCI: 2, BUS: 1 } },
        { id: 'qa_sub_2',  text: 'Informatica / Computer Science',  textEn: 'Computer Science / ICT',       weights: { TECH: 3 } },
        { id: 'qa_sub_3',  text: 'Biologie',                        textEn: 'Biology',                      weights: { MED: 2, SCI: 3 } },
        { id: 'qa_sub_4',  text: 'Scheikunde',                      textEn: 'Chemistry',                    weights: { SCI: 3, MED: 1 } },
        { id: 'qa_sub_5',  text: 'Natuur- en Scheikunde',           textEn: 'Physics',                      weights: { TECH: 2, SCI: 2 } },
        { id: 'qa_sub_6',  text: 'Economie',                        textEn: 'Economics',                    weights: { BUS: 3 } },
        { id: 'qa_sub_7',  text: 'Geschiedenis',                    textEn: 'History',                      weights: { SOC: 2, LAW: 1 } },
        { id: 'qa_sub_8',  text: 'Talen (Nederlands, Engels)',      textEn: 'Languages (Dutch, English)',   weights: { SOC: 2, EDU: 2, LAW: 1 } },
        { id: 'qa_sub_9',  text: 'Aardrijkskunde',                  textEn: 'Geography',                    weights: { SCI: 2 } },
        { id: 'qa_sub_10', text: 'Maatschappijleer',                textEn: 'Social Studies',               weights: { SOC: 2, LAW: 2, EDU: 1 } },
      ],
    },
    {
      id:        'q_learningstyle',
      text:      'Hoe leer jij het liefst?',
      textEn:    'How do you prefer to learn?',
      type:      'single',
      orderIndex: 6,
      options: [
        { id: 'qa_ls_1', text: 'Praktisch: met mijn handen werken en direct toepassen', textEn: 'Practically: hands-on and direct application',      weights: { TECH: 1, MED: 1 } },
        { id: 'qa_ls_2', text: 'Theoretisch: lezen, schrijven en analyseren',           textEn: 'Theoretically: reading, writing and analysis',       weights: { SOC: 1, LAW: 1, SCI: 1 } },
        { id: 'qa_ls_3', text: 'Mix van theorie en praktijk',                           textEn: 'Mix of theory and practice',                         weights: { BUS: 1, EDU: 1 } },
        { id: 'qa_ls_4', text: 'Door samenwerken in groepsverband',                     textEn: 'Through collaboration in groups',                     weights: { SOC: 1, EDU: 1 } },
        { id: 'qa_ls_5', text: 'Door opdrachten zelfstandig uit te voeren',             textEn: 'By completing tasks independently',                   weights: { TECH: 1, SCI: 1 } },
      ],
    },
    {
      id:        'q_preferredfield',
      text:      'In welk werkveld wil jij later werken?',
      textEn:    'Which field do you want to work in?',
      type:      'single',
      orderIndex: 7,
      options: [
        { id: 'qa_pf_1', text: 'ICT en Technologie',               textEn: 'ICT and Technology',                    weights: { TECH: 5 } },
        { id: 'qa_pf_2', text: 'Gezondheidszorg en Medisch',       textEn: 'Healthcare and Medical',                weights: { MED: 5 } },
        { id: 'qa_pf_3', text: 'Business en Economie',             textEn: 'Business and Economics',                weights: { BUS: 5 } },
        { id: 'qa_pf_4', text: 'Onderwijs en Pedagogie',           textEn: 'Education and Pedagogy',                weights: { EDU: 5 } },
        { id: 'qa_pf_5', text: 'Natuur- en Milieuwetenschappen',   textEn: 'Natural and Environmental Sciences',    weights: { SCI: 5 } },
        { id: 'qa_pf_6', text: 'Recht en Bestuur',                 textEn: 'Law and Governance',                    weights: { LAW: 5 } },
        { id: 'qa_pf_7', text: 'Landbouw en Biologie',             textEn: 'Agriculture and Biology',               weights: { SCI: 4, TECH: 1 } },
        { id: 'qa_pf_8', text: 'Sociale Wetenschappen',            textEn: 'Social Sciences',                       weights: { SOC: 5 } },
      ],
    },
    {
      id:        'q_careerdirection',
      text:      'Wat is voor jou het belangrijkst in je toekomstige carrière?',
      textEn:    'What matters most to you in your future career?',
      type:      'single',
      orderIndex: 8,
      options: [
        { id: 'qa_cd_1', text: 'Hoog salaris en carrièremogelijkheden',  textEn: 'High salary and career opportunities',   weights: { BUS: 2, TECH: 1 } },
        { id: 'qa_cd_2', text: 'Mensen helpen en sociaal werk doen',     textEn: 'Helping people and social work',         weights: { MED: 2, SOC: 2 } },
        { id: 'qa_cd_3', text: 'Creatief en innovatief werk',            textEn: 'Creative and innovative work',           weights: { TECH: 1, SOC: 1 } },
        { id: 'qa_cd_4', text: 'Maatschappelijke impact maken',          textEn: 'Making a social impact',                 weights: { SOC: 2, EDU: 1, LAW: 1 } },
        { id: 'qa_cd_5', text: 'Stabiliteit en zekerheid',               textEn: 'Stability and security',                 weights: { EDU: 1, LAW: 1, BUS: 1 } },
        { id: 'qa_cd_6', text: 'Ondernemerschap en vrijheid',            textEn: 'Entrepreneurship and freedom',           weights: { BUS: 2 } },
      ],
    },
  ];

  for (const q of questions) {
    // Upsert the question row
    await prisma.question.upsert({
      where:  { id: q.id },
      update: { text: q.text, textEn: q.textEn, type: q.type, orderIndex: q.orderIndex },
      create: { id: q.id, text: q.text, textEn: q.textEn, type: q.type, orderIndex: q.orderIndex },
    });

    // Upsert each answer option for this question
    for (const opt of q.options) {
      await prisma.answerOption.upsert({
        where:  { id: opt.id },
        update: { text: opt.text, textEn: opt.textEn, weights: opt.weights, questionId: q.id },
        create: { id: opt.id, text: opt.text, textEn: opt.textEn, weights: opt.weights, questionId: q.id },
      });
    }
    console.log(`  ✅ Question: ${q.text.substring(0, 40)}...`);
  }

  // ── About Us content ─────────────────────────────────────────
  // Added: seeds the aboutUs field into AdminSettings so the
  // about page can fetch it dynamically instead of being hardcoded.
  // Images are filenames only, resolved to /img/<filename> on the frontend.
  // Re-running the seed is safe — upsert will update if row exists.
  const existingSettings = await prisma.adminSettings.findFirst();
  if (existingSettings) {
    await prisma.adminSettings.update({
      where: { id: existingSettings.id },
      data: {
        aboutUs: {
          hero: {
            p1: "Het kiezen van de juiste school of studierichting kan verwarrend zijn. Informatie is vaak verspreid over verschillende websites, social-mediapagina's of is simpelweg moeilijk te vinden. Als studenten hebben wij zelf ervaren hoe lastig het kan zijn om een duidelijk overzicht te krijgen van de opleidingsmogelijkheden in Suriname.",
            p2: "Daarom hebben wij Studie4SU ontwikkeld — een platform dat het verkennen van scholen en studierichtingen eenvoudiger maakt. Onze website brengt informatie samen op één plek, waardoor studenten gemakkelijk scholen in Suriname kunnen zoeken, hun opties kunnen bekijken en zelfs een studiekeuzequiz kunnen doen om te ontdekken welke richting het beste bij hen past.",
            p3: "Wat begon als een schoolproject groeide al snel uit tot een gezamenlijk doel: iets bouwen dat echt nuttig kan zijn voor toekomstige studenten. Door design, ontwikkeling en databasebeheer te combineren, hebben wij samen een platform gecreëerd dat studenten helpt beter geïnformeerde keuzes te maken over hun opleiding.",
            p4: "Studie4SU is niet zomaar een website — het is onze manier om studenten te helpen de eerste stap richting hun toekomst te zetten."
          },
          team: [
            {
              name:  "Valentino Amatsaleh",
              role:  "UI Designer • Animator • Frontend Developer",
              image: "Valentino.svg",
              bio:   "Valentino was verantwoordelijk voor het ontwerpen van de visuele ervaring van de website. Hij ontwikkelde de gebruikersinterface, animaties en interactieve elementen die het platform aantrekkelijk en gebruiksvriendelijk maken. Door te focussen op gebruiksgemak en een modern ontwerp zorgde hij ervoor dat studenten soepel door de website kunnen navigeren en eenvoudig de beschikbare scholen en studierichtingen kunnen ontdekken."
            },
            {
              name:  "Veroushka Ramjiawan",
              role:  "Backend Developer • Frontend Developer",
              image: "Veroushka.svg",
              bio:   "Veroushka werkte aan de kernfunctionaliteiten van de website. Door zowel backend- als frontend-onderdelen te ontwikkelen, hielp zij de gebruikersinterface te verbinden met het systeem achter de website. Haar werk zorgt ervoor dat zoekfuncties, quizzes en andere onderdelen soepel werken en de juiste informatie aan gebruikers tonen."
            },
            {
              name:  "Raksha Doerga",
              role:  "Database Designer • Backend Developer",
              image: "Raksha.svg",
              bio:   "Raksha zorgde ervoor dat de gegevens op het platform niet meer vaststonden in de code, maar rechtstreeks uit de database worden opgehaald. Hij koppelde verschillende pagina's en functies correct aan de database, zodat alles goed samenwerkt. Hierdoor is de inhoud makkelijk aan te passen zonder dat er iets in de code hoeft te worden gewijzigd. Dankzij zijn werk is het platform stabieler, overzichtelijker en klaar voor de toekomst."
            },
            {
              name:  "Amerie Gardt",
              role:  "Project Manager",
              image: "Amerie.svg",
              bio:   "Amerie speelde een belangrijke rol in het organiseren en begeleiden van de ontwikkeling van het project. Als projectmanager was zij verantwoordelijk voor het plannen van taken, het opstellen van doelen en het ervoor zorgen dat het team gedurende het ontwikkelingsproces op schema bleef. Door de workflow te coördineren en de voortgang te bewaken, zorgde zij ervoor dat elk onderdeel van het project op tijd werd afgerond en dat het team efficiënt naar het eindresultaat toewerkte."
            }
          ]
        }
      }
    });
    console.log('  ✅ AdminSettings: aboutUs seeded');
  } else {
    await prisma.adminSettings.create({
      data: {
        language:      { available: ["dutch", "english"], default: "dutch" },
        platform:      { name: "Studiekeuzegids Suriname", contactEmail: "", supportEmail: "", tagline: "" },
        features:      { enableFavorites: true, enableComparison: true, enableQuiz: true, enableOpenHouse: true },
        notifications: { email: false, dailySummary: false },
        data:          { retentionPeriod: "90" },
        aboutUs: {
          hero: {
            p1: "Het kiezen van de juiste school of studierichting kan verwarrend zijn. Informatie is vaak verspreid over verschillende websites, social-mediapagina's of is simpelweg moeilijk te vinden. Als studenten hebben wij zelf ervaren hoe lastig het kan zijn om een duidelijk overzicht te krijgen van de opleidingsmogelijkheden in Suriname.",
            p2: "Daarom hebben wij Studie4SU ontwikkeld — een platform dat het verkennen van scholen en studierichtingen eenvoudiger maakt. Onze website brengt informatie samen op één plek, waardoor studenten gemakkelijk scholen in Suriname kunnen zoeken, hun opties kunnen bekijken en zelfs een studiekeuzequiz kunnen doen om te ontdekken welke richting het beste bij hen past.",
            p3: "Wat begon als een schoolproject groeide al snel uit tot een gezamenlijk doel: iets bouwen dat echt nuttig kan zijn voor toekomstige studenten. Door design, ontwikkeling en databasebeheer te combineren, hebben wij samen een platform gecreëerd dat studenten helpt beter geïnformeerde keuzes te maken over hun opleiding.",
            p4: "Studie4SU is niet zomaar een website — het is onze manier om studenten te helpen de eerste stap richting hun toekomst te zetten."
          },
          team: [
            { name: "Valentino Amatsaleh", role: "UI Designer • Animator • Frontend Developer", image: "Valentino.svg", bio: "Valentino was verantwoordelijk voor het ontwerpen van de visuele ervaring van de website. Hij ontwikkelde de gebruikersinterface, animaties en interactieve elementen die het platform aantrekkelijk en gebruiksvriendelijk maken. Door te focussen op gebruiksgemak en een modern ontwerp zorgde hij ervoor dat studenten soepel door de website kunnen navigeren en eenvoudig de beschikbare scholen en studierichtingen kunnen ontdekken." },
            { name: "Veroushka Ramjiawan", role: "Backend Developer • Frontend Developer",       image: "Veroushka.svg", bio: "Veroushka werkte aan de kernfunctionaliteiten van de website. Door zowel backend- als frontend-onderdelen te ontwikkelen, hielp zij de gebruikersinterface te verbinden met het systeem achter de website. Haar werk zorgt ervoor dat zoekfuncties, quizzes en andere onderdelen soepel werken en de juiste informatie aan gebruikers tonen." },
            { name: "Raksha Doerga",       role: "Database Designer • Backend Developer",        image: "Raksha.svg",    bio: "Raksha ontwierp en structureerde de database die het platform aandrijft. Hij verzamelde en organiseerde informatie over verschillende scholen en studierichtingen, zodat deze efficiënt kan worden doorzocht en weergegeven. Dankzij zijn werk kunnen gebruikers snel en gemakkelijk betrouwbare informatie vinden over onderwijsopties in Suriname." },
            { name: "Amerie Gardt",        role: "Project Manager",                              image: "Amerie.svg",    bio: "Amerie speelde een belangrijke rol in het organiseren en begeleiden van de ontwikkeling van het project. Als projectmanager was zij verantwoordelijk voor het plannen van taken, het opstellen van doelen en het ervoor zorgen dat het team gedurende het ontwikkelingsproces op schema bleef. Door de workflow te coördineren en de voortgang te bewaken, zorgde zij ervoor dat elk onderdeel van het project op tijd werd afgerond en dat het team efficiënt naar het eindresultaat toewerkte." }
          ]
        }
      }
    });
    console.log('  ✅ AdminSettings: created with aboutUs');
  }

  console.log(`\n🎉 Done! ${SCHOOLS.length} schools + ${PROGRAMS.length} programs + ${openHouses.length} open houses seeded.`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })