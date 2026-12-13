# Multiverse Timeline

A fan-made, non-commercial, scroll-driven MCU watch tracker built with Next.js App Router, TypeScript, Tailwind CSS, GSAP (`ScrollTrigger`, `Flip`), Lenis, Framer Motion, Zustand, and the TMDB API.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` in the project root with your TMDB and MongoDB credentials:
   ```env
   TMDB_API_KEY=your_tmdb_v3_api_key
   TMDB_READ_TOKEN=your_tmdb_v4_read_access_token
   MONGODB_URI=mongodb://127.0.0.1:27017/multiverse_timeline
   MONGODB_DB=multiverse_timeline
   ```
3. To view data in **MongoDB Compass**, make sure MongoDB Server is running locally and connect to `mongodb://127.0.0.1:27017` — the app automatically creates and syncs two collections inside `multiverse_timeline`:
   - `movies`: All 88 TMDB-enriched MCU, X-Men Universe, and Legacy entries
   - `visitors`: Every site visitor's session, watched titles, ratings, and preferences
4. Run the development server:
   ```bash
   npm run dev
   ```
   Or build and run in production:
   ```bash
   npm run build
   npm run start
   ```

## Keyboard Shortcuts
- `Cmd/Ctrl + K` or `/`: Open Command Palette (search titles, phases, and sections)
- `W`: Toggle watched on the selected title
- `R`: Open full detail & rating modal for the selected title
- `←` / `→`: Navigate previous / next title

## Legal & Attribution
- Fan-made and non-commercial. Not affiliated with or endorsed by Marvel Studios or The Walt Disney Company.
- This product uses the TMDB API but is not endorsed or certified by TMDB.
