export type ThemeMode = "dark-cosmic" | "bright-glow";

export interface PhaseFeaturedEntry {
  title: string;
  year: string;
  format: "Film" | "Series" | "Special" | "Animated";
  note: string;
}

export interface PhaseTheme {
  phase: number;
  chapter: string;
  label: string;
  saga: "Infinity Saga" | "Multiverse Saga";
  years: string;
  tagline: string;
  summary: string;
  motif: string;
  turningPoint: string;
  featured: PhaseFeaturedEntry[];
  dark: {
    bg: string;
    accent: string;
    accentSecondary: string;
    glow: string;
  };
  bright: {
    bg: string;
    accent: string;
    accentSecondary: string;
    glow: string;
  };
}

export const PHASE_THEMES: PhaseTheme[] = [
  {
    phase: 1,
    chapter: "01",
    label: "Phase One",
    saga: "Infinity Saga",
    years: "2008 – 2012",
    tagline: "The Tesseract awakens & Earth's Mightiest assemble.",
    summary:
      "From Tony Stark forging the Mark I in captivity to the Chitauri invasion of New York, six standalone origin threads converge into one unified cinematic universe.",
    motif: "Space Stone · Arc Reactor Gold",
    turningPoint: "The Battle of New York proves Earth is no longer alone.",
    featured: [
      { title: "Iron Man", year: "2008", format: "Film", note: "The spark that launched the MCU" },
      { title: "Thor", year: "2011", format: "Film", note: "Asgard & the Nine Realms enter Earth's orbit" },
      { title: "Captain America: The First Avenger", year: "2011", format: "Film", note: "WWII Super-Soldier & the Tesseract" },
      { title: "The Avengers", year: "2012", format: "Film", note: "First full team crossover event" },
    ],
    dark: {
      bg: "#090608",
      accent: "#ef4444",
      accentSecondary: "#f59e0b",
      glow: "rgba(239, 68, 68, 0.45)",
    },
    bright: {
      bg: "#fdf6f4",
      accent: "#dc2626",
      accentSecondary: "#d97706",
      glow: "rgba(220, 38, 38, 0.25)",
    },
  },
  {
    phase: 2,
    chapter: "02",
    label: "Phase Two",
    saga: "Infinity Saga",
    years: "2013 – 2015",
    tagline: "Fractured trust, cosmic outlaws, and the birth of Ultron.",
    summary:
      "S.H.I.E.L.D. collapses from within, the Guardians of the Galaxy blow open the cosmic frontier, and Tony Stark's hubris births Sokovia's fall.",
    motif: "Mind & Reality Stones · S.H.I.E.L.D. Cobalt",
    turningPoint: "Hydra's infiltration shatters the old order; the Avengers go independent.",
    featured: [
      { title: "Captain America: The Winter Soldier", year: "2014", format: "Film", note: "Political thriller that topples S.H.I.E.L.D." },
      { title: "Guardians of the Galaxy", year: "2014", format: "Film", note: "Cosmic expansion & Power Stone reveal" },
      { title: "Avengers: Age of Ultron", year: "2015", format: "Film", note: "Sokovia, Vision, and Scarlet Witch" },
      { title: "Ant-Man", year: "2015", format: "Film", note: "Introduces the Quantum Realm" },
    ],
    dark: {
      bg: "#040812",
      accent: "#38bdf8",
      accentSecondary: "#2563eb",
      glow: "rgba(56, 189, 248, 0.45)",
    },
    bright: {
      bg: "#f2f8fd",
      accent: "#0284c7",
      accentSecondary: "#2563eb",
      glow: "rgba(2, 132, 199, 0.24)",
    },
  },
  {
    phase: 3,
    chapter: "03",
    label: "Phase Three",
    saga: "Infinity Saga",
    years: "2016 – 2019",
    tagline: "Civil fracture, six Infinity Stones, and the Endgame.",
    summary:
      "The Sokovia Accords split the team just as Wakanda, Kamar-Taj, and Asgard's twilight converge—culminating in Thanos's Snap and the five-year Time Heist.",
    motif: "Soul & Time Stones · Thanos Violet",
    turningPoint: "Half of all life vanishes—then returns in the Battle of Earth.",
    featured: [
      { title: "Captain America: Civil War", year: "2016", format: "Film", note: "Avengers fracture; Spider-Man & Black Panther debut" },
      { title: "Black Panther", year: "2018", format: "Film", note: "Wakanda steps onto the world stage" },
      { title: "Avengers: Infinity War", year: "2018", format: "Film", note: "Thanos claims all six Infinity Stones" },
      { title: "Avengers: Endgame", year: "2019", format: "Film", note: "The culmination of an 11-year saga" },
    ],
    dark: {
      bg: "#090512",
      accent: "#a855f7",
      accentSecondary: "#7c3aed",
      glow: "rgba(168, 85, 247, 0.48)",
    },
    bright: {
      bg: "#f7f3fd",
      accent: "#9333ea",
      accentSecondary: "#6d28d9",
      glow: "rgba(147, 51, 234, 0.24)",
    },
  },
  {
    phase: 4,
    chapter: "04",
    label: "Phase Four",
    saga: "Multiverse Saga",
    years: "2021 – 2022",
    tagline: "Grief fractures reality and the Sacred Timeline branches.",
    summary:
      "Disney+ expands the canvas with intimate character studies while Loki cracks open the Sacred Timeline, Spider-Men cross worlds, and the Scarlet Witch bends universes.",
    motif: "Sacred Timeline Branches · TVA Teal",
    turningPoint: "He Who Remains falls; infinite timeline branches erupt simultaneously.",
    featured: [
      { title: "WandaVision", year: "2021", format: "Series", note: "Westview Hex & the birth of the Scarlet Witch" },
      { title: "Loki (Season 1)", year: "2021", format: "Series", note: "The TVA & the Multiverse unleashes" },
      { title: "Spider-Man: No Way Home", year: "2021", format: "Film", note: "Three Spider-Men collide across realities" },
      { title: "Werewolf by Night", year: "2022", format: "Special", note: "Supernatural corner of the MCU" },
    ],
    dark: {
      bg: "#040c0d",
      accent: "#14b8a6",
      accentSecondary: "#06b6d4",
      glow: "rgba(20, 184, 166, 0.45)",
    },
    bright: {
      bg: "#f1fbf9",
      accent: "#0d9488",
      accentSecondary: "#0891b2",
      glow: "rgba(13, 148, 136, 0.24)",
    },
  },
  {
    phase: 5,
    chapter: "05",
    label: "Phase Five",
    saga: "Multiverse Saga",
    years: "2023 – 2025",
    tagline: "Quantum realms, TVA paradoxes, and uneasy new alliances.",
    summary:
      "Loki becomes the God of Stories holding the branches alive, Deadpool & Wolverine bridge Fox-era timelines, and misfits assemble as the New Avengers.",
    motif: "Temporal Loom · Quantum Amber",
    turningPoint: "Adjacent universes begin bleeding together as incursions accelerate.",
    featured: [
      { title: "Guardians of the Galaxy Vol. 3", year: "2023", format: "Film", note: "Emotional farewell to the original Guardians" },
      { title: "Loki (Season 2)", year: "2023", format: "Series", note: "Loki anchors the Multiverse tree" },
      { title: "Deadpool & Wolverine", year: "2024", format: "Film", note: "Anchor beings & Void crossovers" },
      { title: "Thunderbolts*", year: "2025", format: "Film", note: "Antiheroes step up in a fractured world" },
    ],
    dark: {
      bg: "#0c0704",
      accent: "#f97316",
      accentSecondary: "#fbbf24",
      glow: "rgba(249, 115, 22, 0.48)",
    },
    bright: {
      bg: "#fef7f0",
      accent: "#ea580c",
      accentSecondary: "#d97706",
      glow: "rgba(234, 88, 12, 0.25)",
    },
  },
  {
    phase: 6,
    chapter: "06",
    label: "Phase Six",
    saga: "Multiverse Saga",
    years: "2025 – 2027",
    tagline: "Incursions collide toward Avengers: Doomsday & Secret Wars.",
    summary:
      "The Fantastic Four enter the fray on Earth-828, Doctor Doom rises as the Multiverse's ultimate threat, and every surviving timeline converges on Battleworld.",
    motif: "Incursion Horizon · Magenta to White-Hot",
    turningPoint: "Countdown to Avengers: Doomsday (Dec 18, 2026) & Secret Wars (Dec 17, 2027).",
    featured: [
      { title: "The Fantastic Four: First Steps", year: "2025", format: "Film", note: "Marvel's First Family enters the Multiverse Saga" },
      { title: "Spider-Man: Brand New Day", year: "2026", format: "Film", note: "Street-level Peter Parker meets the brink" },
      { title: "Avengers: Doomsday", year: "2026", format: "Film", note: "Releases Dec 18, 2026" },
      { title: "Avengers: Secret Wars", year: "2027", format: "Film", note: "Saga finale — Dec 17, 2027" },
    ],
    dark: {
      bg: "#0d040c",
      accent: "#ec4899",
      accentSecondary: "#fff1f2",
      glow: "rgba(236, 72, 153, 0.55)",
    },
    bright: {
      bg: "#fdf2f8",
      accent: "#db2777",
      accentSecondary: "#be185d",
      glow: "rgba(219, 39, 119, 0.26)",
    },
  },
];

