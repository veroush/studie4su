# Studie4SU

Studie4SU is een website voor leerlingen en studenten in Suriname om studies te ontdekken, opleidingen te vergelijken, open dagen te bekijken en een studiekeuzequiz te doen. Studi, de AI-studiekeuzemaatje, beantwoordt vragen over opleidingen en scholen.

## Functies

- Scholen en opleidingen bekijken, met detailpagina's.
- Studiekeuzequiz met aanbevolen opleidingen.
- Opleidingen vergelijken.
- Favorieten opslaan (scholen, opleidingen, open dagen).
- Open dagen bekijken en je aanmelden als je ingelogd bent.
- Registreren, inloggen en wachtwoord vergeten.
- Studi, de AI-chat (Gemini), in het Nederlands en Engels.
- Adminpagina's voor scholen, opleidingen, quiz, open dagen, gebruikers en statistieken.

## Screenshots

<img width="1916" height="908" alt="Studie4SU-registrationpage" src="https://github.com/user-attachments/assets/49eff884-6fec-40f6-9b56-de18fe335c55" />
<img width="1918" height="911" alt="Studie4SU-loginpage" src="https://github.com/user-attachments/assets/930beedf-7b5d-4517-8bf0-60d2abcf6155" />
<img width="1896" height="8108" alt="Studie4SU-homepage" src="https://github.com/user-attachments/assets/b18888cf-a94e-45fe-9735-730c3749f5ba" />
<img width="1905" height="911" alt="Studie4SU-scholenpage" src="https://github.com/user-attachments/assets/8a7ae8a9-a287-46aa-bb06-78a6217baa50" />
<img width="1918" height="662" alt="Studie4SU-quizpage" src="https://github.com/user-attachments/assets/37bd7299-037c-4c63-b177-8208dd9f2493" />
<img width="1905" height="912" alt="Studie4SU-opendagenpage" src="https://github.com/user-attachments/assets/1ffbbc8e-d043-453c-aba0-21e6f487dd2e" />
<img width="1896" height="5950" alt="Studie4SU-aboutpage" src="https://github.com/user-attachments/assets/125a1fbf-1e63-48f1-acc3-e7e49d98bcd1" />

## Techniek

- TanStack Start (React 19) met Tailwind CSS
- Hono voor de API (`web/src/server`)
- Prisma met PostgreSQL
- Better Auth voor inloggen
- Google Gemini voor Studi

## Zelf starten (tutorial voor klasgenoten)

Alles gebeurt in de map `web`. Docker is niet verplicht: je kunt de database ook zonder Docker draaien (zie stap 4).

### 1. Wat je nodig hebt

| Programma | Waarvoor | Downloaden |
|---|---|---|
| Git | code ophalen | https://git-scm.com |
| Node.js 22 (LTS) | de site draaien | https://nodejs.org |
| pnpm | pakketten installeren | na Node.js: `corepack enable` (of `npm install -g pnpm`) |
| Database | PostgreSQL op je computer, een gratis online database, of Docker | zie stap 4 |

Controleer of het werkt: `node -v` moet 22 of hoger zijn en `pnpm -v` moet een versienummer laten zien.

### 2. De branch ophalen

Nog niet eerder gedownload:

```bash
git clone https://github.com/veroush/studie4su.git
cd studie4su
git checkout AI
```

Al eerder gedownload en je wilt de nieuwste versie:

```bash
git fetch
git checkout AI
git pull
```

Ga daarna naar de map `web`:

```bash
cd web
```

### 3. Je eigen `.env.local` maken

In dit bestand staan jouw wachtwoorden en keys. Het staat in `.gitignore`, dus Git neemt het nooit mee. Maak het **voordat** je pnpm install doet, want de installatie leest dit bestand.

```bash
# Windows (CMD of PowerShell)
copy .env.example .env.local

# Mac / Linux
cp .env.example .env.local
```

Open `.env.local` en vul in:

- `DATABASE_URL`: zie stap 4.
- `BETTER_AUTH_SECRET`: een lange willekeurige tekst. Maak er een met:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- `GEMINI_API_KEY` (alleen voor Studi): maak gratis een key op https://aistudio.google.com/apikey. Laat je dit leeg, dan werkt de rest van de site gewoon.

De andere regels kun je zo laten.

### 4. De database

Kies een van de drie opties.

**Optie A: Docker (het snelst als je Docker Desktop al hebt)**

