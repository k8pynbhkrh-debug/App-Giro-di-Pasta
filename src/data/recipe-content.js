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
      "[NIEDRIG] Knoblauch in Olivenöl ansetzen",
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
      "[MITTEL] Guanciale oder Pancetta in wenig Olivenöl knusprig auslassen",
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
      "[MITTEL] Knoblauch in Olivenöl anrösten",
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
      "[NIEDRIG] Knoblauch sanft in Olivenöl erwärmen",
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
      "[MITTEL] Pangrattato in etwas Olivenöl goldbraun rösten",
      "Brösel herausnehmen, Knoblauch in Olivenöl anschwitzen und Sardellen darin schmelzen",
      "Pasta und Nudelwasser zugeben",
      "Kurz emulgierend schwenken",
      "Mit Bröseln toppen"
    ],
    "tip": "Brösel separat knusprig halten"
  },
  "sardellen_e_limone": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Knoblauch sanft in Olivenöl erwärmen",
      "Sardellen einrühren bis sie zerfallen",
      "Pasta und Nudelwasser zugeben",
      "Kurz emulgierend schwenken",
      "Zitronenabrieb, wenig Zitronensaft und frische Petersilie zugeben"
    ],
    "tip": "Saft sparsam dosieren"
  },
  "pomodoro_e_basilico": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch in Olivenöl sanft anschwitzen",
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
      "[MITTEL] Knoblauch in Olivenöl anrösten",
      "Chili kurz im Öl ziehen lassen",
      "[HOCH] Tomaten 3–4 Min köcheln",
      "Pasta mit Nudelwasser binden",
      "Abschmecken und direkt servieren"
    ],
    "tip": "Schärfe lieber am Ende anpassen"
  },
  "marinara": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch in Olivenöl sanft anrösten",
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
      "[MITTEL] Knoblauch und Chili in Olivenöl anschwitzen",
      "Tomaten zugeben und kurz köcheln",
      "[AUS] Ricotta mit Nudelwasser glattrühren",
      "Pasta in der Tomatensauce schwenken",
      "Ricotta-Creme unterziehen und servieren"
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
      "Mit den knusprigen Salbeiblättern servieren"
    ],
    "tip": "Butter nur leicht bräunen"
  },
  "funghi_e_burro": {
    "difficulty": "mittel",
    "steps": [
      "[HOCH] Champignons heiß anbraten",
      "[NIEDRIG] Butter und Knoblauch zugeben",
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
      "Parmigiano einrühren und cremig emulgieren",
      "Mit wenig Zitronensaft und frisch gemahlenem schwarzen Pfeffer abschmecken"
    ],
    "tip": "Abrieb ist wichtiger als Saft"
  },
  "ricotta_e_gorgonzola": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Gorgonzola sanft mit Milch schmelzen",
      "Ricotta mit einem Schuss Olivenöl glattrühren",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Cremig emulgieren",
      "Mit frisch gemahlenem schwarzen Pfeffer servieren"
    ],
    "tip": "Niedrige Hitze hält die Sauce stabil"
  },
  "gorgonzola_e_noci": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Walnüsse in wenig Olivenöl anrösten und beiseitelegen",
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
      "Mit frisch gemahlenem schwarzen Pfeffer servieren"
    ],
    "tip": "Emulsion über Restwärme aufbauen"
  },
  "pasta_all_assassina": {
    "difficulty": "mittel",
    "steps": [
      "Passierte Tomaten und Wasser zu Brühe mischen",
      "[HOCH] Knoblauch und Chili in Olivenöl anrösten",
      "Trockene Pasta in der Pfanne rösten",
      "Brühe etappenweise zugeben",
      "Röstaroma kontrollieren und servieren"
    ],
    "tip": "Fast anbrennen ist gewollt"
  },
  "salsiccia_e_finocchio": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Salsiccia in Olivenöl krümelig braten",
      "Zwiebel und fein geschnittenen Fenchel zugeben und weich dünsten",
      "Knoblauch kurz mitziehen lassen",
      "Pasta mit Nudelwasser binden",
      "Kurz servierfertig schwenken"
    ],
    "tip": "Salsiccia gut zerkrümeln"
  },
  "speck_e_cipolla": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Zwiebel in Olivenöl langsam glasig ziehen",
      "[MITTEL] Speck rösten",
      "Pasta und Nudelwasser zugeben",
      "Pasta in der Pfanne schwenken",
      "Mit frisch gemahlenem schwarzen Pfeffer servieren"
    ],
    "tip": "Speck bringt schon viel Salz mit"
  },
  "pollo_e_panna": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Hähnchen in Olivenöl kräftig anbraten",
      "Zwiebel anschwitzen",
      "Sahne zugeben und kurz einkochen",
      "Pasta und Parmigiano binden",
      "Mit frisch gemahlenem schwarzen Pfeffer cremig servieren"
    ],
    "tip": "Hähnchen lieber klein schneiden"
  },
  "pollo_e_funghi": {
    "difficulty": "mittel",
    "steps": [
      "[HOCH] Champignons in Olivenöl heiß anbraten",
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
      "[MITTEL] Knoblauch in Olivenöl anschwitzen",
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
      "[MITTEL] Knoblauch und Kapern in Olivenöl anschwitzen",
      "Tomaten zugeben und kurz simmern lassen",
      "Thunfisch zugeben",
      "Pasta in der Sauce schwenken",
      "Mit etwas Zitronensaft abschmecken und servieren"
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
      "[MITTEL] Lachs in Butter kurz garen",
      "Pasta und Nudelwasser zugeben",
      "Frischen Zitronenabrieb einrühren",
      "[AUS] Mit wenig Zitronensaft und schwarzem Pfeffer abschmecken",
      "Frische Petersilie zugeben und servieren"
    ],
    "tip": "Säure immer erst am Ende"
  },
  "gamberi_e_aglio": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Knoblauch und Chili in Olivenöl anschwitzen",
      "Garnelen kurz braten",
      "Pasta und Nudelwasser zugeben",
      "Kurz emulgierend schwenken",
      "Frische Petersilie und einen Spritzer Zitrone zugeben"
    ],
    "tip": "Garnelen nicht übergaren"
  },
  "gamberi_e_zucchine": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Zucchini in Olivenöl bissfest anbraten",
      "Knoblauch und Garnelen zugeben und kurz garen",
      "Pasta und Nudelwasser zugeben",
      "Emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Zucchini erst am Ende salzen"
  },
  "vongole_in_bianco": {
    "difficulty": "schwer",
    "steps": [
      "Vorbereitete Vongole bereithalten",
      "[MITTEL] Knoblauch in Olivenöl anschwitzen",
      "Vongole mit Weißwein zugedeckt öffnen, Sud auffangen und filtern",
      "Pasta im Muschelsud emulgierend schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Ohne Vorbereitung zu riskant"
  },
  "vongole_e_pomodoro": {
    "difficulty": "schwer",
    "steps": [
      "Vorbereitete Vongole bereithalten",
      "[MITTEL] Knoblauch in Olivenöl anschwitzen, Tomaten zugeben und kurz köcheln",
      "Vongole und Muschelsud einarbeiten",
      "Pasta in der Sauce schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Tomate nur leicht halten"
  },
  "frutti_di_mare": {
    "difficulty": "schwer",
    "steps": [
      "Vorgegarte Meeresfrüchte bereithalten",
      "[MITTEL] Knoblauch in Olivenöl anschwitzen, Tomaten zugeben und kurz simmern",
      "Meeresfrüchte gestaffelt nach Garzeit darin erwärmen",
      "Pasta in der Sauce schwenken",
      "Frische Petersilie zugeben"
    ],
    "tip": "Ohne Prep nicht spielgeeignet"
  },
  "bottarga_e_limone": {
    "difficulty": "leicht",
    "steps": [
      "[NIEDRIG] Olivenöl sanft erwärmen",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Geriebene Bottarga (Fischrogen) einrühren",
      "Frischen Zitronenabrieb und Petersilie zugeben",
      "Direkt servieren"
    ],
    "tip": "Bottarga erst am Ende zugeben"
  },
  "melanzane_e_pomodoro": {
    "difficulty": "mittel",
    "steps": [
      "Vorgegarte Auberginen bereithalten",
      "[MITTEL] Knoblauch in Olivenöl anschwitzen, Tomaten zugeben und köcheln",
      "Pasta in der Sauce schwenken",
      "Auberginen unterheben",
      "[AUS] Frisches Basilikum zugeben"
    ],
    "tip": "Auberginen besser vorbereitet nutzen"
  },
  "zucchine_e_menta": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Zucchini mit Knoblauch fein in Olivenöl garen",
      "Pasta und Nudelwasser zugeben",
      "Emulgierend schwenken",
      "[AUS] Frische Minze und Zitronenabrieb einrühren",
      "Mit wenig Zitronensaft abschmecken und servieren"
    ],
    "tip": "Minze immer erst ganz am Ende"
  },
  "spinaci_e_ricotta": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch in Olivenöl anschwitzen, Spinat darin zusammenfallen lassen",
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
      "[NIEDRIG] Taleggio mit Milch und einem Schuss Olivenöl sanft schmelzen",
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
      "[MITTEL] Walnüsse in wenig Olivenöl rösten, grob hacken und beiseitelegen",
      "[NIEDRIG] Stracchino mit Milch cremig rühren",
      "Pasta und Nudelwasser zugeben",
      "[AUS] Cremig emulgieren",
      "Walnüsse als Finish zugeben"
    ],
    "tip": "Niedrige Hitze und Nüsse zuletzt"
  },
  "pasta_alla_nduja": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Zwiebeln in wenig Olivenöl glasig dünsten",
      "[NIEDRIG] ’Nduja zugeben und im Öl schmelzen lassen",
      "Tomaten zugeben und kurz einköcheln",
      "Pasta und Nudelwasser zugeben und emulgieren",
      "[AUS] Mit etwas Pecorino servieren"
    ],
    "tip": "’Nduja nur schmelzen, nicht anbraten – sonst wird sie bitter"
  },
  "spianata_e_pomodorini": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Zwiebeln in wenig Olivenöl glasig dünsten",
      "Spianata in feinen Streifen zugeben und kurz auslassen",
      "Halbierte Kirschtomaten zugeben, bis sie aufplatzen",
      "Pasta und Nudelwasser zugeben und schwenken",
      "[AUS] Mit Basilikum servieren"
    ],
    "tip": "Die Spianata gibt Schärfe und Fett – kaum zusätzliches Öl nötig"
  },
  "pasta_e_ceci": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch und Rosmarin in Olivenöl ansetzen",
      "Kichererbsen und Tomaten zugeben und durchwärmen",
      "Ein Drittel der Kichererbsen mit der Gabel zerdrücken",
      "Pasta und Nudelwasser zugeben und cremig rühren",
      "[AUS] Mit einem Schuss Olivenöl servieren"
    ],
    "tip": "Die zerdrückten Kichererbsen machen die Sauce cremig – ganz ohne Käse"
  },
  "pesto_alla_trapanese": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Mandeln in der trockenen Pfanne kurz rösten",
      "[AUS] Mandeln, Kirschtomaten, Basilikum und Knoblauch grob zerdrücken",
      "Olivenöl einrühren und leicht salzen",
      "Pasta mit etwas Nudelwasser zugeben",
      "[AUS] Durchschwenken und sofort servieren"
    ],
    "tip": "Roh lassen, nicht kochen – das Original kommt mit Pecorino, hier die vegane Variante ohne Käse"
  },
  "funghi_e_prezzemolo": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch in Olivenöl anziehen lassen",
      "[HOCH] Champignons zugeben und braten, bis ihr Wasser verdampft ist",
      "Pasta und Nudelwasser zugeben",
      "Emulgierend schwenken",
      "[AUS] Reichlich Petersilie unterheben"
    ],
    "tip": "Pilze nicht zu voll in die Pfanne – sonst kochen sie statt zu bräunen"
  },
  "zucchine_e_mandorle": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Mandeln in wenig Olivenöl rösten, grob hacken und beiseitelegen",
      "Zucchini mit Knoblauch weich garen",
      "Pasta und Nudelwasser zugeben und emulgieren",
      "[AUS] Basilikum einrühren",
      "Mit den gerösteten Mandeln servieren"
    ],
    "tip": "Mandeln erst zum Schluss – dann bleiben sie knusprig"
  },
  "pomodorini_e_olive": {
    "difficulty": "leicht",
    "steps": [
      "[MITTEL] Knoblauch in Olivenöl ansetzen",
      "Halbierte Kirschtomaten zugeben, bis sie weich werden",
      "Oliven und abgespülte Kapern zugeben",
      "Pasta und Nudelwasser zugeben und schwenken",
      "[AUS] Mit Petersilie servieren"
    ],
    "tip": "Kapern vorher abspülen und erst am Ende salzen – Oliven und Kapern sind salzig"
  },
  "broccoli_aglio_e_peperoncino": {
    "difficulty": "mittel",
    "steps": [
      "[MITTEL] Pangrattato in wenig Olivenöl goldbraun rösten und beiseitelegen",
      "Brokkoli-Röschen mit etwas Nudelwasser weich dünsten",
      "Knoblauch und Chili im restlichen Olivenöl ziehen lassen",
      "Pasta zugeben und mit dem Brokkoli cremig schwenken",
      "[AUS] Mit dem gerösteten Pangrattato servieren"
    ],
    "tip": "Brokkoli ruhig zerfallen lassen – das wird die Sauce"
  }
};

export const FALLBACK_IMAGE = 'assets/app-icon.png';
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