export const MARQUEE_ITEMS = [
  { title: "Iron Man", phase: 1, year: "2008" },
  { title: "The Avengers", phase: 1, year: "2012" },
  { title: "The Winter Soldier", phase: 2, year: "2014" },
  { title: "Guardians of the Galaxy", phase: 2, year: "2014" },
  { title: "Infinity War", phase: 3, year: "2018" },
  { title: "Avengers: Endgame", phase: 3, year: "2019" },
  { title: "WandaVision", phase: 4, year: "2021" },
  { title: "Loki", phase: 4, year: "2021" },
  { title: "No Way Home", phase: 4, year: "2021" },
  { title: "Deadpool & Wolverine", phase: 5, year: "2024" },
  { title: "Thunderbolts*", phase: 5, year: "2025" },
  { title: "Fantastic Four: First Steps", phase: 6, year: "2025" },
  { title: "Avengers: Doomsday", phase: 6, year: "2026" },
  { title: "Avengers: Secret Wars", phase: 6, year: "2027" },
];

export interface OrderModePreview {
  id: "release" | "chronological" | "essential" | "character";
  name: string;
  badge: string;
  description: string;
  bestFor: string;
  sampleSequence: Array<{ step: string; title: string; meta: string }>;
}

export const ORDER_MODE_PREVIEWS: OrderModePreview[] = [
  {
    id: "release",
    name: "Release Order",
    badge: "Theatrical & Streaming",
    description:
      "Experience every twist, post-credit stinger, and reveal exactly as audiences saw them from 2008 to today.",
    bestFor: "First-time viewers & purists",
    sampleSequence: [
      { step: "01", title: "Iron Man", meta: "May 2008 · Phase 1" },
      { step: "02", title: "The Incredible Hulk", meta: "Jun 2008 · Phase 1" },
      { step: "03", title: "Iron Man 2", meta: "May 2010 · Phase 1" },
      { step: "04", title: "Thor", meta: "May 2011 · Phase 1" },
    ],
  },
  {
    id: "chronological",
    name: "Chronological Order",
    badge: "In-Universe Timeline",
    description:
      "Follow events strictly in Sacred Timeline order—from Captain America in 1943 and Captain Marvel in 1995 to present-day Earth-616.",
    bestFor: "Lore deep-dives & rewatches",
    sampleSequence: [
      { step: "01", title: "Captain America: The First Avenger", meta: "1943–1945" },
      { step: "02", title: "Captain Marvel", meta: "1995" },
      { step: "03", title: "Iron Man", meta: "2010" },
      { step: "04", title: "Iron Man 2", meta: "2011" },
    ],
  },
  {
    id: "essential",
    name: "Essential Path",
    badge: "Minimum Watchlist",
    description:
      "Skip filler and follow only the load-bearing films and series required to understand Infinity War, Endgame, and Doomsday.",
    bestFor: "Fast catch-up before Doomsday",
    sampleSequence: [
      { step: "01", title: "Iron Man", meta: "Essential · 2h 06m" },
      { step: "02", title: "The Avengers", meta: "Essential · 2h 23m" },
      { step: "03", title: "The Winter Soldier", meta: "Essential · 2h 16m" },
      { step: "04", title: "Loki (Seasons 1–2)", meta: "Essential · Multiverse" },
    ],
  },
  {
    id: "character",
    name: "Character Paths",
    badge: "Arc Playlists",
    description:
      "Trace one hero's complete evolution across crossovers—Iron Man, Captain America, Thor, Spider-Man, Wanda, or Guardians.",
    bestFor: "Focused character marathons",
    sampleSequence: [
      { step: "01", title: "Spider-Man: Homecoming", meta: "Peter Parker Arc" },
      { step: "02", title: "Avengers: Infinity War", meta: "Peter Parker Arc" },
      { step: "03", title: "Spider-Man: Far From Home", meta: "Peter Parker Arc" },
      { step: "04", title: "Spider-Man: No Way Home", meta: "Peter Parker Arc" },
    ],
  },
];
