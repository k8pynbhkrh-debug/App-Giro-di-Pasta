export const DEFAULT_RECIPE_GUIDE = {
  difficulty: 'mittel',
  steps: [
    'Basis in der Pfanne vorbereiten und sanft erhitzen',
    'Hauptzutaten nach und nach zugeben',
    'Mit etwas Nudelwasser die Sauce aufbauen',
    'Pasta in der Pfanne schwenken und emulgieren',
    'Zum Schluss abschmecken und direkt servieren'
  ],
  tip: 'Hitze kontrollieren und Sauce mit Nudelwasser cremig ziehen.'
};

export const JOKER_RECIPE_GUIDES = Object.freeze({
  guessing: Object.freeze({
    difficulty: 'leicht',
    steps: [
      'Frei verfügbare Zutaten vom Tisch wählen',
      'Daraus ein eigenes Pastagericht festlegen',
      'Zubereitung planen',
      'Gericht kochen und abschmecken',
      'Joker ganz normal erraten'
    ],
    tip: 'Improvisation ist auch ein Rezept.'
  }),
  open: Object.freeze({
    difficulty: 'leicht',
    steps: [
      'Frei verfügbare Zutaten vom Tisch wählen',
      'Daraus ein eigenes Pastagericht festlegen',
      'Zubereitung planen',
      'Gericht kochen und abschmecken',
      'Gericht servieren'
    ],
    tip: 'Improvisation ist auch ein Rezept.'
  })
});

export const JOKER_TIPS = Object.freeze([
  'Heute wird nicht nur die Pasta al dente.',
  'Joker-Runde: Jetzt wird es nudelig kreativ.',
  'Wenn nichts klappt, einfach überzeugend umrühren.',
  'Pasta kann alles. Heute ihr auch.',
  'Improvisation ist auch ein Rezept.',
  'Manchmal ist der beste Plan ein guter Pastateller.'
]);

export const supplementalRecipes = [];

export const pdfRecipeNames = [
  'Aglio e olio e peperoncino',
  'Aglio, olio e acciughe',
  'Sardellen e limone',
  'Sardellen e pangrattato',
  'Pomodoro e basilico',
  'Arrabbiata',
  'Marinara',
  'Ricotta e pomodoro al peperoncino',
  'Cacio e pepe',
  'Carbonara',
  'Gricia',
  'Amatriciana',
  'Burro e salvia',
  'Parmigiano e burro',
  'Funghi e burro',
  'Ricotta al limone',
  'Ricotta e gorgonzola',
  'Gorgonzola e noci',
  'Taleggio e pepe',
  'Stracchino e noci',
  'Pasta all’Assassina',
  'Puttanesca',
  'Salsiccia e finocchio',
  'Speck e cipolla',
  'Pollo e panna',
  'Pollo e funghi',
  'Tonno e pomodoro',
  'Tonno e capperi',
  'Salmone e panna',
  'Salmone e limone',
  'Gamberi e aglio',
  'Gamberi e zucchine',
  'Vongole in bianco',
  'Vongole e pomodoro',
  'Frutti di mare',
  'Bottarga e limone',
  'Melanzane e pomodoro',
  'Zucchine e menta',
  'Spinaci e ricotta'
];

