export type CharacterId =
  | "iron-man"
  | "hulk"
  | "captain-america"
  | "thor"
  | "guardians"
  | "spider-man"
  | "wanda-strange"
  | "avengers";

export interface CharacterDossier {
  id: CharacterId;
  order: string;
  name: string;
  alias: string;
  roleTag: string;
  era: string;
  status: string;
  flagshipId: string;
  accentDark: string;
  accentLight: string;
  secondaryColor: string;
  roleInMarvel: string;
  milestones: [string, string, string];
}

export const CHARACTER_DOSSIERS: CharacterDossier[] = [
  {
    id: "iron-man",
    order: "01",
    name: "Iron Man",
    alias: "Tony Stark",
    roleTag: "MCU Founder & Futurist",
    era: "2008 – 2019 · Legacy 2025",
    status: "Fallen Hero · Earth-616 Legend",
    flagshipId: "iron-man",
    accentDark: "#ef4444",
    accentLight: "#c8232c",
    secondaryColor: "#f59e0b",
    roleInMarvel:
      "The architect who launched the entire Marvel Cinematic Universe, funded and equipped Earth's Mightiest Heroes, mentored Peter Parker, and made the ultimate Nano Gauntlet sacrifice to defeat Thanos.",
    milestones: [
      "Forged Mark I armor in captivity (2008)",
      "Created Ultron & led the Civil War Sokovia Accord split",
      "Snapped Thanos's army in Avengers: Endgame",
    ],
  },
  {
    id: "hulk",
    order: "02",
    name: "The Hulk",
    alias: "Bruce Banner",
    roleTag: "Gamma Powerhouse & Scientist",
    era: "2008 – 2025",
    status: "Active · Merged Smart Hulk",
    flagshipId: "the-incredible-hulk",
    accentDark: "#22c55e",
    accentLight: "#15803d",
    secondaryColor: "#84cc16",
    roleInMarvel:
      "Brilliant bio-chemist turned unstoppable gamma titan who anchored the original six Avengers, spent two years as Sakaar's gladiator champion, merged mind and brawn, and executed the Reverse Snap to bring half the universe back.",
    milestones: [
      "Survived gamma exposure & Abomination duel (2008)",
      "Fought alongside Thor as Sakaar's Champion",
      "Reversed Thanos's Decimation with the Nano Gauntlet",
    ],
  },
  {
    id: "captain-america",
    order: "03",
    name: "Captain America",
    alias: "Steve Rogers & Sam Wilson",
    roleTag: "Moral Compass & Tactical Leader",
    era: "1943 – 2027",
    status: "Legacy Passed · Sam Wilson Leads New Avengers",
    flagshipId: "captain-america-the-winter-soldier",
    accentDark: "#3b82f6",
    accentLight: "#1d4ed8",
    secondaryColor: "#ef4444",
    roleInMarvel:
      "From World War II super-soldier Steve Rogers dismantling Hydra and rallying every fallen hero in Endgame, to Sam Wilson wielding the vibranium shield into Brave New World—Captain America defines the conscience and unity of Earth's defenders.",
    milestones: [
      "Stopped Red Skull & the Tesseract in 1945",
      "Exposed Hydra inside S.H.I.E.L.D. & stood by Bucky",
      "Sam Wilson inherits the shield to rebuild the Avengers",
    ],
  },
  {
    id: "thor",
    order: "04",
    name: "Thor",
    alias: "Thor Odinson",
    roleTag: "Asgardian God of Thunder",
    era: "2011 – 2026",
    status: "Active · Cosmic Protector & Caretaker of Love",
    flagshipId: "thor-ragnarok",
    accentDark: "#38bdf8",
    accentLight: "#0369a1",
    secondaryColor: "#eab308",
    roleInMarvel:
      "Earth's primary cosmic bridge to the Nine Realms, Sakaar, and Eternity—who evolved from an arrogant prince into a resilient warrior forging Stormbreaker and uniting with the Avengers against existential cosmic threats.",
    milestones: [
      "Banished to Earth to prove worthy of Mjolnir (2011)",
      "Led Asgard's survivors after Ragnarok's destruction",
      "Forged Stormbreaker & joined the Multiverse vanguard",
    ],
  },
  {
    id: "guardians",
    order: "05",
    name: "Guardians of the Galaxy",
    alias: "Star-Lord, Gamora, Rocket, Groot, Drax & Nebula",
    roleTag: "Cosmic Outlaws & Infinity Stone Keepers",
    era: "2014 – 2023",
    status: "New Guardians Lineup Active (Knowhere)",
    flagshipId: "guardians-of-the-galaxy",
    accentDark: "#a855f7",
    accentLight: "#7e22ce",
    secondaryColor: "#ec4899",
    roleInMarvel:
      "A found family of misfits who cracked open the MCU's deep space frontier—holding off Ronan for the Power Stone, alerting the Avengers to Thanos's crusade, and passing Knowhere's torch to Rocket's new team.",
    milestones: [
      "Kept the Power Stone out of Ronan's hands on Xandar",
      "Warned Earth & fought alongside Iron Man on Titan",
      "Settled Knowhere under Captain Rocket Raccoon",
    ],
  },
  {
    id: "spider-man",
    order: "06",
    name: "Spider-Man",
    alias: "Peter Parker",
    roleTag: "Ground-Level Heart & Multiverse Catalyst",
    era: "2016 – 2026",
    status: "Active · Forgotten by the World",
    flagshipId: "spider-man-no-way-home",
    accentDark: "#f43f5e",
    accentLight: "#be123c",
    secondaryColor: "#2563eb",
    roleInMarvel:
      "Recruited in Civil War as Tony Stark's protégé before growing from a friendly neighborhood kid into the anchor who united three cinematic Spider-Men and sacrificed everyone's memory of him to seal the broken Multiverse.",
    milestones: [
      "Recruited by Tony Stark for Berlin clash (2016)",
      "Fought on Titan & wielded EDITH tech across Europe",
      "Healed multiversal villains with two alternate Peter Parkers",
    ],
  },
  {
    id: "wanda-strange",
    order: "07",
    name: "Wanda & Doctor Strange",
    alias: "Scarlet Witch & Stephen Strange",
    roleTag: "Chaos Magic & Masters of the Mystic Arts",
    era: "2015 – 2026",
    status: "Strange in Dark Dimension · Chaos Prophecy Sealed",
    flagshipId: "doctor-strange-multiverse-of-madness",
    accentDark: "#c026d3",
    accentLight: "#9333ea",
    secondaryColor: "#0d9488",
    roleInMarvel:
      "The twin mystical pillars of the Multiverse Saga—Stephen Strange guarding reality's dimensional borders and Time Stone legacy while Wanda Maximoff's grief over Vision births the Westview Hex and triggers the Multiverse's first major incursion cracks.",
    milestones: [
      "Mastered Kamar-Taj & foresaw the 1-in-14M Endgame path",
      "Created the Westview Hex as the Scarlet Witch",
      "Confronted multiversal incursions & Wundagore's Darkhold",
    ],
  },
  {
    id: "avengers",
    order: "08",
    name: "Avengers Core",
    alias: "Earth's Mightiest, Thunderbolts* & Fantastic Four",
    roleTag: "All-Hands Crossover Spine",
    era: "2008 – 2027",
    status: "Facing Doctor Doom & Secret Wars",
    flagshipId: "avengers-endgame",
    accentDark: "#f59e0b",
    accentLight: "#b45309",
    secondaryColor: "#db2777",
    roleInMarvel:
      "Every full-scale crossover, New Avengers coalition, and incoming Earth-828 ally converging when no single hero can hold the line—leading directly from Doomsday into Battleworld in Avengers: Secret Wars.",
    milestones: [
      "Battle of New York, Sokovia & Civil War fracture",
      "Infinity War defeat & Endgame Portal resurrection",
      "New Avengers, Fantastic Four & X-Men brace for Doom",
    ],
  },
];