1. Installeer en start Docker Desktop: https://www.docker.com/products/docker-desktop
2. Start de database vanuit de map `web`:
   ```bash
   docker compose up -d
   ```
   Dit maakt automatisch een PostgreSQL-database `studie4su` aan.
3. Zet in `.env.local`:
   ```
   DATABASE_URL="postgresql://studie4su:studie4su@localhost:5432/studie4su?schema=public"
   ```
4. Stoppen kan met `docker compose down`. Je gegevens blijven bewaard. Wil je helemaal opnieuw beginnen, gebruik dan `docker compose down -v`.

Draait er al een andere PostgreSQL op je computer, dan is poort 5432 bezet. Stop die dan eerst of kies optie B.

**Optie B: PostgreSQL op je eigen computer**

1. Installeer PostgreSQL en onthoud het wachtwoord dat je voor de gebruiker `postgres` instelt.
2. Maak een lege database met de naam `studie4su`, in pgAdmin (rechtermuisknop op Databases, Create) of zo:
   ```bash
   psql -U postgres -c "CREATE DATABASE studie4su;"
   ```
3. Zet in `.env.local`:
   ```
   DATABASE_URL="postgresql://postgres:JOUW_WACHTWOORD@localhost:5432/studie4su?schema=public"
   ```

**Optie C: gratis online database (Neon)**

1. Maak een account op https://neon.tech en maak een project.
2. Kopieer de connection string en plak die als `DATABASE_URL` in `.env.local`.

### 5. Installeren en de database vullen

```bash
pnpm install
pnpm db:deploy
pnpm db:seed
```

- `pnpm db:deploy` maakt de tabellen aan.
- `pnpm db:seed` zet scholen, opleidingen, quizvragen en open dagen erin.

### 6. Starten

```bash
pnpm dev
```

Open http://localhost:3000.

### 7. Admin worden (optioneel)

1. Maak een account op de site (registreren).
2. Voer `pnpm db:studio` uit. Het browservenster dat opent laat je de database bekijken en aanpassen.
3. Open de tabel `User` en verander bij jouw account `role` van `student` in `admin`.
4. Log opnieuw in.

## Handige commando's (in `web`)

| Commando | Wat het doet |
|---|---|
| `pnpm dev` | site starten op http://localhost:3000 |
| `pnpm test` | tests draaien |
| `pnpm build` | productiebuild maken |
| `pnpm db:studio` | database bekijken in de browser |
| `pnpm db:seed` | voorbeeldgegevens opnieuw laden |

## Problemen oplossen

| Melding of probleem | Oplossing |
|---|---|
| `pnpm install` geeft `DATABASE_URL` niet gevonden | `.env.local` ontbreekt of staat niet in `web`: doe stap 3 en probeer opnieuw. |
| `password authentication failed` | Het wachtwoord in `DATABASE_URL` klopt niet met dat van PostgreSQL. |
| `database "studie4su" does not exist` | Je hebt de lege database nog niet gemaakt (stap 4B). Bij Docker: staat Docker Desktop aan en heb je `docker compose up -d` gedaan? |
| `port is already allocated` (Docker) | Poort 5432 is bezet door een andere PostgreSQL. Stop die of gebruik optie B of C. |
| Poort 3000 is bezet | Sluit het andere programma dat poort 3000 gebruikt. |
| Studi geeft geen antwoord | Controleer `GEMINI_API_KEY`. Staat die goed, dan is Google soms even druk: wacht een minuut en probeer opnieuw. |

## Veilig werken met Git

- Zet nooit wachtwoorden of keys in een bestand dat je commit. Alleen `.env.local` is daarvoor bedoeld, en dat bestand wordt genegeerd.
- Voor je pusht: kijk met `git status` of er geen `.env.local` of `.env` tussen staat.
- Heb je per ongeluk toch een key of wachtwoord gepusht? Haal het niet alleen uit de code weg, maar vervang de key of het wachtwoord, want de oude staat nog in de geschiedenis.

## Projectmap

```text
studie4su/
├── docs/            # documentatie
└── web/
    ├── docker-compose.yml  # optioneel: lokale PostgreSQL via Docker
    ├── prisma/      # databaseschema, migraties en seed
    ├── public/      # afbeeldingen en andere vaste bestanden
    ├── src/
    │   ├── components/   # onderdelen van de pagina's (ook de Studi-chat)
    │   ├── routes/       # de pagina's
    │   ├── server/       # API (Hono): scholen, opleidingen, quiz, AI, admin
    │   └── lib/          # hulpfuncties (inloggen, taal, e-mail)
    └── .env.example      # voorbeeld van .env.local
```