export const recipeGuidesById = {
  "aglio_e_olio_e_peperoncino": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Knoblauch in Öl ansetzen",
      "Chili kurz mitziehen lassen",
      "Pasta und Nudelwasser zugeben",
      "[MITTEL] Kurz emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Knoblauch nicht bräunen lassen"
  },
  "cacio_e_pepe": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Frisch gemahlenen schwarzen Pfeffer trocken rösten",
      "Nudelwasser zugeben und Basis rühren",
      "Pasta kurz in der Pfanne schwenken",
      "[AUS] Pecorino kräftig einarbeiten",
      "Mit wenig Wasser cremig ziehen"
    ],
    "tip": "Käse immer off heat einarbeiten"
  },
  "carbonara": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Guanciale oder Pancetta knusprig auslassen und kurz herausnehmen",
      "[AUS] Eigelb, Pecorino und frisch gemahlenen schwarzen Pfeffer glattrühren",
      "Pasta mit wenig Nudelwasser zugeben",
      "[AUS] Eimasse zügig unterheben",
      "Guanciale oder Pancetta wieder zugeben und cremig servieren"
    ],
    "tip": "Ziel ist Emulsion, nicht Rührei"
  },
  "gricia": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Guanciale oder Pancetta knusprig auslassen und kurz herausnehmen",
      "Frisch gemahlenen schwarzen Pfeffer kurz im Fett rösten",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Pecorino cremig einrühren",
      "Mit Guanciale oder Pancetta als Crunch servieren"
    ],
    "tip": "Käse nicht auf voller Hitze einrühren"
  },
  "amatriciana": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Guanciale in wenig Öl knusprig auslassen",
      "Chili kurz im Fett ziehen lassen",
      "[HOCH] Tomaten zugeben und sanft köcheln",
      "Pasta in der Sauce schwenken",
      "Pecorino beim Servieren zugeben"
    ],
    "tip": "Tomate nicht zu dick einkochen"
  },
  "puttanesca": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch anrösten",
      "Sardellen im Öl auflösen",
      "Kapern und Oliven zugeben",
      "[HOCH] Tomaten und Oregano zugeben und köcheln lassen",
      "Pasta kurz emulgierend schwenken"
    ],
    "tip": "Erst probieren, dann salzen"
  },
  "aglio_olio_e_acciughe": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Knoblauch sanft in Öl erwärmen",
      "Sardellen einrühren bis sie zerfallen",
      "Pasta und Nudelwasser zugeben",
      "[MITTEL] Kurz emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Nicht zu heiß, sonst wird es streng"
  },
  "sardellen_e_pangrattato": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Pangrattato goldbraun rösten",
      "Brösel herausnehmen, Sardellen schmelzen",
      "Pasta und Nudelwasser zugeben",
      "Kurz emulgierend schwenken",
      "Mit Bröseln toppen"
    ],
    "tip": "Brösel separat knusprig halten"
  },
  "sardellen_e_limone": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Knoblauch sanft in Öl erwärmen",
      "Sardellen einrühren bis sie zerfallen",
      "Pasta und Nudelwasser zugeben",
      "Kurz emulgierend schwenken",
      "Zitronenabrieb und wenig Zitronensaft zugeben"
    ],
    "tip": "Saft sparsam dosieren"
  },
  "pomodoro_e_basilico": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch sanft anschwitzen",
      "[HOCH] Tomaten zugeben und salzen",
      "3–4 Min köcheln lassen",
      "Pasta mit Nudelwasser binden",
      "[AUS] Frisches Basilikum unterheben"
    ],
    "tip": "Basilikum nie mitkochen"
  },
  "arrabbiata": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch anrösten",
      "Chili kurz im Öl ziehen lassen",
      "[HOCH] Tomaten 3–4 Min köcheln",
      "Pasta mit Nudelwasser binden",
      "Frische Petersilie oder Pecorino zugeben"
    ],
    "tip": "Schärfe lieber am Ende anpassen"
  },
  "marinara": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch sanft anrösten",
      "[HOCH] Tomaten zugeben und köcheln",
      "Oregano einrühren",
      "Pasta in der Sauce schwenken",
      "Mit einem Schuss Olivenöl beträufeln und servieren"
    ],
    "tip": "Tomate und Oregano klar halten"
  },
  "ricotta_e_pomodoro_al_peperoncino": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Tomatensauce mit Chili erwärmen",
      "[AUS] Ricotta mit Nudelwasser glattrühren",
      "Pasta in Tomate schwenken",
      "Ricotta-Creme unterziehen",
      "Kurz abschmecken und servieren"
    ],
    "tip": "Ricotta nicht kochen"
  },
  "burro_e_salvia": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Butter schmelzen",
      "Salbei kurz knusprig ziehen lassen",
      "Pasta und Nudelwasser zugeben",
      "[MITTEL] Emulgierend schwenken",
      "Optional Käse zugeben"
    ],
    "tip": "Butter nur leicht bräunen"
  },
  "funghi_e_burro": {
    "difficulty": "mittel",
    "steps": [
      "[HOCH] Pilze heiß anbraten",
      "[NIEDRIG] Butter zugeben",
      "Pasta und Nudelwasser zugeben",
      "[MITTEL] Emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Pilze erst bräunen, dann salzen"
  },
  "ricotta_al_limone": {
    "difficulty": "leicht",
    "steps": [
      "[AUS] Ricotta mit Zitronenabrieb und Olivenöl glattrühren",
      "Nudelwasser einarbeiten",
      "Pasta zugeben",
      "Cremig emulgieren",
      "Mit wenig Zitronensaft abschmecken"
    ],
    "tip": "Abrieb ist wichtiger als Saft"
  },
  "ricotta_e_gorgonzola": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Gorgonzola sanft mit Milch schmelzen",
      "Ricotta glattrühren",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Cremig emulgieren",
      "Mit frisch gemahlenem schwarzen Pfeffer servieren"
    ],
    "tip": "Niedrige Hitze hält die Sauce stabil"
  },
  "gorgonzola_e_noci": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Walnüsse trocken rösten und beiseitelegen",
      "[NIEDRIG] Gorgonzola in Milch schmelzen",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Cremig emulgieren",
      "Geröstete Walnüsse als Finish zugeben"
    ],
    "tip": "Nüsse zuletzt für Crunch"
  },
  "parmigiano_e_burro": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Butter schmelzen",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Parmigiano einrühren",
      "Cremig ziehen",
      "Optional frisch gemahlenen schwarzen Pfeffer zugeben"
    ],
    "tip": "Emulsion über Restwärme aufbauen"
  },
  "pasta_all_assassina": {
    "difficulty": "mittel",
    "steps": [
      "Passierte Tomaten und Wasser zu Brühe mischen",
      "[HOCH] Knoblauch und Chili anrösten",
      "Trockene Pasta in der Pfanne rösten",
      "Brühe etappenweise zugeben",
      "Röstaroma kontrollieren und servieren"
    ],
    "tip": "Fast anbrennen ist gewollt"
  },
  "salsiccia_e_finocchio": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Salsiccia krümelig braten",
      "Zwiebel weich werden lassen",
      "Optional Tomate oder Wein zugeben",
      "Pasta mit Nudelwasser binden",
      "Kurz servierfertig schwenken"
    ],
    "tip": "Salsiccia gut zerkrümeln"
  },
  "speck_e_cipolla": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Zwiebel langsam glasig ziehen",
      "[MITTEL] Speck rösten",
      "Optional Tomate kurz zugeben",
      "Pasta in der Pfanne schwenken",
      "Mit frisch gemahlenem schwarzen Pfeffer servieren"
    ],
    "tip": "Speck bringt schon viel Salz mit"
  },
  "pollo_e_panna": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Hähnchen kräftig anbraten",
      "Zwiebel anschwitzen",
      "Sahne zugeben und kurz einkochen",
      "Pasta und Parmigiano binden",
      "Cremig servieren"
    ],
    "tip": "Hähnchen lieber klein schneiden"
  },
  "pollo_e_funghi": {
    "difficulty": "mittel",
    "steps": [
      "[HOCH] Pilze heiß anbraten",
      "[MITTEL] Zwiebeln zugeben und glasig dünsten",
      "Hähnchen zugeben und garen",
      "Sahne kurz einkochen",
      "Pasta in der Pfanne schwenken"
    ],
    "tip": "Pilze erst Farbe nehmen lassen"
  },
  "tonno_e_pomodoro": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch anschwitzen",
      "[HOCH] Tomaten kurz simmern",
      "Thunfisch kurz einrühren",
      "Pasta in der Sauce schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Thunfisch nicht lange kochen"
  },
  "tonno_e_capperi": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch und Kapern anschwitzen",
      "Tomate kurz simmern lassen",
      "Thunfisch zugeben",
      "Pasta in der Sauce schwenken",
      "Kurz abschmecken und servieren"
    ],
    "tip": "Kapern vorher abspülen"
  },
  "salmone_e_panna": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Lachs kurz anrösten",
      "Sahne 2–3 Min köcheln lassen",
      "Pasta und Nudelwasser zugeben",
      "Cremig emulgieren",
      "Mit Zitronensaft und schwarzem Pfeffer abschmecken"
    ],
    "tip": "Lachs nur kurz garen"
  },
  "salmone_e_limone": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Lachs kurz garen",
      "Pasta und Nudelwasser zugeben",
      "Frischen Zitronenabrieb einrühren",
      "[AUS] Mit wenig Saft abschmecken",
      "Kräuter zugeben und servieren"
    ],
    "tip": "Säure immer erst am Ende"
  },
  "gamberi_e_aglio": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Knoblauch anschwitzen",
      "Garnelen kurz braten",
      "Pasta und Nudelwasser zugeben",
      "Kurz emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Garnelen nicht übergaren"
  },
  "gamberi_e_zucchine": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Zucchini bissfest anbraten",
      "Garnelen kurz garen",
      "Pasta und Nudelwasser zugeben",
      "Emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Zucchini erst am Ende salzen"
  },
  "vongole_in_bianco": {
    "difficulty": "schwer",
    "steps": [
      "Vorbereitete Muscheln bereithalten",
      "[MITTEL] Muscheln öffnen und Saft auffangen",
      "Gefilterten Muschelsud zugeben",
      "Pasta emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Ohne Vorbereitung zu riskant"
  },
  "vongole_e_pomodoro": {
    "difficulty": "schwer",
    "steps": [
      "Vorbereitete Muscheln bereithalten",
      "[MITTEL] Tomaten kurz köcheln",
      "Muscheln und Muschelsud einarbeiten",
      "Pasta in der Sauce schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Tomate nur leicht halten"
  },
  "frutti_di_mare": {
    "difficulty": "schwer",
    "steps": [
      "Vorgegarte Meeresfrüchte bereithalten",
      "Garzeiten kurz staffeln und erwärmen",
      "Tomate oder Sud kurz simmern",
      "Pasta in der Sauce schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Ohne Prep nicht spielgeeignet"
  },
  "bottarga_e_limone": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Öl sanft aromatisieren",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Geriebenen Fischrogen einrühren",
      "Frischen Zitronenabrieb zugeben",
      "Direkt servieren"
    ],
    "tip": "Fischrogen erst am Ende zugeben"
  },
  "melanzane_e_pomodoro": {
    "difficulty": "mittel",
    "steps": [
      "Vorgegarte Auberginen bereithalten",
      "[MITTEL] Tomatensauce erwärmen",
      "Pasta in der Sauce schwenken",
      "Auberginen unterheben",
      "Basilikum oder Ricotta salata zugeben"
    ],
    "tip": "Auberginen besser vorbereitet nutzen"
  },
  "zucchine_e_menta": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Zucchini fein in Öl garen",
      "Pasta und Nudelwasser zugeben",
      "Frische Minze einrühren",
      "[AUS] Käse cremig binden",
      "Kurz servieren"
    ],
    "tip": "Minze immer erst ganz am Ende"
  },
  "spinaci_e_ricotta": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Spinat kurz zusammenfallen lassen",
      "[AUS] Ricotta mit Nudelwasser glattrühren",
      "Pasta zugeben",
      "Cremig emulgieren und würzen",
      "Frisch geriebenen Parmigiano zugeben"
    ],
    "tip": "Ricotta nicht kochen"
  },
  "taleggio_e_pepe": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Taleggio mit Milch sanft schmelzen",
      "Frisch gemahlenen schwarzen Pfeffer einrühren",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Cremig emulgieren",
      "Nach Bedarf extra frisch gemahlenen schwarzen Pfeffer zugeben"
    ],
    "tip": "Nicht kochen, sonst trennt es"
  },
  "stracchino_e_noci": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Walnüsse rösten, grob hacken und beiseitelegen",
      "[NIEDRIG] Stracchino mit Milch cremig rühren",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Cremig emulgieren",
      "Walnüsse als Finish zugeben"
    ],
    "tip": "Niedrige Hitze und Nüsse zuletzt"
  }
};

