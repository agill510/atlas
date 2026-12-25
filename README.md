# Atlas

**Travel archive.** Atlas is a globe you fill in: the countries you have been to, when, and how far that is from home.

[Open the live app](https://atlas.anmolgill.cv) · [Case study](https://anmolgill.cv/work/apps/atlas)

![Screenshots](docs/screenshots.png)

## What it does

- A 3D globe you can spin, zoom and tap.
- All 197 countries, with search and a been / want list.
- Trips by month and year, with the cities you went to and your age at the time.
- Local time, distance from home and a photo for each country.
- Stats by continent, and CSV import and export.
- Works without a connection. Signing in adds sync between devices.

**Look:** Swiss instrument panel: Michroma, white on dark blue.

## Run it

You need Node 22 or newer.

```bash
git clone https://github.com/agill510/atlas.git
cd atlas
npm install
npm run web        # in the browser, with sample data
npm start          # then scan the code with Expo Go
```

## Set it up for real

Copy `.env.example` to `.env`. Everything in it is optional.

### Accounts and sync

Accounts use [Supabase](https://supabase.com): a six-digit code by email, and one private row per person protected by row-level security.

1. Create a Supabase project and run `supabase/001_app_state.sql` in its SQL editor.
2. Put the project URL and publishable key in `.env`.
3. In Supabase, add `{{ .Token }}` to the Magic Link email template so the email contains the code.
4. For EAS builds, add the same variables to your EAS environment.

### Build for the web

```bash
pip install pillow
npm run build:web  # writes an installable site to web-app/
```

The web build asks for an account, so set up Supabase first. If you publish your own version, change the bundle ids in `app.json` and the privacy, terms and support links in `src/ui/Legal.tsx`.

## Find your way around

Expo SDK 58, React Native and TypeScript. One codebase for iPhone, Android and web.

- `src/App.tsx`: app shell and tabs
- `src/screens/`: one file per screen
- `src/ui/`: theme, shared components and motion
- `src/lib/`: data, stats, storage and sync
- `src/ui/Globe.tsx`: the globe, drawn with d3-geo and react-native-svg
- `gen/`: scripts that build the country, border and city data in `src/lib`

```bash
npm test
npm run typecheck
npm run lint
```

## License

The code is under the [MIT License](LICENSE). Data, fonts and services from other people keep their own terms: see [NOTICE.md](NOTICE.md).

The Atlas name and logo identify the original app. Please use your own if you publish a version.

Made by [Anmol Gill](https://anmolgill.cv).