export const FALLBACK_IMAGE = 'assets/app-icon.png';
export const APP_ICON_PATH = 'assets/app-icon.png';
export const SPECTATOR_ICON_PATH = 'assets/spectator-icon.svg';

export const RECIPE_IMAGE_IDS_IN_ORDER = [
  'aglio_olio_peperoncino',
  'cacio_pepe',
  'carbonara',
  'gricia',
  'amatriciana',
  'puttanesca',
  'aglio_olio_acciughe',
  'sardellen_pangrattato',
  'sardellen_limone',
  'pomodoro_basilico',
  'arrabbiata',
  'marinara',
  'ricotta_pomodoro_peperoncino',
  'burro_salvia',
  'funghi_burro',
  'ricotta_limone',
  'ricotta_gorgonzola',
  'gorgonzola_noci',
  'parmigiano_burro',
  'pasta_assassina',
  'salsiccia_finocchio',
  'speck_cipolla',
  'pollo_panna',
  'pollo_funghi',
  'tonno_pomodoro',
  'tonno_capperi',
  'salmone_panna',
  'salmone_limone',
  'gamberi_aglio',
  'gamberi_zucchine',
  'vongole_bianco',
  'vongole_pomodoro',
  'frutti_di_mare',
  'bottarga_limone',
  'melanzane_pomodoro',
  'zucchine_menta',
  'spinaci_ricotta',
  'taleggio_pepe',
  'stracchino_noci'
];
