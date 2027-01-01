(() => {
  'use strict';

  // ---------- constants ----------
  // state keys saved to localStorage (prefixed "ict_")
  const KEYS = ['logs', 'archive', 'timers', 'view', 'unit', 'lang', 'durLink', 'useCons', 'useCountdown', 'cdMinutes', 'feedDefault', 'useNap', 'napMin', 'napMax', 'napLimit', 'napMorning', 'useFeedBar', 'feedMin', 'feedMax', 'feedLimit', 'routineAt', 'nightAt', 'feedCutoff', 'useRgo', 'remVitD', 'remVitDAt', 'remPara', 'remLate', 'remHide', 'guidesSeen', 'guidesAgain', 'children', 'child', 'profileAsked'];
  const THEME = {
    sleep: { c: '#8b93ff', ink: '#16122a', tx: '#aab1ff', shadow: '#4f55b8', dim: 'rgba(139,147,255,.4)', emoji: '🌙' },
    eat: { c: '#ffb14e', ink: '#2e1c08', tx: '#ffc06a', shadow: '#b87a2b', dim: 'rgba(255,177,78,.42)', emoji: '🍼' },
    poop: { c: '#e7895c', ink: '#2e1408', tx: '#f0a07a', shadow: '#a85c38', dim: 'rgba(231,137,92,.44)', emoji: '🧷' },
    obs: { c: '#c792ea', ink: '#2a1236', tx: '#d9b3f2', shadow: '#8a5aa8', emoji: '🩺' },
    fall: { c: '#9c98a8', ink: '#16141c', tx: '#b9b5c4', shadow: '#5e5a6b', emoji: '😪' }   // falling asleep again after a wake-up
  };
  const TYPES = ['sleep', 'eat', 'poop', 'obs'];          // the home cards
  const ENTRY_TYPES = [...TYPES, 'fall'];                  // falling-asleep entries are shown in the sleep card
  const SWITCH_FIX_MS = 10000;                             // a position changed within 10 s replaces the previous change
  const SLEEP_MODES = [
    { key: 'couche', emoji: '🛏️', fr: 'Couché', en: 'In bed' },
    { key: 'portage', emoji: '🤗', fr: 'Portage', en: 'Carried' },
    { key: 'sein', emoji: '🤱', fr: 'Au sein', en: 'At the breast' },
    { key: 'poussette', emoji: '🚼', fr: 'Poussette', en: 'Stroller', old: true },   // no longer offered (old entries keep it)
    { key: 'bras', emoji: '🤲', fr: 'Bras', en: 'In arms' }
  ];
  const SLEEP_PICK = SLEEP_MODES.filter(m => !m.old);     // the type buttons
  const modeChoices = (cur) => SLEEP_MODES.filter(m => !m.old || m.key === cur);
  // type hierarchy: going down (at the breast > in arms = carried > in bed) means baby falls asleep ('D'),
  // going up means baby wakes up ('E'); a new line on the same level keeps its state
  const SLEEP_LEVEL = { sein: 3, bras: 2, portage: 2, poussette: 2, couche: 1 };
  const SLEEP_LETTER = { couche: 'C', portage: 'P', sein: 'S', bras: 'B', poussette: 'T' };
  const PHASE_PICTO = { D: '💤', E: '👀' };
  // health card: spit-up and cough are logged with one tap; the others open a small window (form: true).
  // old: no longer offered (entries already saved keep their name)
  const OBS_KINDS = [
    { key: 'spitup', emoji: '💧', fr: 'Régurgitation', en: 'Spit-up' },
    { key: 'cough', emoji: '😷', fr: 'Toux', en: 'Cough' },
    { key: 'vaccine', emoji: '💉', fr: 'Vaccin', en: 'Vaccine', form: true },
    { key: 'med', emoji: '💊', fr: 'Médicament', en: 'Medicine', form: true },
    { key: 'fever', emoji: '🌡️', fr: 'Fièvre', en: 'Fever', form: true },
    { key: 'vomit', emoji: '🤮', fr: 'Vomi', en: 'Vomit', form: true },
    { key: 'measure', emoji: '📏', fr: 'Mesure', en: 'Measurement', form: true },
    { key: 'feedcry', emoji: '😭', fr: 'Pleurs pendant le repas', en: 'Crying during feed', old: true },
    { key: 'arch', emoji: '😣', fr: 'Grimaces ou dos cambré', en: 'Grimacing or arched back', old: true },
    { key: 'hiccup', emoji: '🫧', fr: 'Hoquet', en: 'Hiccups', old: true },
    { key: 'wakecry', emoji: '😢', fr: 'Réveil en pleurs', en: 'Woke up crying', old: true }
  ];
  const OBS_PICK = OBS_KINDS.filter(k => !k.old);
  const obsKindOf = (key) => OBS_KINDS.find(k => k.key === key);
  const VOMIT_SIZES = ['small', 'medium', 'large'];
  // French vaccination schedule (2026): mandatory, then recommended or depending on the situation, then the
  // former schedule; each group sorted by the age of the first dose (age: months). when: ages of the doses,
  // shown small under the name with the first two brands; brands: optional second choice
  const VACCINES = [
    { key: 'hexa', must: true, age: 2, fr: 'Hexavalent (diphtérie, tétanos, polio, coqueluche, Hib, hépatite B)', en: 'Hexavalent (diphtheria, tetanus, polio, whooping cough, Hib, hepatitis B)', when: ['2, 4 et 11 mois', '2, 4 and 11 months'], brands: ['Infanrix Hexa', 'Vaxelis', 'Hexyon'] },
    { key: 'pneumo', must: true, age: 2, fr: 'Pneumocoque', en: 'Pneumococcal', when: ['2, 4 et 11 mois', '2, 4 and 11 months'], brands: ['Prevenar 20', 'Vaxneuvance', 'Prevenar 13'] },
    { key: 'menb', must: true, age: 3, fr: 'Méningocoque B', en: 'Meningococcal B', when: ['3, 5 et 12 mois', '3, 5 and 12 months'], brands: ['Bexsero'] },
    { key: 'menacwy', must: true, age: 6, fr: 'Méningocoques ACWY', en: 'Meningococcal ACWY', when: ['6 et 12 mois', '6 and 12 months'], brands: ['Nimenrix', 'MenQuadfi'] },
    { key: 'ror', must: true, age: 12, fr: 'ROR (rougeole, oreillons, rubéole)', en: 'MMR (measles, mumps, rubella)', when: ['12 mois et 16-18 mois', '12 months and 16-18 months'], brands: ['M-M-RvaxPro', 'Priorix'] },
    { key: 'rsv', age: 0, fr: 'VRS / bronchiolite (anticorps)', en: 'RSV / bronchiolitis (antibody)', when: ['naissance ou avant le 1er hiver', 'birth or before the first winter'], brands: ['Beyfortus'] },
    { key: 'hepb', age: 0, fr: 'Hépatite B seule (naissance, selon situation)', en: 'Hepatitis B alone (birth, depending on situation)', when: ['dès la naissance', 'from birth'], brands: ['Engerix B10', 'HBVaxPro 5'] },
    { key: 'bcg', age: 1, fr: 'BCG (tuberculose)', en: 'BCG (tuberculosis)', when: ['dès 1 mois, selon situation', 'from 1 month, depending on situation'], brands: ['BCG AJVaccines'] },
    { key: 'rota', age: 2, fr: 'Rotavirus', en: 'Rotavirus', when: ['2 à 4 mois (2 ou 3 doses)', '2 to 4 months (2 or 3 doses)'], brands: ['Rotarix', 'RotaTeq'] },
    { key: 'flu', age: 6, fr: 'Grippe', en: 'Flu', when: ['dès 6 mois, chaque automne', 'from 6 months, each autumn'], brands: ['Vaxigrip', 'Influvac', 'Fluenz'] },
    { key: 'covid', age: 6, fr: 'Covid-19', en: 'Covid-19', when: ['dès 6 mois, selon situation', 'from 6 months, depending on situation'], brands: ['Comirnaty'] },
    { key: 'hepa', age: 12, fr: 'Hépatite A', en: 'Hepatitis A', when: ['dès 12 mois, selon situation', 'from 12 months, depending on situation'], brands: ['Havrix 720', 'Avaxim 80'] },
    { key: 'varicella', age: 12, fr: 'Varicelle', en: 'Chickenpox', when: ['dès 12 mois, selon situation', 'from 12 months, depending on situation'], brands: ['Varivax', 'Varilrix'] },
    { key: 'dtcap', age: 72, fr: 'Rappel DTCaP (6 ans)', en: 'DTaP-IPV booster (6 years)', when: ['6 ans', '6 years'], brands: ['Tetravac', 'Infanrix Tetra'] },
    { key: 'menc', must: true, old: true, age: 5, fr: 'Méningocoque C (ancien calendrier)', en: 'Meningococcal C (former schedule)', when: ['5 et 12 mois, enfants nés avant 2025', '5 and 12 months, children born before 2025'], brands: ['Neisvac', 'Menjugate'] }
  ];
  const vaxGroup = (g) => VACCINES.filter(v => (g === 'old' ? !!v.old : !v.old && !!v.must === (g === 'must'))).sort((a, b) => a.age - b.age);
  const vaxWhen = (v) => (fr() ? v.when[0] : v.when[1]);
  const DOSES = ['1', '2', '3', 'r'];
  // Vaccine book: the doses planned by the 2026 French schedule, as [dose, age in months, end of the planned age].
  // limit: age (months) after which a dose not done is no longer due (rotavirus, RSV antibody).
  const VAX_PLAN = [
    { vax: 'rsv', doses: [['1', 0, 0]], limit: 12, season: true },
    { vax: 'hexa', doses: [['1', 2], ['2', 4], ['r', 11]] },
    { vax: 'pneumo', doses: [['1', 2], ['2', 4], ['r', 11]] },
    { vax: 'rota', doses: [['1', 2], ['2', 3]], limit: 6 },   // + a 3rd dose at 4 months with RotaTeq
    { vax: 'menb', doses: [['1', 3], ['2', 5], ['r', 12]] },
    { vax: 'menacwy', doses: [['1', 6], ['r', 12]] },
    { vax: 'ror', doses: [['1', 12], ['2', 16, 18]] },
    { vax: 'dtcap', doses: [['r', 72]] }
  ];
  // WHO Child Growth Standards 0-24 months, one [L, M, S] per month (0 to 24), f = girls, m = boys;
  // w = weight (kg), h = length (cm), hc = head circumference (cm). Source: WHO tables as republished by the CDC.
  const WHO_LMS = {
    f_w: [[0.3809,3.2322,0.14171],[0.1714,4.1873,0.13724],[0.0962,5.1282,0.13],[0.0402,5.8458,0.12619],[-0.005,6.4237,0.12402],[-0.043,6.8985,0.12274],[-0.0756,7.297,0.12204],[-0.1039,7.6422,0.12178],[-0.1288,7.9487,0.12181],[-0.1507,8.2254,0.12199],[-0.17,8.48,0.12223],[-0.1872,8.7192,0.12247],[-0.2024,8.9481,0.12268],[-0.2158,9.1699,0.12283],[-0.2278,9.387,0.12294],[-0.2384,9.6008,0.12299],[-0.2478,9.8124,0.12303],[-0.2562,10.0226,0.12306],[-0.2637,10.2315,0.12309],[-0.2703,10.4393,0.12315],[-0.2762,10.6464,0.12323],[-0.2815,10.8534,0.12335],[-0.2862,11.0608,0.1235],[-0.2903,11.2688,0.12369],[-0.2941,11.4775,0.1239]],
    f_h: [[1.0,49.1477,0.0379],[1.0,53.6872,0.0364],[1.0,57.0673,0.03568],[1.0,59.8029,0.0352],[1.0,62.0899,0.03486],[1.0,64.0301,0.03463],[1.0,65.7311,0.03448],[1.0,67.2873,0.03441],[1.0,68.7498,0.0344],[1.0,70.1435,0.03444],[1.0,71.4818,0.03452],[1.0,72.771,0.03464],[1.0,74.015,0.03479],[1.0,75.2176,0.03496],[1.0,76.3817,0.03514],[1.0,77.5099,0.03534],[1.0,78.6055,0.03555],[1.0,79.671,0.03576],[1.0,80.7079,0.03598],[1.0,81.7182,0.0362],[1.0,82.7036,0.03643],[1.0,83.6654,0.03666],[1.0,84.604,0.03688],[1.0,85.5202,0.03711],[1.0,86.4153,0.03734]],
    f_hc: [[1.0,33.8787,0.03496],[1.0,36.5463,0.0321],[1.0,38.2521,0.03168],[1.0,39.5328,0.0314],[1.0,40.5817,0.03119],[1.0,41.459,0.03102],[1.0,42.1995,0.03087],[1.0,42.829,0.03075],[1.0,43.3671,0.03063],[1.0,43.83,0.03053],[1.0,44.2319,0.03044],[1.0,44.5844,0.03035],[1.0,44.8965,0.03027],[1.0,45.1752,0.03019],[1.0,45.4265,0.03012],[1.0,45.6551,0.03006],[1.0,45.865,0.02999],[1.0,46.0598,0.02993],[1.0,46.2424,0.02987],[1.0,46.4152,0.02982],[1.0,46.5801,0.02977],[1.0,46.7384,0.02972],[1.0,46.8913,0.02967],[1.0,47.0391,0.02962],[1.0,47.1822,0.02957]],
    m_w: [[0.3487,3.3464,0.14602],[0.2297,4.4709,0.13395],[0.197,5.5675,0.12385],[0.1738,6.3762,0.11727],[0.1553,7.0023,0.11316],[0.1395,7.5105,0.1108],[0.1257,7.934,0.10958],[0.1134,8.297,0.10902],[0.1021,8.6151,0.10882],[0.0917,8.9014,0.10881],[0.082,9.1649,0.10891],[0.073,9.4122,0.10906],[0.0644,9.6479,0.10925],[0.0563,9.8749,0.10949],[0.0487,10.0953,0.10976],[0.0413,10.3108,0.11007],[0.0343,10.5228,0.11041],[0.0275,10.7319,0.11079],[0.0211,10.9385,0.11119],[0.0148,11.143,0.11164],[0.0087,11.3462,0.11211],[0.0029,11.5486,0.11261],[-0.0028,11.7504,0.11314],[-0.0083,11.9514,0.11369],[-0.0137,12.1515,0.11426]],
    m_h: [[1.0,49.8842,0.03795],[1.0,54.7244,0.03557],[1.0,58.4249,0.03424],[1.0,61.4292,0.03328],[1.0,63.886,0.03257],[1.0,65.9026,0.03204],[1.0,67.6236,0.03165],[1.0,69.1645,0.03139],[1.0,70.5994,0.03124],[1.0,71.9687,0.03117],[1.0,73.2812,0.03118],[1.0,74.5388,0.03125],[1.0,75.7488,0.03137],[1.0,76.9186,0.03154],[1.0,78.0497,0.03174],[1.0,79.1458,0.03197],[1.0,80.2113,0.03222],[1.0,81.2487,0.0325],[1.0,82.2587,0.03279],[1.0,83.2418,0.0331],[1.0,84.1996,0.03342],[1.0,85.1348,0.03376],[1.0,86.0477,0.0341],[1.0,86.941,0.03445],[1.0,87.8161,0.03479]],
    m_hc: [[1.0,34.4618,0.03686],[1.0,37.2759,0.03133],[1.0,39.1285,0.02997],[1.0,40.5135,0.02918],[1.0,41.6317,0.02868],[1.0,42.5576,0.02837],[1.0,43.3306,0.02817],[1.0,43.9803,0.02804],[1.0,44.53,0.02796],[1.0,44.9998,0.02792],[1.0,45.4051,0.0279],[1.0,45.7573,0.02789],[1.0,46.0661,0.02789],[1.0,46.3395,0.02789],[1.0,46.5844,0.02791],[1.0,46.806,0.02792],[1.0,47.0088,0.02795],[1.0,47.1962,0.02797],[1.0,47.3711,0.028],[1.0,47.5357,0.02803],[1.0,47.6919,0.02806],[1.0,47.8408,0.0281],[1.0,47.9833,0.02813],[1.0,48.1201,0.02817],[1.0,48.2515,0.02821]]
  };
  const GR_METRICS = [{ k: 'w', f: 'wt', unit: 'kg', step: 2 }, { k: 'h', f: 'len', unit: 'cm', step: 10 }, { k: 'hc', f: 'hc', unit: 'cm', step: 5 }];
  const GR_LINES = [[3, -1.880794], [15, -1.036433], [50, 0], [85, 1.036433], [97, 1.880794]];
  const MONTH_MS = 30.4375 * 864e5;
  // medicines proposed while typing (French, English); anything else can be typed
  const MEDS = [
    ['Doliprane', 'Doliprane'], ['Efferalgan', 'Efferalgan'], ['Dafalgan', 'Dafalgan'], ['Paracétamol', 'Paracetamol'],
    ['Advil', 'Advil'], ['Nurofen', 'Nurofen'], ['Ibuprofène', 'Ibuprofen'], ['Vitamine D', 'Vitamin D'], ['ZymaD', 'ZymaD'],
    ['Adrigyl', 'Adrigyl'], ['Vitamine K', 'Vitamin K'], ['Gaviscon nourrisson', 'Gaviscon infant'], ['Gélopectose', 'Gelopectose'],
    ['Inexium', 'Inexium'], ['Oméprazole', 'Omeprazole'], ['Mopral', 'Mopral'], ['Smecta', 'Smecta'],
    ['Soluté de réhydratation (SRO)', 'Oral rehydration solution'], ['Adiaril', 'Adiaril'], ['Sérum physiologique', 'Saline solution'],
    ['Amoxicilline', 'Amoxicillin'], ['Clamoxyl', 'Clamoxyl'], ['Augmentin', 'Augmentin'], ['Ventoline', 'Ventolin'],
    ['Célestène', 'Celestene'], ['Probiotique (BioGaia)', 'Probiotic (BioGaia)'], ['Calmosine', 'Calmosine'], ['Dexeryl', 'Dexeryl'],
    ['Bepanthen', 'Bepanthen'], ['Mitosyl', 'Mitosyl'], ['Fer (Ferrostrane)', 'Iron (Ferrostrane)'], ['Fluor', 'Fluoride']
  ];
  const CONSISTENCIES = [
    { key: 'liquid', emoji: '💧', fr: 'Liquide', en: 'Liquid' },
    { key: 'puree', emoji: '🥣', fr: 'Purée', en: 'Mushy' },
    { key: 'solid', emoji: '🟤', fr: 'Solide', en: 'Solid' }
  ];
  const EAT_COLORS = { bottle: THEME.eat.c, breast: '#ffd9a0' };   // charts: bottle vs breastfeed
  // foods proposed while typing a solid-food meal (French, English)
  const FOODS = [
    ["carotte", "carrot"], ["courgette", "zucchini"], ["potiron", "pumpkin"], ["courge butternut", "butternut squash"],
    ["patate douce", "sweet potato"], ["pomme de terre", "potato"], ["haricots verts", "green beans"], ["petits pois", "peas"],
    ["brocoli", "broccoli"], ["chou-fleur", "cauliflower"], ["épinards", "spinach"], ["poireau", "leek"],
    ["panais", "parsnip"], ["navet", "turnip"], ["betterave", "beetroot"], ["céleri-rave", "celeriac"],
    ["céleri branche", "celery"], ["fenouil", "fennel"], ["artichaut", "artichoke"], ["asperge", "asparagus"],
    ["aubergine", "eggplant"], ["poivron rouge", "red pepper"], ["poivron jaune", "yellow pepper"], ["tomate", "tomato"],
    ["concombre", "cucumber"], ["avocat", "avocado"], ["maïs", "sweetcorn"], ["blette", "chard"],
    ["chou vert", "green cabbage"], ["chou rouge", "red cabbage"], ["chou de Bruxelles", "Brussels sprouts"], ["chou kale", "kale"],
    ["champignon", "mushroom"], ["oignon", "onion"], ["échalote", "shallot"], ["ail", "garlic"],
    ["salade verte", "lettuce"], ["mâche", "lamb's lettuce"], ["cresson", "watercress"], ["endive", "endive"],
    ["radis", "radish"], ["topinambour", "Jerusalem artichoke"], ["rutabaga", "swede"], ["potimarron", "red kuri squash"],
    ["courge spaghetti", "spaghetti squash"], ["pâtisson", "pattypan squash"], ["okra", "okra"], ["pomme", "apple"],
    ["poire", "pear"], ["banane", "banana"], ["pêche", "peach"], ["nectarine", "nectarine"],
    ["abricot", "apricot"], ["prune", "plum"], ["mirabelle", "mirabelle plum"], ["cerise", "cherry"],
    ["fraise", "strawberry"], ["framboise", "raspberry"], ["myrtille", "blueberry"], ["mûre", "blackberry"],
    ["groseille", "redcurrant"], ["cassis", "blackcurrant"], ["raisin", "grape"], ["melon", "melon"],
    ["pastèque", "watermelon"], ["kiwi", "kiwi"], ["mangue", "mango"], ["ananas", "pineapple"],
    ["papaye", "papaya"], ["orange", "orange"], ["clémentine", "clementine"], ["mandarine", "mandarin"],
    ["pamplemousse", "grapefruit"], ["citron", "lemon"], ["figue", "fig"], ["datte", "date"],
    ["coing", "quince"], ["rhubarbe", "rhubarb"], ["litchi", "lychee"], ["fruit de la passion", "passion fruit"],
    ["grenade", "pomegranate"], ["compote de pommes", "apple puree"], ["compote de poires", "pear puree"], ["riz", "rice"],
    ["riz complet", "brown rice"], ["semoule", "semolina"], ["pâtes", "pasta"], ["petites pâtes", "small pasta"],
    ["vermicelles", "vermicelli"], ["quinoa", "quinoa"], ["boulgour", "bulgur"], ["polenta", "polenta"],
    ["flocons d'avoine", "oats"], ["millet", "millet"], ["sarrasin", "buckwheat"], ["pain", "bread"],
    ["biscuit", "biscuit"], ["céréales bébé", "baby cereal"], ["tapioca", "tapioca"], ["crème de riz", "rice cream"],
    ["blé", "wheat"], ["lentilles corail", "red lentils"], ["lentilles vertes", "green lentils"], ["pois chiches", "chickpeas"],
    ["haricots blancs", "white beans"], ["haricots rouges", "kidney beans"], ["pois cassés", "split peas"], ["fèves", "broad beans"],
    ["tofu", "tofu"], ["edamame", "edamame"], ["houmous", "hummus"], ["poulet", "chicken"],
    ["dinde", "turkey"], ["bœuf", "beef"], ["veau", "veal"], ["agneau", "lamb"],
    ["porc", "pork"], ["jambon blanc", "ham"], ["canard", "duck"], ["lapin", "rabbit"],
    ["steak haché", "minced beef"], ["foie de volaille", "chicken liver"], ["pintade", "guinea fowl"], ["saumon", "salmon"],
    ["cabillaud", "cod"], ["colin", "hake"], ["lieu noir", "coley"], ["merlu", "whiting"],
    ["sole", "sole"], ["truite", "trout"], ["thon", "tuna"], ["sardine", "sardine"],
    ["maquereau", "mackerel"], ["dorade", "sea bream"], ["bar", "sea bass"], ["crevette", "shrimp"],
    ["œuf", "egg"], ["jaune d'œuf", "egg yolk"], ["omelette", "omelette"], ["yaourt nature", "plain yogurt"],
    ["yaourt", "yogurt"], ["fromage blanc", "fromage blanc"], ["petit-suisse", "petit-suisse"], ["lait de croissance", "growing-up milk"],
    ["lait", "milk"], ["beurre", "butter"], ["crème fraîche", "crème fraîche"], ["emmental", "emmental"],
    ["comté", "comté"], ["gruyère", "gruyère"], ["parmesan", "parmesan"], ["mozzarella", "mozzarella"],
    ["ricotta", "ricotta"], ["chèvre frais", "fresh goat cheese"], ["kiri", "Kiri cheese"], ["vache qui rit", "Laughing Cow cheese"],
    ["huile d'olive", "olive oil"], ["huile de colza", "rapeseed oil"], ["huile de noix", "walnut oil"], ["huile de tournesol", "sunflower oil"],
    ["huile de lin", "linseed oil"], ["huile de pépins de raisin", "grapeseed oil"], ["huile de chanvre", "hemp oil"], ["huile de soja", "soybean oil"],
    ["huile ISIO 4", "ISIO 4 oil"], ["margarine", "margarine"], ["purée d'amande", "almond butter"], ["purée de cacahuète", "peanut butter"],
    ["purée de noisette", "hazelnut butter"], ["poudre d'amande", "ground almonds"], ["noix", "walnut"], ["graines de chia", "chia seeds"],
    ["graines de lin", "flax seeds"], ["sésame", "sesame"], ["tahini", "tahini"], ["persil", "parsley"],
    ["ciboulette", "chives"], ["basilic", "basil"], ["coriandre", "coriander"], ["menthe", "mint"],
    ["thym", "thyme"], ["romarin", "rosemary"], ["laurier", "bay leaf"], ["aneth", "dill"],
    ["estragon", "tarragon"], ["cumin", "cumin"], ["curcuma", "turmeric"], ["cannelle", "cinnamon"],
    ["vanille", "vanilla"], ["muscade", "nutmeg"], ["paprika doux", "sweet paprika"], ["gingembre", "ginger"],
    ["herbes de Provence", "herbes de Provence"], ["eau", "water"], ["bouillon de légumes", "vegetable stock"], ["soupe", "soup"],
    ["purée", "mash"], ["cacao", "cocoa"], ["miel", "honey"]
  ];
  // the 14 major allergens (EU list), recognised from words in the food's name (no accents, œ = oe).
  // w: words (a final s or x is allowed), x: phrases that do not count for this allergen, no: phrases that rule it out
  const ALLERGENS = [
    { k: 'gluten', emoji: '🌾', fr: 'Gluten (blé, seigle, orge, avoine…)', en: 'Gluten (wheat, rye, barley, oats…)', sf: 'Gluten', se: 'Gluten',
      w: ['ble', 'froment', 'seigle', 'orge', 'avoine', 'epeautre', 'kamut', 'pain', 'pates', 'semoule', 'boulgour', 'biscuit', 'biscotte', 'couscous', 'vermicelle', 'brioche', 'crepe', 'gateau', 'farine', 'gluten',
        'wheat', 'rye', 'barley', 'oat', 'spelt', 'bread', 'pasta', 'semolina', 'bulgur', 'vermicelli', 'cracker', 'rusk', 'flour'],
      x: ['ble noir', 'farine de riz', 'farine de mais', 'farine de sarrasin', 'farine de pois chiche', 'rice flour', 'corn flour', 'buckwheat flour', 'chickpea flour'], no: ['sans gluten', 'gluten free'] },
    { k: 'crust', emoji: '🦐', fr: 'Crustacés', en: 'Crustaceans', sf: 'Crustacés', se: 'Crustaceans',
      w: ['crevette', 'crabe', 'homard', 'langouste', 'langoustine', 'ecrevisse', 'gambas', 'shrimp', 'prawn', 'crab', 'lobster', 'crayfish'] },
    { k: 'egg', emoji: '🥚', fr: 'Œuf', en: 'Egg', sf: 'Œuf', se: 'Egg', w: ['oeuf', 'omelette', 'mayonnaise', 'egg', 'omelet'] },
    { k: 'fish', emoji: '🐟', fr: 'Poisson', en: 'Fish', sf: 'Poisson', se: 'Fish',
      w: ['poisson', 'saumon', 'cabillaud', 'colin', 'lieu', 'merlu', 'sole', 'truite', 'thon', 'sardine', 'maquereau', 'dorade', 'daurade', 'bar', 'anchois', 'hareng', 'merlan', 'lotte', 'fletan', 'limande', 'eglefin', 'haddock',
        'fish', 'salmon', 'cod', 'hake', 'coley', 'pollock', 'whiting', 'trout', 'tuna', 'mackerel', 'bream', 'bass', 'anchovy', 'anchovies', 'herring', 'halibut', 'plaice'] },
    { k: 'peanut', emoji: '🥜', fr: 'Arachide (cacahuète)', en: 'Peanut', sf: 'Arachide', se: 'Peanut', w: ['arachide', 'cacahuete', 'cacahouete', 'peanut'] },
    { k: 'soy', emoji: '🫘', fr: 'Soja', en: 'Soy', sf: 'Soja', se: 'Soy', w: ['soja', 'tofu', 'edamame', 'tempeh', 'miso', 'soy', 'soya', 'soybean'] },
    { k: 'milk', emoji: '🥛', fr: 'Lait (vache, chèvre, brebis…)', en: 'Milk (cow, goat, sheep…)', sf: 'Lait', se: 'Milk',
      w: ['lait', 'yaourt', 'yogourt', 'fromage', 'beurre', 'creme', 'petit suisse', 'emmental', 'comte', 'gruyere', 'parmesan', 'mozzarella', 'ricotta', 'chevre', 'brebis', 'kiri', 'vache qui rit', 'feta', 'camembert', 'brie', 'roquefort', 'mascarpone',
        'milk', 'yogurt', 'yoghurt', 'cheese', 'butter', 'cream', 'laughing cow'],
      x: ['lait de coco', 'lait d amande', 'lait d avoine', 'lait de riz', 'lait de soja', 'lait maternel', 'lait de noisette', 'creme de riz', 'creme de marrons', 'creme de marron', 'beurre de cacahuete', 'beurre de cacahouete', 'beurre d amande', 'beurre de cacao',
        'coconut milk', 'almond milk', 'oat milk', 'rice milk', 'soy milk', 'breast milk', 'peanut butter', 'almond butter', 'hazelnut butter', 'cocoa butter', 'rice cream', 'cream of rice'] },
    { k: 'nuts', emoji: '🌰', fr: 'Fruits à coque (amande, noisette, noix…)', en: 'Tree nuts (almond, hazelnut, walnut…)', sf: 'Fruits à coque', se: 'Tree nuts',
      w: ['amande', 'noisette', 'noix', 'cajou', 'pistache', 'pecan', 'macadamia', 'almond', 'hazelnut', 'walnut', 'cashew', 'pistachio', 'brazil nut'],
      x: ['noix de coco', 'noix de muscade', 'noix de saint jacques', 'coconut', 'nutmeg'] },
    { k: 'celery', emoji: '🥬', fr: 'Céleri', en: 'Celery', sf: 'Céleri', se: 'Celery', w: ['celeri', 'celery', 'celeriac'] },
    { k: 'mustard', emoji: '🟡', fr: 'Moutarde', en: 'Mustard', sf: 'Moutarde', se: 'Mustard', w: ['moutarde', 'mustard'] },
    { k: 'sesame', emoji: '⚪', fr: 'Sésame', en: 'Sesame', sf: 'Sésame', se: 'Sesame', w: ['sesame', 'tahini', 'tahin', 'houmous', 'hummus', 'gomasio'] },
    { k: 'sulphite', emoji: '🍇', fr: 'Sulfites', en: 'Sulphites', sf: 'Sulfites', se: 'Sulphites', w: ['sulfite', 'sulphite', 'anhydride sulfureux'] },
    { k: 'lupin', emoji: '🌼', fr: 'Lupin', en: 'Lupin', sf: 'Lupin', se: 'Lupin', w: ['lupin'] },
    { k: 'mollusc', emoji: '🐚', fr: 'Mollusques (moule, calamar…)', en: 'Molluscs (mussel, squid…)', sf: 'Mollusques', se: 'Molluscs',
      w: ['moule', 'huitre', 'calamar', 'calmar', 'encornet', 'seiche', 'poulpe', 'saint jacques', 'bulot', 'palourde', 'escargot', 'mussel', 'oyster', 'squid', 'octopus', 'scallop', 'clam', 'snail', 'cuttlefish'] }
  ];
  const ALG_BY = Object.fromEntries(ALLERGENS.map(a => [a.k, a]));
  // reactions that can be ticked on a solid-food meal (several at once)
  const REACTIONS = [['redness', 'Rougeurs', 'Redness'], ['spots', 'Boutons', 'Spots'], ['vomit', 'Vomi', 'Vomiting'], ['diarrhea', 'Diarrhée', 'Diarrhoea'], ['swelling', 'Gonflement', 'Swelling'], ['other', 'Autre', 'Other']];
  const REACT_KEYS = REACTIONS.map(r => r[0]);
  const POOP_SIZES = ['small', 'medium', 'large', 'xl'];
  // times of day typed in Settings (minutes after midnight)
  const TIME_FIELDS = {
    routineAt: { def: 18 * 60 },    // evening routine starts
    nightAt: { def: 19 * 60 },      // night sleep starts
    feedCutoff: { def: 17 * 60 },   // no planned feed from this time on (the routine includes it)
    remVitDAt: { def: 10 * 60 }     // vitamin D reminder shows from this time if none is logged today
  };
  const DAY = 86400000;
  const RGO_MIN = 50;         // reflux (RGO) milestone on the feed bar: minutes after the end of a feed
  const SHORT_NAP_MIN = 35;   // a sleep of 35 min or less ...
  const SHORT_NAP_CUT = 15;   // ... shortens the next awake time by 15 min
  const ML_PER_OZ = 29.5735;
  const RESUME_WINDOW_MS = 20 * 60000;   // a stopped timer can be resumed for 20 minutes
  // numbers typed in Settings (minutes): default, allowed range and the +/- step of the buttons
  const NUM_FIELDS = {
    cdMinutes: { def: 15, min: 1, max: 180, step: 1 },   // sleep countdown length
    napMin: { def: 90, min: 1, max: 600, step: 5 },      // best time before a nap: from
    napMax: { def: 120, min: 1, max: 600, step: 5 },     // best time before a nap: to
    napLimit: { def: 150, min: 1, max: 600, step: 5 },   // maximum time awake
    napMorning: { def: 0, min: 0, max: 240, step: 5 },   // extra awake time after the night sleep (morning)
    feedMin: { def: 120, min: 1, max: 600, step: 5 },    // best time before a feed: from
    feedMax: { def: 180, min: 1, max: 600, step: 5 },    // best time before a feed: to
    feedLimit: { def: 210, min: 1, max: 600, step: 5 }   // maximum time since the last feed
  };

  const STR = {
    fr: {
      sleeping: 'Dodo', eating: 'Repas', pooping: 'Couche',
      tapStart: 'Lancer le chrono', tapPoop: 'Enregistrer',
      noSleep: 'Aucun dodo enregistré.', noEat: 'Aucun repas enregistré.', noPoop: 'Aucune couche enregistrée.', noObs: 'Aucun événement de santé noté.',
      copySleep: 'Copier les dodos', copyEat: 'Copier les repas', copyPoop: 'Copier les couches', copyObs: 'Copier la santé', clear: 'Effacer',
      copyAll: 'Copier les données', deleteAll: 'Tout archiver',
      cancel: 'Annuler', save: 'Enregistrer', edit: 'Modifier',
      dateTime: 'Date et heure', duration: 'Durée', size: 'Taille', milkLabel: 'Lait dans le biberon',
      howBig: 'Quelle taille ?', small: 'Petit', medium: 'Moyen', large: 'Gros', xl: 'Très gros',
      menu: 'Menu', discard: 'Abandonner', start: 'Lancer le chrono', stop: 'Arrêter et enregistrer',
      pause: 'Pause', resume: 'Reprendre', ready: 'Prêt', recording: 'En cours', paused: 'En pause',
      feeding: 'Repas', sleepingNow: 'Dodo', breastfeeding: 'Allaitement', bottle: 'Biberon', left: 'Gauche', right: 'Droit', endTime: 'Heure de fin',
      whichSide: 'Quel sein ?', chronoAdjust: 'Timer', startAdjust: 'Heure de départ', obsQuick: 'Santé',
      sleepType: 'Type de dodo', sleepNone: 'Choisir…',
      settings: 'Paramètres', archive: 'Archives', language: 'Langue', volumeUnit: 'Unité de volume',
      durLink: 'La durée modifie l’heure de fin',
      durLinkHelp: 'Activé : changer la durée d’une entrée déplace son heure de fin. Désactivé : seule la durée change, et un avertissement s’affiche à l’enregistrement si les heures ne correspondent plus.',
      mismatchTitle: 'Les heures ne correspondent plus',
      mismatchBody: (exp, rec) => `Début + durée donnent une fin à ${exp}, mais l’heure de fin enregistrée est ${rec}.`,
      mismatchContinue: 'Continuer la modification', mismatchSave: 'Enregistrer tel quel',
      snack: 'En-cas', fullBottle: 'Biberon',
      startedSince: { sleep: 'Dodo commencé depuis', fall: 'Endormissement commencé depuis', bottle: 'Biberon commencé depuis', breast: 'Allaitement commencé depuis' }, ago: '',
      trends: 'Tendances', back: 'Retour', mSleep: 'Dodo', mEat: 'Repas', mPoop: 'Couches',
      no7: 'Aucune donnée sur les 7 derniers jours.', tapDay: 'Appuyez sur un jour pour voir le détail sur 24 h',
      d7: '7 jours', noDay: 'Aucune entrée ce jour pour cette vue.', today: 'Auj.',
      hSleep: 'Sommeil · 7 derniers jours', hMilk: 'Lait · 7 derniers jours', hPoop: 'Couches · 7 derniers jours',
      wSleep: 'Dodo', wPoop: 'Caca', wObs: 'Santé',
      anomaly: 'Anomalie', anomalyKind: 'Type d’anomalie', anomalyPlaceholder: 'Précisez l’anomalie',
      anomLabel: 'Anomalie', anomColor: 'couleur', anomBlood: 'sang', anomOther: 'autre', anomOtherBtn: 'Autre', anomColorBtn: 'Couleur', anomBloodBtn: 'Sang',
      delAllTitle: 'Tout archiver ?', delAllBody: 'Toutes les entrées (dodos, repas, couches, santé) quittent l’accueil. Elles restent consultables dans les Archives.',
      clearTitle: { sleep: 'Effacer les dodos ?', eat: 'Effacer les repas ?', poop: 'Effacer les couches ?', obs: 'Effacer la santé ?' },
      clearBody: 'Ces entrées seront définitivement supprimées. Action irréversible.',
      delAllCta: 'Tout archiver', clearCta: 'Effacer',
      kind: { sleep: 'dodo', eat: 'repas', poop: 'couche', obs: 'santé', fall: 'endormissement' },
      copied: 'Copié dans le presse-papiers', copyFail: 'Accès au presse-papiers impossible',
      nothingCopy: 'Rien à copier', entryUpdated: 'Entrée mise à jour', badDate: 'Entrez une date et heure valides',
      allDeleted: 'Toutes les données archivées', cleared: 'Effacé',
      obs: 'Santé', obsSub: 'Noter un événement de santé',
      obsWhat: 'Que se passe-t-il ?', obsHint: 'Régurgitation et Toux : un appui enregistre à l’heure actuelle', obsKind: 'Type',
      obsLogged: 'Santé : noté ✓',
      kidPerChild: 'Les entrées, les chronos et tous les réglages (sauf la langue) sont propres à chaque enfant.',
      vbTitle: 'Carnet de vaccins', vbOpen: '📒 Carnet de vaccins', vbLate: 'En retard', vbNow: 'À faire', vbSoon: 'Bientôt (30 jours)', vbLater: 'À venir', vbDone: 'Fait', vbGone: 'Plus à faire',
      vbDue: (d, a) => `prévu vers le ${d} (${a})`, vbDueRange: (d, m1, a2) => `prévu entre ${m1} et ${a2} (dès le ${d})`, vbSingle: 'Dose unique', vbDoneOn: (d) => `fait le ${d}`, vbSeason: 'avant le 1er hiver, selon la saison',
      vbGoneTxt: 'âge limite dépassé, voir avec le médecin', vbNone: 'Aucun vaccin noté pour l’instant.', vbNoBirth: (n) => `Ajoutez la date de naissance de ${n} pour calculer les dates prévues.`, vbAddBirth: '✎ Ajouter la date de naissance',
      vbSituation: 'selon la situation, voir avec le médecin',
      vbNote: 'D’après le calendrier vaccinal français 2026. Ce carnet est un repère, pas un avis médical : le médecin peut adapter les dates. Une dose notée sans numéro compte pour la première dose pas encore faite. Enfant né avant 2025 : le calendrier de l’époque différait (méningocoque C), vérifiez avec le carnet de santé.',
      ageM: (m) => (m >= 24 && m % 12 === 0 ? `${m / 12} ans` : `${m} mois`), atBirth: 'naissance',
      kidNoName: 'Bébé', kidChip: 'Profil de l’enfant', kidsTitle: 'Enfants', kidEdit: (n) => `✎ Modifier le profil de ${n}`, kidAdd: '+ Ajouter un enfant', kidBusy: '● chrono en cours',
      profFirstTitle: 'Bienvenue ! Le profil de bébé', profFirstBody: 'Les entrées déjà enregistrées seront rattachées à ce profil. Tout reste modifiable dans les réglages.',
      profNewTitle: 'Nouvel enfant', profNewBody: 'Il démarre avec ses propres entrées et les réglages par défaut.', profEditTitle: (n) => `Profil de ${n}`,
      profName: 'Prénom', profNamePh: 'Ex. Léa', profBirth: 'Date de naissance', profSex: 'Sexe', profSexHelp: 'Utile pour les courbes de croissance.', sexF: 'Fille', sexM: 'Garçon',
      profSave: 'Enregistrer', profLater: 'Plus tard', profDel: 'Supprimer ce profil', needName: 'Indiquez un prénom', badBirth: 'La date de naissance ne peut pas être dans le futur',
      smOpen: '🩺 Résumé pour le médecin', smTitle: 'Résumé', smCopy: '📋 Copier le résumé', smCopied: 'Résumé copié',
      smDays: (n) => `${n} jours`, smOf: (n, a) => `Résumé de ${n}${a ? ` (${a})` : ''}`, smRange: (a, b, n) => `Du ${a} au ${b} (${n} jours)`,
      smAvgOn: (n) => `Moyennes par jour calculées sur ${n} jour${n > 1 ? 's' : ''} (depuis la première entrée).`,
      smNone: 'Aucune entrée sur cette période.', smNoSec: 'Rien de noté sur cette période.',
      smSleep: '🌙 Sommeil', smSleepDay: 'Sommeil par jour', smNaps: 'Dodos par jour', smLongest: 'Plus long dodo',
      smFeed: '🍼 Repas', smBottles: 'Biberons par jour', smMilk: 'Lait au biberon par jour', smPerBottle: 'Par biberon', smBreasts: 'Tétées par jour', smBreastDur: 'Durée moyenne d’une tétée', smSolids: 'Repas de diversification', smNewFoods: 'Nouveaux aliments',
      smDiaper: '🧷 Couches', smPees: 'Pipis par jour', smPoos: 'Cacas par jour', smAnoms: 'Anomalies',
      smHealth: '🩺 Santé', smSpit: 'Régurgitations', smCough: 'Toux', smEvents: 'Événements',
      smFooter: 'Résumé fait avec Little Tracker.',
      bkTitle: 'Sauvegarde', bkHelp: 'Enregistre tout le contenu de l’appli (tous les enfants, leurs entrées, archives, chronos et réglages, la langue) dans un fichier, rangé dans le dossier Téléchargements du téléphone. Gardez-le en lieu sûr (par exemple sur un ordinateur ou un cloud) : il permet de tout récupérer après un changement de téléphone ou une désinstallation.',
      bkSave: '💾 Enregistrer une sauvegarde', bkLoad: '📂 Restaurer une sauvegarde', bkSaved: (f) => `Sauvegarde enregistrée : ${f}`, bkFail: 'La sauvegarde n’a pas pu être enregistrée',
      bkBad: 'Ce fichier n’est pas une sauvegarde de Little Tracker', bkAskTitle: 'Restaurer cette sauvegarde ?', bkFrom: (d) => `Sauvegarde du ${d}`,
      bkKid: (n, c) => `${n} : ${c} entrée${c > 1 ? 's' : ''}`, bkWarn: 'Tout ce que contient l’appli sur ce téléphone sera remplacé par la sauvegarde. Conseil : enregistrez d’abord une sauvegarde de l’état actuel.',
      bkGo: 'Tout remplacer', bkDone: 'Sauvegarde restaurée', bkErr: 'La restauration a échoué : rien n’a été changé',
      kidDelTitle: (n) => `Supprimer le profil de ${n} ?`, kidDelBody: 'Toutes ses entrées, ses archives, ses chronos et ses réglages seront effacés définitivement de ce téléphone.', kidDelCta: 'Supprimer', kidSaved: 'Profil enregistré ✓', kidDeleted: 'Profil supprimé',
      vaxPick: 'Quel vaccin ?', vaxMust: 'Obligatoires', vaxRec: 'Recommandés ou selon la situation', vaxOld: 'Ancien calendrier', vaxChange: 'Changer',
      vaxBrand: 'Nom du vaccin (facultatif)', doseLbl: 'Dose (facultatif)', doseName: { 1: '1re dose', 2: '2e dose', 3: '3e dose', r: 'Rappel' },
      medLastOf: (m, a, t) => `Dernière prise de ${m} : il y a ${a} (${t})`, medLastAny: (m, a) => `Dernière : ${m}, il y a ${a}`,
      agoMin: (n) => `${n} min`, agoHM: (h, m) => `${h} h ${String(m).padStart(2, '0')}`, agoNow: 'moins d’une minute', yesterday: 'hier', tomorrow: 'demain',
      paraTitle: 'Paracétamol', paraSoon: (a, m, t) => `Dernière prise de paracétamol il y a ${a} (${m} à ${t}) : moins de 6 h.`, paraNext: (t) => `Prochaine prise possible à partir de ${t}.`,
      paraMany: (n) => `Déjà ${n} prises de paracétamol ces dernières 24 h.`,
      paraSrc: 'Repère de la notice (Doliprane 2,4 % suspension buvable, base de données publique des médicaments) : au moins 6 h entre deux prises et pas plus de 4 prises par jour. Tous les paracétamols comptent ensemble (Doliprane, Dafalgan, Efferalgan…). En cas de doute, demandez au médecin ou au pharmacien.',
      saveAnyway: 'Enregistrer quand même',
      medLbl: 'Médicament', medPh: 'Nom du médicament', medQty: 'Quantité (facultatif)', medQtyPh: 'ex. 2,5 ml ou 4 gouttes', medRecent: 'Derniers médicaments',
      tempLbl: 'Température (facultatif)', tempPh: 'ex. 38,5',
      needVax: 'Choisissez un vaccin', needMed: 'Indiquez le nom du médicament', badTemp: 'Température entre 34 et 43 °C',
      mWt: 'Poids', mLen: 'Taille', mHc: 'Tour de tête', wtPh: 'ex. 6,2', lenPh: 'ex. 62', hcPh: 'ex. 41',
      measHint: 'Remplissez une, deux ou trois mesures. Enregistré à l’heure actuelle ; la date se change ensuite avec ✎.',
      needMeasure: 'Notez au moins une mesure', badWt: 'Poids entre 0,5 et 30 kg', badLen: 'Taille entre 30 et 130 cm', badHc: 'Tour de tête entre 20 et 60 cm',
      remTitle: 'Rappels', remVitDTitle: 'Rappel vitamine D', remVitDHelp: 'Un bandeau sur l’accueil à partir de l’heure choisie, tant qu’aucune vitamine D (Vitamine D, ZymaD, Adrigyl…) n’est notée ce jour-là. « Noter » ouvre la fenêtre Médicament déjà remplie.', remVitDAt: 'À partir de',
      remParaTitle: 'Rappel paracétamol', remParaHelp: 'Après une prise de paracétamol, un bandeau indique l’heure de la prochaine prise possible (6 h après, pas plus de 4 prises en 24 h), jusqu’à cette heure.',
      remLateTitle: 'Rappel repas ou dodo en retard', remLateHelp: 'Un bandeau quand la barre « moment idéal » du dodo ou du repas dépasse la limite (zone rouge). Utilise les durées des réglages Dodo et Repas.',
      remVitD: 'Vitamine D : pas encore donnée aujourd’hui.', remNote: 'Noter', remClose: 'Fermer le rappel',
      remPara: (t) => `Paracétamol : prochaine prise possible à partir de ${t}.`, remNap: (a, b) => `Dodo en retard : éveillé depuis ${a} (limite ${b}).`, remFeed: (a, b) => `Repas en retard : dernier repas il y a ${a} (limite ${b}).`,
      algOpen: '🥚 Allergènes', algTitle: 'Allergènes', algTag: 'allergène', algFirstTag: 'allergène, 1re fois', algFirstRow: (list) => `1re fois : ${list}`,
      algCount: (n) => `${n} allergène${n > 1 ? 's' : ''} sur 14 déjà donné${n > 1 ? 's' : ''}`, algFirstOn: (d, food) => `1re fois le ${d} (${food})`, algNotYet: 'Pas encore donné',
      algReacted: (dates) => `Réaction notée après un repas qui en contenait : ${dates}`, algReactTitle: 'Réactions notées', algNoReact: 'Aucune réaction notée.',
      algReactHint: 'Une réaction se note sur le repas : ✎ puis « Réaction ».',
      algNote: 'Les 14 allergènes à déclarer en Europe. Ils sont reconnus d’après le nom de l’aliment tapé : un plat préparé (« purée », « soupe »…) peut en contenir sans être reconnu. Ce n’est pas un avis médical : en cas de réaction, demandez conseil au médecin.',
      reactLbl: 'Réaction après ce repas (facultatif)', reactNotePh: 'Laquelle ?', reactRow: (r) => `Réaction : ${r}`,
      smAlgFirst: 'Allergènes donnés pour la 1re fois', smReacts: 'Réactions après un repas',
      grTitle: 'Croissance', grOpen: '📏 Croissance (courbes OMS)', grLast: 'Dernière mesure', grNoneTab: 'Pas encore de mesure.',
      grNone: 'Aucune mesure notée. Ajoutez-en avec 📏 Mesure dans la fenêtre Santé.', grList: 'Toutes les mesures',
      grNoBirth: (n) => `Ajoutez la date de naissance de ${n} pour placer les mesures sur les courbes.`,
      grNoSex: (n) => `Indiquez si ${n} est une fille ou un garçon : les courbes OMS ne sont pas les mêmes.`, grFix: '✎ Compléter le profil',
      grOver: 'Les courbes de cette page vont de la naissance à 2 ans : les mesures prises après 2 ans sont listées sans courbe ni percentile.',
      grPct: (p) => `${p}${p === 1 ? 'er' : 'e'} percentile`, grLow: 'sous le 1er percentile', grHigh: 'au-dessus du 99e percentile',
      grAt: (a) => `à ${a}`, grBirth: 'à la naissance', grAxis: 'âge (mois)',
      grLegend: 'Zone colorée : du 3e au 97e percentile. Ligne pleine : 50e (médiane). Pointillés : 15e et 85e.',
      grNote: 'Courbes OMS (normes de croissance de l’Organisation mondiale de la santé, 0-2 ans). Le carnet de santé français utilise d’autres courbes (2018) : les percentiles peuvent un peu différer. Un percentile dit combien d’enfants du même âge et du même sexe ont une mesure plus petite (50e = la moitié). Ce n’est pas un avis médical : c’est l’évolution au fil du temps qui compte, à voir avec le médecin.',
      poopLogged: 'Caca enregistré 💩',
      diaperKind: { pee: 'Pipi', poop: 'Caca', both: 'Pipi + caca' }, diaperTitle: 'Couche', diaperWhat: 'Qu’y a-t-il dans la couche ?', diaperPick: 'Choisissez pipi, caca ou pipi + caca',
      diaperLogged: { pee: 'Pipi enregistré 💧', poop: 'Caca enregistré 💩', both: 'Pipi + caca enregistré 💧💩' }, diaperType: 'Contenu',
      peeN: (n) => `${n} pipi${n > 1 ? 's' : ''}`, pooN: (n) => `${n} caca${n > 1 ? 's' : ''}`, peesLbl: 'Pipis', poosLbl: 'Cacas',
      avgDiaper: (p, c) => `moy ${p} pipis et ${c} cacas par jour`,
      allEntries: 'Toutes les entrées', actions: 'Actions', less: 'Réduire', showActions: 'Afficher les actions',
      feedDefault: 'Type de repas par défaut', feedDefaultHelp: 'Choix présélectionné à l’ouverture d’un nouveau repas ; modifiable à tout moment dans le chrono.',
      breastVolume: 'Volume bu au sein', sideRequired: 'Indiquez le sein pour enregistrer l’allaitement.',
      napSetTitle: 'Temps optimal avant la sieste',
      napHelp: 'Affiche sur l’accueil une barre qui suit le temps écoulé depuis la fin du dernier dodo : grise avant la durée optimale, verte pendant, orange jusqu’à la limite, puis rouge. Si la dernière sieste a duré 35 min ou moins, tous les jalons sont raccourcis de 15 min. Allongement du matin : après le dodo de nuit, tous les jalons sont allongés de ces minutes (0 = rien). Les durées sont en minutes.',
      napMin: 'Durée optimale min', napMax: 'Durée optimale max', napLimit: 'Limite max', napMorning: 'Allongement du matin',
      napTitle: 'Moment idéal pour le dodo', napEarly: 'Pas encore l’heure', napIdeal: 'C’est le moment !', napLate: 'Il est temps !', napOver: 'Limite dépassée',
      napSleeping: 'Bébé dort', napNone: 'Aucun dodo enregistré', napAwake: (t) => `Éveillé depuis ${t}`,
      napShortened: (n) => `⚡ Éveil raccourci de ${n} min`, napShortenedWhy: (m) => `éveil raccourci : dernière sieste de ${m} min ou moins`,
      feedSetTitle: 'Temps optimal avant le repas',
      feedHelp: 'Affiche sous la barre du dodo une barre qui suit le temps écoulé depuis la fin du dernier repas : grise avant la durée optimale, verte pendant, orange jusqu’à la limite, puis rouge. Les durées sont en minutes.',
      feedBarTitle: 'Moment idéal pour le repas', feedEating: 'Bébé mange', feedNone: 'Aucun repas enregistré', feedSince: (t) => `Dernier repas il y a ${t}`,
      planTitle: 'Scénario de la journée', planSleep: 'Dodo', planEat: 'Repas', planPred: 'prévu', planPredLegend: 'Prévu (grisé)',
      planRoutine: 'Routine du soir', planNight: 'Dodo de nuit', planFrom: (t) => `dès ${t}`,
      routineSetTitle: 'Routine du soir et dodo de nuit',
      routineHelp: 'Ces heures bornent le scénario de la journée : un dodo ou un repas prévu qui chevauche la routine ou le dodo de nuit n’est pas affiché. Aucun repas n’est prévu à partir de « Dernier repas hors routine », car le repas fait partie de la routine.',
      routineAt: 'Début de la routine du soir', nightAt: 'Dodo de nuit', feedCutoff: 'Dernier repas hors routine',
      rgoTitle: 'RGO (reflux)', rgoHelp: 'Ajoute un jalon à 50 minutes après la fin du repas sur la barre des repas : « Tenir bébé droit » avant ce repère, « TummyTime OK » une fois dépassé.',
      rgoHold: '🧍 Tenir bébé droit', rgoOk: '✅ TummyTime OK',
      solid: 'Diversification', solidTitle: 'Repas de diversification', solidSave: 'Valider le repas',
      solidTimeHint: 'Heure = validation (modifiable ensuite)', ingredients: 'Aliments · quantité facultative',
      ingPh: (n) => `Aliment ${n}`, qtyPh: 'Quantité', addIng: '+ Ajouter un aliment', recentMeals: 'Derniers repas',
      solidSaved: 'Repas enregistré ✓', solidEmpty: 'Ajoutez au moins un aliment', ingCount: (n) => `${n} aliment${n > 1 ? 's' : ''}`,
      confirm: 'Valider', consistency: 'Consistance', typeName: { sleep: 'Dodo', eat: 'Repas', fall: 'Endormissement' },
      startNow: 'Lancer maintenant', countdown: 'Compte à rebours', cdStatus: '⏳ Le dodo démarre dans', cdSub: 'Départ dans',
      cdAria: (n) => `Compte à rebours de ${n} minutes`,
      startedAt: 'Début', fromTime: 'dès', savedSuffix: ' enregistré ✓',
      wake: 'Réveil', fallTitle: 'Endormissement', fallBack: 'Se rendort', wakeFinal: 'Réveil définitif', fallRunning: 'Endormissement en cours',
      needMode: 'Choisissez d’abord un type de dodo', okBtn: 'OK', editPosStart: 'Modifier l’heure de départ',
      seriesSince: (t) => `Série commencée depuis ${t}`,
      posTitle: 'Position', posDur: 'Durée', posDelete: '🗑 Supprimer cette position', posDelTitle: 'Où va son temps ?',
      posDelPrev: 'À la position d’avant', posDelNext: 'À la position suivante', posDelTotal: 'Retiré du total',
      phaseName: { D: 'Dodo', E: 'Endormissement' }, phaseRun: { D: 'Dodo en cours', E: 'Endormissement en cours' }, dTotal: (t) => `Dodo total ${t}`, sleepState: 'État',
      startMinus: (n) => `Heure de départ ${n} min plus tôt`, startPlus: (n) => `Heure de départ ${n} min plus tard`,
      bLineTitle: 'Sein', bVolume: 'Volume', bDelete: '🗑 Supprimer ce sein', bDelTitle: 'Où va le temps passé sur ce sein ?', bDelOther: 'À l’autre sein',
      fillTitle: (side) => `Dernier allaitement au sein ${side} ?`, fillBody: 'Aucun allaitement n’est enregistré sur ce sein : choisissez pour remplir la quantité.',
      fillGaps: { lt2: 'Moins de 2h', mid: '2h à 5h30', ge5: '5h30 ou plus' }, fillNone: 'Ne rien remplir',
      resumeTitle: { sleep: 'Reprendre le dodo', fall: 'Reprendre l’endormissement' },
      resumeStopped: (t, m) => `Arrêté à ${t}, il y a ${m} min.`,
      resumeAdd: (m) => `Ajouter les ${m} min écoulées`, resumeNoAdd: 'Reprendre sans ce temps',
      resumeDrop: { sleep: (t) => `⚠️ Le dodo en cours (depuis ${t}) sera abandonné, sans être enregistré.`, fall: (t) => `⚠️ L’endormissement en cours (depuis ${t}) sera abandonné, sans être enregistré.` }, seqTotal: 'Durée totale', undoChange: 'Annuler le dernier changement',
      consTitle: 'Consistance des cacas',
      consHelp: 'Activé : choisir Liquide, Purée ou Solide en plus de la taille. Désactivé : seule la taille est demandée (les consistances déjà saisies sont conservées).',
      cdTitle: 'Compte à rebours avant le dodo',
      cdHelp: 'Activé : un bouton « Compte à rebours » permet de lancer le chrono dodo après le délai choisi. Désactivé : le bouton disparaît.',
      cdLength: 'Durée du décompte', minutes: 'Minutes',
      switchTitle: (ct) => `Un chrono ${ct} est déjà en cours`,
      switchBody: (nt) => `Voulez-vous l’arrêter et l’enregistrer pour lancer le ${nt}, ou garder les deux chronos en même temps ?`,
      switchStop: (ct, nt) => `Arrêter le ${ct} et lancer le ${nt}`, keepBoth: 'Garder les deux en même temps',
      copiedN: (n) => `${n} entrée${n > 1 ? 's' : ''} copiée${n > 1 ? 's' : ''}`, copiedAll: (n) => `Les ${n} entrées ont été copiées`,
      shareTitle: 'Copier les données pour…', shareRead: '👀 Les lire', shareReadSub: 'Texte lisible, à envoyer ou à garder (comme avant)',
      shareSheet: '📊 Pour un tableur (Excel)', shareSheetSub: 'Une ligne par entrée, valeurs sans unités séparées par des « ; », à coller dans Excel',
      shareMove: '📲 Un autre téléphone', shareMoveSub: 'Texte codé avec les entrées de l’accueil, à coller dans Little Tracker sur l’autre téléphone (Paramètres › icône d’import en haut)',
      moveHead: (n) => `Little Tracker · transfert de ${n} entrée${n > 1 ? 's' : ''}\nÀ coller dans Little Tracker : Paramètres › icône d’import en haut`,
      movedAll: (n) => `Code de transfert copié (${n} entrée${n > 1 ? 's' : ''})`,
      importTitle: 'Importer des données', importBtn: 'Importer des données',
      importHelp: 'Sur l’autre téléphone : « Copier les données » › « Un autre téléphone », envoyez le message, puis collez-le ici en entier.',
      importPlaceholder: 'Collez ici le message reçu',
      importPaste: 'Coller', importGo: 'Importer',
      impNone: 'Aucun code de transfert trouvé dans ce texte.', impBad: 'Code de transfert illisible (message incomplet ?).',
      impSum: (a, u, s) => [a ? `${a} nouvelle${a > 1 ? 's' : ''} entrée${a > 1 ? 's' : ''}` : '', u ? `${u} mise${u > 1 ? 's' : ''} à jour` : '', s ? `${s} déjà présente${s > 1 ? 's' : ''}` : ''].filter(Boolean).join(', '),
      impNothing: 'Rien de nouveau : tout est déjà présent.',
      imported: (n) => `${n} entrée${n > 1 ? 's' : ''} importée${n > 1 ? 's' : ''}`,
      more: (n) => `+${n} entrée${n > 1 ? 's' : ''}`, showMore: (n) => (n === 1 ? 'Voir l’autre entrée' : `Voir les ${n} autres`),
      all: 'Tout', newestFirst: '↓ Récentes d’abord', oldestFirst: '↑ Anciennes d’abord',
      noEntryType: 'Aucune entrée de ce type.', noEntry: 'Aucune entrée pour le moment.',
      times: 'x', sideWord: { left: 'sein gauche', right: 'sein droit' },
      avgSleep: (v) => `moy ${v} h par jour`, avgPoop: (v) => `moy ${v} par jour`,
      sumEat: (feeds, ml) => `${feeds} repas · moy ${ml} ml par jour`,
      last3w: '3 dernières semaines', daysWithData: (d) => `${d} jour${d > 1 ? 's' : ''} avec données`, peakAt: (h) => `pic vers ${h}h`,
      eatDistTitle: 'Répartition des repas sur la journée', poopDistTitle: 'Cacas : répartition moyenne sur la journée', noData: 'Aucune donnée',
      sleepFreqTitle: 'Fréquence par heure de début', sleepFreqSub: (n) => `${n} dodos sur 3 semaines`, sleepsStarted: 'Dodos commencés',
      durTitle: 'Durée selon l’heure de début', durDesc: 'Chaque point est un dodo : plus il est haut, plus il a duré. Les points qui s’empilent montrent les horaires habituels.',
      last7: '7 derniers jours', earlier: 'Avant',
      volTitle: 'Volume selon l’heure de début', volDesc: 'Chaque point est un repas : plus il est haut, plus bébé a bu. Les points qui s’empilent montrent les horaires habituels.',
      daySleep: (h, n) => `${h} h de sommeil · ${n} dodo${n === 1 ? '' : 's'}`, dayEat: (ml, n) => `${ml} ml · ${n} repas`, dayPoop: (n) => `${n} caca${n === 1 ? '' : 's'}`,
      ax: ['0h', '6h', '12h', '18h', '24h']
    },
    en: {
      sleeping: 'Sleeping', eating: 'Eating', pooping: 'Diaper',
      tapStart: 'Start the timer', tapPoop: 'Log it now',
      noSleep: 'No sleeps logged yet.', noEat: 'No feeds logged yet.', noPoop: 'No diapers logged yet.', noObs: 'No health events logged yet.',
      copySleep: 'Copy sleep data', copyEat: 'Copy feed data', copyPoop: 'Copy diaper data', copyObs: 'Copy health data', clear: 'Clear',
      copyAll: 'Copy all data', deleteAll: 'Archive all',
      cancel: 'Cancel', save: 'Save', edit: 'Edit',
      dateTime: 'Date & time', duration: 'Duration', size: 'Size', milkLabel: 'Milk in the bottle',
      howBig: 'How big was it?', small: 'Small', medium: 'Medium', large: 'Large', xl: 'XL',
      menu: 'Menu', discard: 'Discard', start: 'Start timer', stop: 'Stop & save',
      pause: 'Pause', resume: 'Resume', ready: 'Ready', recording: 'Recording', paused: 'Paused',
      feeding: 'Feeding', sleepingNow: 'Sleeping', breastfeeding: 'Breastfeeding', bottle: 'Bottle', left: 'Left', right: 'Right', endTime: 'End time',
      whichSide: 'Which side?', chronoAdjust: 'Timer', startAdjust: 'Start time', obsQuick: 'Health',
      sleepType: 'Sleep type', sleepNone: 'Choose…',
      settings: 'Settings', archive: 'Archive', language: 'Language', volumeUnit: 'Volume unit',
      durLink: 'Duration changes the end time',
      durLinkHelp: 'On: changing an entry’s duration moves its end time. Off: only the duration changes, and a warning appears when saving if the times no longer match.',
      mismatchTitle: 'The times no longer match',
      mismatchBody: (exp, rec) => `Start + duration gives an end at ${exp}, but the saved end time is ${rec}.`,
      mismatchContinue: 'Keep editing', mismatchSave: 'Save as is',
      snack: 'Snack', fullBottle: 'Bottle',
      startedSince: { sleep: 'Sleep started', fall: 'Falling asleep started', bottle: 'Bottle started', breast: 'Breastfeed started' }, ago: ' ago',
      trends: 'Trends', back: 'Back', mSleep: 'Sleep', mEat: 'Feeds', mPoop: 'Diapers',
      no7: 'No data in the last 7 days yet.', tapDay: 'Tap a day to see its 24-hour view',
      d7: '7 days', noDay: 'No entries on this day for this view.', today: 'Today',
      hSleep: 'Sleep · last 7 days', hMilk: 'Milk · last 7 days', hPoop: 'Diapers · last 7 days',
      wSleep: 'Sleep', wPoop: 'Poop', wObs: 'Health',
      anomaly: 'Anomaly', anomalyKind: 'Anomaly type', anomalyPlaceholder: 'Describe the anomaly',
      anomLabel: 'Anomaly', anomColor: 'color', anomBlood: 'blood', anomOther: 'other', anomOtherBtn: 'Other', anomColorBtn: 'Color', anomBloodBtn: 'Blood',
      delAllTitle: 'Archive everything?', delAllBody: 'Every sleep, feed, diaper and health entry leaves the home screen. They stay available in the Archive.',
      clearTitle: { sleep: 'Clear sleep data?', eat: 'Clear feed data?', poop: 'Clear diaper data?', obs: 'Clear health data?' },
      clearBody: 'This permanently removes these entries. This can’t be undone.',
      delAllCta: 'Archive all', clearCta: 'Clear',
      kind: { sleep: 'sleep', eat: 'feed', poop: 'diaper', obs: 'health', fall: 'falling asleep' },
      copied: 'Copied to clipboard', copyFail: 'Couldn’t access clipboard',
      nothingCopy: 'Nothing to copy', entryUpdated: 'Entry updated', badDate: 'Enter a valid date & time',
      allDeleted: 'All data archived', cleared: 'Cleared',
      obs: 'Health', obsSub: 'Log a health event',
      obsWhat: 'What’s happening?', obsHint: 'Spit-up and Cough: one tap logs it at the current time', obsKind: 'Type',
      obsLogged: 'Health: logged ✓',
      kidPerChild: 'Entries, timers and every setting (except the language) belong to each child.',
      vbTitle: 'Vaccine book', vbOpen: '📒 Vaccine book', vbLate: 'Overdue', vbNow: 'Due now', vbSoon: 'Soon (30 days)', vbLater: 'Later', vbDone: 'Done', vbGone: 'No longer due',
      vbDue: (d, a) => `due around ${d} (${a})`, vbDueRange: (d, m1, a2) => `due between ${m1} and ${a2} (from ${d})`, vbSingle: 'Single dose', vbDoneOn: (d) => `done on ${d}`, vbSeason: 'before the first winter, depending on the season',
      vbGoneTxt: 'age limit passed, ask the doctor', vbNone: 'No vaccine logged yet.', vbNoBirth: (n) => `Add ${n}’s date of birth to work out the due dates.`, vbAddBirth: '✎ Add the date of birth',
      vbSituation: 'depending on the situation, ask the doctor',
      vbNote: 'Based on the 2026 French vaccination schedule. This book is a guide, not medical advice: the doctor may change the dates. A dose logged without a number counts as the first dose not done yet. Child born before 2025: the schedule then was different (meningococcal C), check the health record.',
      ageM: (m) => (m >= 24 && m % 12 === 0 ? `${m / 12} years` : `${m} month${m === 1 ? '' : 's'}`), atBirth: 'birth',
      kidNoName: 'Baby', kidChip: 'Child profile', kidsTitle: 'Children', kidEdit: (n) => `✎ Edit ${n}’s profile`, kidAdd: '+ Add a child', kidBusy: '● timer running',
      profFirstTitle: 'Welcome! Baby’s profile', profFirstBody: 'The entries already saved will belong to this profile. Everything can be changed in the settings.',
      profNewTitle: 'New child', profNewBody: 'They start with their own entries and the default settings.', profEditTitle: (n) => `${n}’s profile`,
      profName: 'First name', profNamePh: 'E.g. Lea', profBirth: 'Date of birth', profSex: 'Sex', profSexHelp: 'Used for the growth charts.', sexF: 'Girl', sexM: 'Boy',
      profSave: 'Save', profLater: 'Later', profDel: 'Delete this profile', needName: 'Enter a first name', badBirth: 'The date of birth cannot be in the future',
      smOpen: '🩺 Summary for the doctor', smTitle: 'Summary', smCopy: '📋 Copy the summary', smCopied: 'Summary copied',
      smDays: (n) => `${n} days`, smOf: (n, a) => `Summary for ${n}${a ? ` (${a})` : ''}`, smRange: (a, b, n) => `From ${a} to ${b} (${n} days)`,
      smAvgOn: (n) => `Daily averages worked out over ${n} day${n > 1 ? 's' : ''} (since the first entry).`,
      smNone: 'No entry in this period.', smNoSec: 'Nothing logged in this period.',
      smSleep: '🌙 Sleep', smSleepDay: 'Sleep per day', smNaps: 'Sleeps per day', smLongest: 'Longest sleep',
      smFeed: '🍼 Feeds', smBottles: 'Bottles per day', smMilk: 'Bottle milk per day', smPerBottle: 'Per bottle', smBreasts: 'Breastfeeds per day', smBreastDur: 'Average breastfeed length', smSolids: 'Solid food meals', smNewFoods: 'New foods',
      smDiaper: '🧷 Diapers', smPees: 'Pees per day', smPoos: 'Poops per day', smAnoms: 'Anomalies',
      smHealth: '🩺 Health', smSpit: 'Spit-ups', smCough: 'Coughs', smEvents: 'Events',
      smFooter: 'Summary made with Little Tracker.',
      bkTitle: 'Backup', bkHelp: 'Saves everything in the app (every child, their entries, archive, timers and settings, the language) to a file, put in the phone’s Downloads folder. Keep it somewhere safe (for example on a computer or a cloud): it lets you get everything back after changing phones or uninstalling.',
      bkSave: '💾 Save a backup', bkLoad: '📂 Restore a backup', bkSaved: (f) => `Backup saved: ${f}`, bkFail: 'The backup could not be saved',
      bkBad: 'This file is not a Little Tracker backup', bkAskTitle: 'Restore this backup?', bkFrom: (d) => `Backup from ${d}`,
      bkKid: (n, c) => `${n}: ${c} entr${c > 1 ? 'ies' : 'y'}`, bkWarn: 'Everything the app holds on this phone will be replaced by the backup. Tip: save a backup of the current state first.',
      bkGo: 'Replace everything', bkDone: 'Backup restored', bkErr: 'The restore failed: nothing was changed',
      kidDelTitle: (n) => `Delete ${n}’s profile?`, kidDelBody: 'All their entries, archive, timers and settings will be erased for good from this phone.', kidDelCta: 'Delete', kidSaved: 'Profile saved ✓', kidDeleted: 'Profile deleted',
      vaxPick: 'Which vaccine?', vaxMust: 'Mandatory', vaxRec: 'Recommended or depending on the situation', vaxOld: 'Former schedule', vaxChange: 'Change',
      vaxBrand: 'Vaccine name (optional)', doseLbl: 'Dose (optional)', doseName: { 1: '1st dose', 2: '2nd dose', 3: '3rd dose', r: 'Booster' },
      medLastOf: (m, a, t) => `Last dose of ${m}: ${a} ago (${t})`, medLastAny: (m, a) => `Last: ${m}, ${a} ago`,
      agoMin: (n) => `${n} min`, agoHM: (h, m) => `${h} h ${String(m).padStart(2, '0')}`, agoNow: 'less than a minute', yesterday: 'yesterday', tomorrow: 'tomorrow',
      paraTitle: 'Paracetamol', paraSoon: (a, m, t) => `Last paracetamol dose ${a} ago (${m} at ${t}): less than 6 h.`, paraNext: (t) => `Next dose possible from ${t}.`,
      paraMany: (n) => `Already ${n} paracetamol doses in the last 24 h.`,
      paraSrc: 'Guide from the leaflet (Doliprane 2.4% oral suspension, French public medicines database): at least 6 h between two doses and no more than 4 doses a day. All paracetamol products count together (Doliprane, Dafalgan, Efferalgan…). If in doubt, ask the doctor or the pharmacist.',
      saveAnyway: 'Save anyway',
      medLbl: 'Medicine', medPh: 'Medicine name', medQty: 'Amount (optional)', medQtyPh: 'e.g. 2.5 ml or 4 drops', medRecent: 'Recent medicines',
      tempLbl: 'Temperature (optional)', tempPh: 'e.g. 38.5',
      needVax: 'Choose a vaccine', needMed: 'Type the medicine name', badTemp: 'Temperature between 34 and 43 °C',
      mWt: 'Weight', mLen: 'Length', mHc: 'Head circumference', wtPh: 'e.g. 6.2', lenPh: 'e.g. 62', hcPh: 'e.g. 41',
      measHint: 'Fill in one, two or three measurements. Saved at the current time; change the date afterwards with ✎.',
      needMeasure: 'Enter at least one measurement', badWt: 'Weight between 0.5 and 30 kg', badLen: 'Length between 30 and 130 cm', badHc: 'Head circumference between 20 and 60 cm',
      remTitle: 'Reminders', remVitDTitle: 'Vitamin D reminder', remVitDHelp: 'A banner on the home screen from the chosen time, as long as no vitamin D (Vitamin D, ZymaD, Adrigyl…) is logged that day. “Log” opens the Medicine window already filled in.', remVitDAt: 'From',
      remParaTitle: 'Paracetamol reminder', remParaHelp: 'After a paracetamol dose, a banner shows the time of the next possible dose (6 h later, no more than 4 doses in 24 h), until that time.',
      remLateTitle: 'Late feed or sleep reminder', remLateHelp: 'A banner when the sleep or feed “best time” bar goes past the limit (red zone). Uses the durations of the Sleep and Feeds settings.',
      remVitD: 'Vitamin D: not given yet today.', remNote: 'Log', remClose: 'Close the reminder',
      remPara: (t) => `Paracetamol: next dose possible from ${t}.`, remNap: (a, b) => `Sleep is late: awake for ${a} (limit ${b}).`, remFeed: (a, b) => `Feed is late: last feed ${a} ago (limit ${b}).`,
      algOpen: '🥚 Allergens', algTitle: 'Allergens', algTag: 'allergen', algFirstTag: 'allergen, first time', algFirstRow: (list) => `First time: ${list}`,
      algCount: (n) => `${n} of 14 allergens already given`, algFirstOn: (d, food) => `First time on ${d} (${food})`, algNotYet: 'Not given yet',
      algReacted: (dates) => `Reaction noted after a meal that contained it: ${dates}`, algReactTitle: 'Reactions noted', algNoReact: 'No reaction noted.',
      algReactHint: 'A reaction is noted on the meal: ✎ then “Reaction”.',
      algNote: 'The 14 allergens that must be declared in Europe. They are recognised from the name of the food typed: a ready-made dish (“mash”, “soup”…) may contain some without being recognised. This is not medical advice: after a reaction, ask the doctor.',
      reactLbl: 'Reaction after this meal (optional)', reactNotePh: 'Which one?', reactRow: (r) => `Reaction: ${r}`,
      smAlgFirst: 'Allergens given for the first time', smReacts: 'Reactions after a meal',
      grTitle: 'Growth', grOpen: '📏 Growth (WHO charts)', grLast: 'Last measurement', grNoneTab: 'No measurement yet.',
      grNone: 'No measurement logged. Add some with 📏 Measurement in the Health window.', grList: 'All measurements',
      grNoBirth: (n) => `Add ${n}’s date of birth to place the measurements on the charts.`,
      grNoSex: (n) => `Say whether ${n} is a girl or a boy: the WHO charts are not the same.`, grFix: '✎ Complete the profile',
      grOver: 'The charts on this page go from birth to 2 years: measurements taken after 2 years are listed without a chart or percentile.',
      grPct: (p) => `${p}${p % 100 >= 11 && p % 100 <= 13 ? 'th' : p % 10 === 1 ? 'st' : p % 10 === 2 ? 'nd' : p % 10 === 3 ? 'rd' : 'th'} percentile`, grLow: 'below the 1st percentile', grHigh: 'above the 99th percentile',
      grAt: (a) => `at ${a}`, grBirth: 'at birth', grAxis: 'age (months)',
      grLegend: 'Shaded area: 3rd to 97th percentile. Solid line: 50th (median). Dotted: 15th and 85th.',
      grNote: 'WHO charts (World Health Organization Child Growth Standards, 0-2 years). The French health record uses other charts (2018): percentiles may differ a little. A percentile says how many children of the same age and sex have a smaller measurement (50th = half). This is not medical advice: what matters is the trend over time, to discuss with the doctor.',
      poopLogged: 'Poop logged 💩',
      diaperKind: { pee: 'Pee', poop: 'Poop', both: 'Pee + poop' }, diaperTitle: 'Diaper', diaperWhat: 'What is in the diaper?', diaperPick: 'Pick pee, poop or pee + poop',
      diaperLogged: { pee: 'Pee logged 💧', poop: 'Poop logged 💩', both: 'Pee + poop logged 💧💩' }, diaperType: 'Content',
      peeN: (n) => `${n} pee${n > 1 ? 's' : ''}`, pooN: (n) => `${n} poop${n > 1 ? 's' : ''}`, peesLbl: 'Pees', poosLbl: 'Poops',
      avgDiaper: (p, c) => `avg ${p} pees and ${c} poops per day`,
      allEntries: 'All entries', actions: 'Actions', less: 'Show less', showActions: 'Show actions',
      feedDefault: 'Default feed type', feedDefaultHelp: 'Preselected when a new feed is opened; can still be changed at any time in the timer.',
      breastVolume: 'Volume drunk at the breast', sideRequired: 'Pick the side to save the breastfeed.',
      napSetTitle: 'Best time before a nap',
      napHelp: 'Shows a bar on the home screen that follows the time since the last sleep ended: grey before the best time, green during it, orange up to the limit, then red. If the last sleep lasted 35 min or less, every milestone is 15 min earlier. Morning extra: after the night sleep, every milestone is later by these minutes (0 = none). Durations are in minutes.',
      napMin: 'Best time from (min)', napMax: 'Best time to (min)', napLimit: 'Maximum limit (min)', napMorning: 'Morning extra (min)',
      napTitle: 'Best time for sleep', napEarly: 'Not yet', napIdeal: 'Now is the time!', napLate: 'Getting late', napOver: 'Limit passed',
      napSleeping: 'Baby is asleep', napNone: 'No sleep logged yet', napAwake: (t) => `Awake for ${t}`,
      napShortened: (n) => `⚡ Awake time cut by ${n} min`, napShortenedWhy: (m) => `awake time cut: last sleep was ${m} min or less`,
      feedSetTitle: 'Best time before a feed',
      feedHelp: 'Shows a bar under the sleep bar that follows the time since the last feed ended: grey before the best time, green during it, orange up to the limit, then red. Durations are in minutes.',
      feedBarTitle: 'Best time for a feed', feedEating: 'Baby is feeding', feedNone: 'No feed logged yet', feedSince: (t) => `Last feed ${t} ago`,
      planTitle: 'Day plan', planSleep: 'Sleep', planEat: 'Feed', planPred: 'planned', planPredLegend: 'Planned (greyed)',
      planRoutine: 'Evening routine', planNight: 'Night sleep', planFrom: (t) => `from ${t}`,
      routineSetTitle: 'Evening routine and night sleep',
      routineHelp: 'These times frame the day plan: a planned sleep or feed that overlaps the routine or the night sleep is not shown. No feed is planned from “Last feed outside the routine” on, because the feed is part of the routine.',
      routineAt: 'Evening routine starts', nightAt: 'Night sleep starts', feedCutoff: 'Last feed outside the routine',
      rgoTitle: 'Reflux (GERD)', rgoHelp: 'Adds a milestone 50 minutes after the end of a feed on the feed bar: “Keep baby upright” before it, “TummyTime OK” once it has passed.',
      rgoHold: '🧍 Keep baby upright', rgoOk: '✅ TummyTime OK',
      solid: 'Solids', solidTitle: 'Solid food meal', solidSave: 'Save the meal',
      solidTimeHint: 'Time = when you save (editable later)', ingredients: 'Foods · amount optional',
      ingPh: (n) => `Food ${n}`, qtyPh: 'Amount', addIng: '+ Add a food', recentMeals: 'Recent meals',
      solidSaved: 'Meal saved ✓', solidEmpty: 'Add at least one food', ingCount: (n) => `${n} food${n > 1 ? 's' : ''}`,
      confirm: 'Confirm', consistency: 'Consistency', typeName: { sleep: 'Sleep', eat: 'Feed', fall: 'Falling asleep' },
      startNow: 'Start now', countdown: 'Countdown', cdStatus: '⏳ Sleep starts in', cdSub: 'Starts in',
      cdAria: (n) => `${n} minute countdown`,
      startedAt: 'Started', fromTime: 'from', savedSuffix: ' saved ✓',
      wake: 'Woke up', fallTitle: 'Falling asleep', fallBack: 'Fell back asleep', wakeFinal: 'Awake for good', fallRunning: 'Falling asleep',
      needMode: 'Choose a sleep type first', okBtn: 'OK', editPosStart: 'Change the start time',
      seriesSince: (t) => `Series started ${t} ago`,
      posTitle: 'Position', posDur: 'Length', posDelete: '🗑 Delete this position', posDelTitle: 'Where does its time go?',
      posDelPrev: 'To the position before', posDelNext: 'To the next position', posDelTotal: 'Removed from the total',
      phaseName: { D: 'Sleep', E: 'Falling asleep' }, phaseRun: { D: 'Asleep', E: 'Falling asleep' }, dTotal: (t) => `Total sleep ${t}`, sleepState: 'State',
      startMinus: (n) => `Start time ${n} min earlier`, startPlus: (n) => `Start time ${n} min later`,
      bLineTitle: 'Breast', bVolume: 'Volume', bDelete: '🗑 Delete this breast', bDelTitle: 'Where does the time on this breast go?', bDelOther: 'To the other breast',
      fillTitle: (side) => `Last breastfeed on the ${side} side?`, fillBody: 'No breastfeed is logged on this side: pick one to fill in the amount.',
      fillGaps: { lt2: 'Less than 2h', mid: '2h to 5h30', ge5: '5h30 or more' }, fillNone: 'Leave it empty',
      resumeTitle: { sleep: 'Resume the sleep', fall: 'Resume falling asleep' },
      resumeStopped: (t, m) => `Stopped at ${t}, ${m} min ago.`,
      resumeAdd: (m) => `Add the ${m} min since then`, resumeNoAdd: 'Resume without this time',
      resumeDrop: { sleep: (t) => `⚠️ The running sleep (since ${t}) will be discarded, not saved.`, fall: (t) => `⚠️ The running falling asleep (since ${t}) will be discarded, not saved.` }, seqTotal: 'Total time', undoChange: 'Undo the last change',
      consTitle: 'Poop consistency',
      consHelp: 'On: pick Liquid, Mushy or Solid along with the size. Off: only the size is asked (consistencies already logged are kept).',
      cdTitle: 'Sleep countdown',
      cdHelp: 'On: a “Countdown” button starts the sleep timer after the chosen delay. Off: the button is hidden.',
      cdLength: 'Countdown length', minutes: 'Minutes',
      switchTitle: (ct) => `A ${ct} timer is already running`,
      switchBody: (nt) => `Do you want to stop and save it to start the ${nt}, or keep both timers running at the same time?`,
      switchStop: (ct, nt) => `Stop ${ct} and start ${nt}`, keepBoth: 'Keep both running',
      copiedN: (n) => `Copied ${n} entr${n > 1 ? 'ies' : 'y'}`, copiedAll: (n) => `Copied all ${n} entries`,
      shareTitle: 'Copy the data to…', shareRead: '👀 Read it', shareReadSub: 'Readable text, to send or keep (as before)',
      shareSheet: '📊 For a spreadsheet (Excel)', shareSheetSub: 'One line per entry, values without units separated by “;”, to paste into Excel',
      shareMove: '📲 Another phone', shareMoveSub: 'Coded text with the home screen entries, to paste into Little Tracker on the other phone (Settings › import icon at the top)',
      moveHead: (n) => `Little Tracker · transfer of ${n} entr${n > 1 ? 'ies' : 'y'}\nPaste into Little Tracker: Settings › import icon at the top`,
      movedAll: (n) => `Transfer code copied (${n} entr${n > 1 ? 'ies' : 'y'})`,
      importTitle: 'Import data', importBtn: 'Import data',
      importHelp: 'On the other phone: “Copy all data” › “Another phone”, send the message, then paste all of it here.',
      importPlaceholder: 'Paste the message you received',
      importPaste: 'Paste', importGo: 'Import',
      impNone: 'No transfer code found in this text.', impBad: 'Unreadable transfer code (incomplete message?).',
      impSum: (a, u, s) => [a ? `${a} new entr${a > 1 ? 'ies' : 'y'}` : '', u ? `${u} updated` : '', s ? `${s} already here` : ''].filter(Boolean).join(', '),
      impNothing: 'Nothing new: everything is already here.',
      imported: (n) => `Imported ${n} entr${n > 1 ? 'ies' : 'y'}`,
      more: (n) => `+${n} more`, showMore: (n) => `Show ${n} more`,
      all: 'All', newestFirst: '↓ Newest first', oldestFirst: '↑ Oldest first',
      noEntryType: 'No entries of this type.', noEntry: 'No entries yet.',
      times: '×', sideWord: { left: 'left breast', right: 'right breast' },
      avgSleep: (v) => `avg ${v}h per day`, avgPoop: (v) => `avg ${v} per day`,
      sumEat: (feeds, ml) => `${feeds} feeds · avg ${ml} ml per day`,
      last3w: 'Last 3 weeks', daysWithData: (d) => `${d} day${d > 1 ? 's' : ''} with data`, peakAt: (h) => `peak around ${h}:00`,
      eatDistTitle: 'Feed distribution over the day', poopDistTitle: 'Poops: average distribution over the day', noData: 'No data yet',
      sleepFreqTitle: 'Frequency by start hour', sleepFreqSub: (n) => `${n} sleeps over 3 weeks`, sleepsStarted: 'Sleeps started',
      durTitle: 'Duration by start time', durDesc: 'Each dot is a sleep: the higher, the longer. Stacked dots show usual times.',
      last7: 'Last 7 days', earlier: 'Earlier',
      volTitle: 'Volume by start time', volDesc: 'Each dot is a feed: the higher, the more baby drank. Stacked dots show usual times.',
      daySleep: (h, n) => `${h}h asleep · ${n} nap${n === 1 ? '' : 's'}`, dayEat: (ml, n) => `${ml} ml · ${n} feed${n === 1 ? '' : 's'}`, dayPoop: (n) => `${n} poop${n === 1 ? '' : 's'}`,
      ax: ['12am', '6am', '12pm', '6pm', '12am']
    }
  };

  // ---------- children and storage ----------
  // Each child has its own entries, archive, timers and settings (saved as "ict_<child id>_<key>").
  // Shared by all children: the language, the guides already seen, the screen shown and the list of children.
  const GLOBAL_KEYS = ['lang', 'view', 'guidesSeen', 'guidesAgain', 'children', 'child', 'profileAsked'];
  const CHILD_KEYS = KEYS.filter(k => !GLOBAL_KEYS.includes(k));
  const rawGet = (n) => { try { return localStorage.getItem(n); } catch (e) { return null; } };
  const rawJson = (n) => { try { return JSON.parse(rawGet(n)); } catch (e) { return null; } };
  const validKids = (k) => Array.isArray(k) ? k.filter(c => c && typeof c.id === 'string' && /^c[a-z0-9]+$/.test(c.id)).map(c => ({ id: c.id, name: typeof c.name === 'string' ? c.name : '', birth: typeof c.birth === 'string' ? c.birth : '', sex: c.sex === 'f' || c.sex === 'm' ? c.sex : '' })) : [];
  let curChild = (() => {
    let kids = validKids(rawJson('ict_children'));
    if (!kids.length) {
      // first opening of this version (or of the app): the data already saved goes to a first child.
      // The old keys are removed only once every copy has worked.
      kids = [{ id: 'c1', name: '', birth: '', sex: '' }];
      try {
        CHILD_KEYS.forEach(k => { const v = localStorage.getItem('ict_' + k); if (v != null) localStorage.setItem('ict_c1_' + k, v); });
        localStorage.setItem('ict_children', JSON.stringify(kids));
        localStorage.setItem('ict_child', 'c1');
        CHILD_KEYS.forEach(k => localStorage.removeItem('ict_' + k));
      } catch (e) {}
    }
    const c = rawGet('ict_child');
    return kids.some(x => x.id === c) ? c : kids[0].id;
  })();
  const keyName = (k) => (CHILD_KEYS.includes(k) ? `ict_${curChild}_${k}` : 'ict_' + k);

  // ---------- state ----------
  const load = (k, fallback) => {
    try { const v = localStorage.getItem(keyName(k)); return v == null ? fallback : v; } catch (e) { return fallback; }
  };
  const loadJson = (k, fallback) => { try { return JSON.parse(load(k, 'null')) ?? fallback; } catch (e) { return fallback; } };

  const emptyPoopSel = () => ({ kind: '', size: '', consistency: '' });

  // everything that belongs to the child shown (read again when another child is chosen)
  const childState = () => ({
    logs: loadJson('logs', []),
    archive: loadJson('archive', []),
    // one independent timer per kind, so sleep and feed can run at the same time
    timers: loadJson('timers', null) || { sleep: null, eat: null },
    unit: load('unit', 'ml'),
    durLink: loadJson('durLink', true),
    // optional features, on by default
    useCons: loadJson('useCons', true),
    useCountdown: loadJson('useCountdown', true),
    cdMinutes: loadJson('cdMinutes', NUM_FIELDS.cdMinutes.def),
    useNap: loadJson('useNap', true),             // "best time for a nap" bar on the home screen
    napMin: loadJson('napMin', NUM_FIELDS.napMin.def),
    napMax: loadJson('napMax', NUM_FIELDS.napMax.def),
    napLimit: loadJson('napLimit', NUM_FIELDS.napLimit.def),
    napMorning: loadJson('napMorning', NUM_FIELDS.napMorning.def),
    useRgo: loadJson('useRgo', false),            // reflux (RGO) milestone on the feed bar, off by default
    useFeedBar: loadJson('useFeedBar', true),     // "best time for a feed" bar on the home screen
    feedMin: loadJson('feedMin', NUM_FIELDS.feedMin.def),
    feedMax: loadJson('feedMax', NUM_FIELDS.feedMax.def),
    feedLimit: loadJson('feedLimit', NUM_FIELDS.feedLimit.def),
    routineAt: loadJson('routineAt', TIME_FIELDS.routineAt.def),
    nightAt: loadJson('nightAt', TIME_FIELDS.nightAt.def),
    feedCutoff: loadJson('feedCutoff', TIME_FIELDS.feedCutoff.def),
    // reminders (banners on the home screen), all off by default
    remVitD: loadJson('remVitD', false), remVitDAt: loadJson('remVitDAt', TIME_FIELDS.remVitDAt.def),
    remPara: loadJson('remPara', false), remLate: loadJson('remLate', false),
    remHide: loadJson('remHide', {}),   // reminder closed with × : { kind: the occurrence closed }
    feedDefault: load('feedDefault', 'bottle')    // what a new feed timer starts on: 'bottle' or 'breast'
  });

  const state = {
    ...childState(),
    children: validKids(loadJson('children', [])),
    child: curChild,
    profileAsked: loadJson('profileAsked', false) === true,
    view: load('view', 'home'),
    lang: load('lang', 'en'),
    guidesSeen: (() => { const g = loadJson('guidesSeen', []); return Array.isArray(g) ? g.filter(x => typeof x === 'string') : []; })(),   // guides already shown
    guidesAgain: loadJson('guidesAgain', false) === true,   // setting: replay the guides at the next opening of each screen
    tour: null, tourHold: null, rulesOpen: false,
    setOpen: {}, setQuery: '',                     // settings page: categories opened, search text
    childPicker: false, profileForm: null, deleteChildAsk: false, restoreAsk: null,
    panel: null, mismatchPrompt: false,
    anomalyOn: false, anomalyKind: null, anomalyNote: '',
    toast: '', deleteTarget: null, editDraft: null, shareChoice: false, importOpen: false, importText: '', importInfo: null,
    metric: 'sleep', selectedDay: null, archiveFilter: 'all', archiveSort: 'desc',
    poopPicker: false, poopSel: emptyPoopSel(), obsPicker: false, obsForm: null, switchPrompt: null, sidePrompt: null, solidRecentOpen: false, expanded: {}
  };
  if (!state.children.some(c => c.id === state.child)) state.children = [{ id: state.child, name: '', birth: '', sex: '' }, ...state.children];
  // Upgrade data saved by older builds and make sure every saved value of the child shown is valid.
  function fixChild() {
    const seen = new Set();
    state.archive = state.archive.filter(e => e && e.id && !seen.has(e.id) && seen.add(e.id));
    // older builds kept a single "active" timer and a separate "true" start time
    const oldActive = loadJson('active', null);
    if (oldActive && oldActive.type && !state.timers[oldActive.type]) state.timers[oldActive.type] = oldActive;
    try { localStorage.removeItem('ict_active'); } catch (e) {}
    Object.values(state.timers).forEach(t => {
      if (t && t.trueStartedAt) { t.startedAt = t.trueStartedAt; delete t.trueStartedAt; }
    });
    const te = state.timers.eat;
    if (te && te.breast && !te.vol) {
      te.vol = te.side && te.milk && !te.milkAuto ? { [te.side]: te.milk } : {};
      te.gaps = te.side && te.milkGap ? { [te.side]: te.milkGap } : {};
      te.milk = ''; te.seq = te.seq || [];
    }
    // the falling-asleep page no longer exists: a running falling asleep becomes a sleep timer on 'E' lines;
    // the lines of a sleep timer from an older version are asleep ('D')
    const ts0 = state.timers.sleep, tf = state.timers.fall;
    if (tf && tf.startedAt && !(ts0 && ts0.startedAt)) state.timers.sleep = { ...tf, type: 'sleep', phase: 'E', seq: (tf.seq || []).map(p => ({ ...p, p: p.p || 'E' })) };
    else if (ts0 && !ts0.phase) { ts0.phase = ts0.startedAt ? 'D' : 'E'; ts0.seq = (ts0.seq || []).map(p => ({ ...p, p: p.p || 'D' })); }
    state.timers.fall = null;
    if (state.view === 'fall') state.view = 'sleep';
    if ((state.view === 'sleep' || state.view === 'eat' || state.view === 'fall') && !state.timers[state.view]) state.view = 'home';
    if (!['home', 'sleep', 'eat', 'fall', 'graphs', 'archive', 'settings', 'plan', 'vax', 'growth', 'summary', 'allergy'].includes(state.view)) state.view = 'home';
    ['durLink', 'useCons', 'useCountdown', 'useNap', 'useFeedBar'].forEach(k => { if (typeof state[k] !== 'boolean') state[k] = true; });
    if (typeof state.useRgo !== 'boolean') state.useRgo = false;
    ['remVitD', 'remPara', 'remLate'].forEach(k => { if (typeof state[k] !== 'boolean') state[k] = false; });
    if (!state.remHide || typeof state.remHide !== 'object' || Array.isArray(state.remHide)) state.remHide = {};
    if (!['bottle', 'breast'].includes(state.feedDefault)) state.feedDefault = 'bottle';
    if (!['ml', 'oz'].includes(state.unit)) state.unit = 'ml';
    Object.entries(TIME_FIELDS).forEach(([k, f]) => { if (!Number.isInteger(state[k]) || state[k] < 0 || state[k] > 1439) state[k] = f.def; });
    Object.entries(NUM_FIELDS).forEach(([k, f]) => { if (!(state[k] >= f.min && state[k] <= f.max)) state[k] = f.def; });
    // breastfeed volumes used to be guessed from the duration; they were too inaccurate, so drop them
    const dropGuess = (e) => { if (e && e.estimated) { const c = { ...e }; delete c.milk; delete c.estimated; return c; } return e; };
    state.logs = state.logs.map(dropGuess); state.archive = state.archive.map(dropGuess);
  }
  fixChild();
  // first opening after the update (or of the app): a window asks for the child's profile ("Later" is possible)
  if (!state.profileAsked && state.children.length === 1 && !state.children[0].name) state.profileForm = { mode: 'first', name: '', birth: '', sex: '' };

  const save = () => {
    try {
      KEYS.forEach(k => localStorage.setItem(keyName(k), typeof state[k] === 'string' ? state[k] : JSON.stringify(state[k])));
    } catch (e) {}
  };
  const set = (patch) => { Object.assign(state, patch); save(); render(); };   // change + persist + redraw
  const upd = (patch) => { Object.assign(state, patch); render(); };           // change + redraw (screen-only state)

  // ---------- helpers ----------
  const L = () => STR[state.lang];
  const fr = () => state.lang === 'fr';
  const locale = () => (fr() ? 'fr-FR' : 'en-US');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const sortDesc = (arr) => [...arr].sort((a, b) => b.timestamp - a.timestamp);
  // ---- children: profile, age ----
  const curKid = () => state.children.find(c => c.id === state.child) || state.children[0];
  const kidName = (c) => (c && c.name.trim()) || L().kidNoName;
  const parseBirth = (b) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  // age on a given day: whole months, then the days left (and the total number of days)
  const ageParts = (birth, at = new Date()) => {
    const d = parseBirth(birth);
    if (!d) return null;
    const day = new Date(at.getFullYear(), at.getMonth(), at.getDate());
    if (day < d) return null;
    let months = (day.getFullYear() - d.getFullYear()) * 12 + day.getMonth() - d.getMonth();
    if (day.getDate() < d.getDate()) months--;
    const anchor = new Date(d.getFullYear(), d.getMonth() + months, d.getDate());
    return { months, days: Math.max(0, Math.round((day - anchor) / 864e5)), total: Math.round((day - d) / 864e5) };
  };
  // "12 days", then "3 months and 12 days" until 2 years, then "2 years and 3 months"
  const ageLabel = (birth, at) => {
    const a = ageParts(birth, at);
    if (!a) return '';
    const F = fr(), pl = (n, one, many) => `${n} ${n > 1 ? many : one}`;
    if (a.months === 0) return F ? pl(a.days, 'jour', 'jours') : pl(a.days, 'day', 'days');
    if (a.months < 24) {
      const m = F ? `${a.months} mois` : pl(a.months, 'month', 'months');
      return a.days ? `${m} ${F ? 'et' : 'and'} ${F ? pl(a.days, 'jour', 'jours') : pl(a.days, 'day', 'days')}` : m;
    }
    const y = Math.floor(a.months / 12), r = a.months % 12;
    const ys = F ? pl(y, 'an', 'ans') : pl(y, 'year', 'years');
    return r ? `${ys} ${F ? 'et' : 'and'} ${F ? `${r} mois` : pl(r, 'month', 'months')}` : ys;
  };
  // is a timer running for another child (shown in the list of children)
  const kidBusy = (id) => {
    const t = id === state.child ? state.timers : rawJson(`ict_${id}_timers`);
    return !!(t && ((t.sleep && t.sleep.startedAt) || (t.eat && t.eat.startedAt)));
  };
  // show another child: save the current one, read the other one's data and settings
  // (skipSave: the child shown was just deleted, nothing of it must be written again)
  const switchChild = (id, skipSave) => {
    if (!state.children.some(c => c.id === id)) return;
    if (!skipSave) save();
    curChild = id;
    Object.assign(state, childState(), { child: id, view: 'home', expanded: {}, panel: null, selectedDay: null, childPicker: false });
    fixChild();
    set({});
  };
  const clockLabel = (ms) => {
    const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  };
  const durLabel = (sec) => {
    if (sec == null) return '';
    sec = Math.round(sec);
    if (sec < 60) return sec + 's';
    const m = Math.floor(sec / 60), s = sec % 60;
    if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
    const h = Math.floor(m / 60), mm = m % 60;
    return mm ? `${h}h ${mm}m` : `${h}h`;
  };
  const timeOf = (ts, opts) => new Date(ts).toLocaleTimeString(locale(), opts || { hour: 'numeric', minute: '2-digit' });
  const dateOf = (ts) => new Date(ts).toLocaleDateString(locale(), { month: 'short', day: 'numeric' });
  const toLocalInput = (ts) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const toMl = (v, u) => { const n = parseFloat(v); return isNaN(n) ? 0 : (u === 'oz' ? n * ML_PER_OZ : n); };
  // hours / minutes / seconds strings of a duration (the edit form keeps them as text)
  const durParts = (secs) => ({ durH: String(Math.floor(secs / 3600)), durM: String(Math.floor((secs % 3600) / 60)), durS: String(secs % 60) });
  const hasDuration = (type) => type !== 'poop' && type !== 'obs';
  const obsLabel = (key) => { const k = OBS_KINDS.find(x => x.key === key); return k ? (fr() ? k.fr : k.en) : ''; };
  const obsEmoji = (key) => { const k = OBS_KINDS.find(x => x.key === key); return k ? k.emoji : '🩺'; };
  const vaxOf = (k) => VACCINES.find(v => v.key === k);
  const vaxName = (k) => { const v = vaxOf(k); return v ? (fr() ? v.fr : v.en) : ''; };
  const tempText = (t) => (fr() ? String(t).replace('.', ',') : String(t));
  const MEAS = [['wt', 'mWt', 'wtPh', 'kg'], ['len', 'mLen', 'lenPh', 'cm'], ['hc', 'mHc', 'hcPh', 'cm']];
  // the details of a health entry, one value per spreadsheet cell (empty ones kept so the columns line up)
  const obsFields = (e) => {
    const l = L();
    if (e.obs === 'fever') return [e.temp ? tempText(e.temp) : ''];
    if (e.obs === 'vomit') return [e.size ? l[e.size] || e.size : ''];
    if (e.obs === 'vaccine') return [vaxName(e.vax), e.vaxBrand || '', e.dose ? l.doseName[e.dose] || '' : ''];
    if (e.obs === 'med') return [e.med || '', e.medQty || ''];
    if (e.obs === 'measure') return MEAS.map(([k]) => (e[k] ? tempText(e[k]) : ''));
    return [];
  };
  const obsDetail = (e) => {
    const f = obsFields(e);
    if (e.obs === 'fever' && f[0]) f[0] += ' °C';
    if (e.obs === 'measure') return MEAS.map(([k, lb, , u], i) => (f[i] ? `${L()[lb]} ${f[i]} ${u}` : '')).filter(Boolean).join(' · ');
    return f.filter(Boolean).join(' · ');
  };
  const obsLine = (e) => { const d = obsDetail(e); return `${obsLabel(e.obs)}${d ? ' · ' + d : ''}`; };
  const anomalyLabelFor = (e) => {
    if (!e.anomaly) return '';
    if (e.anomaly === 'other') return (e.anomalyNote || '').trim() || L().anomOther;
    return e.anomaly === 'color' ? L().anomColor : L().anomBlood;
  };
  const typeLabel = (type) => L().typeName[type];
  const idPrefix = (type) => (type === 'eat' ? 'e' : type === 'fall' ? 'f' : 's');
  const upsertArchive = (entry) => sortDesc([entry, ...state.archive.filter(l => l.id !== entry.id)]);
  const sideLabel = (side) => (side === 'left' ? L().left : side === 'right' ? L().right : '');
  // ----- solid food (diversification) -----
  const norm = (x) => String(x || '').toLowerCase().replace(/’/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const emptyItems = () => [{ name: '', qty: '' }, { name: '', qty: '' }];
  const ingText = (it) => (it.qty ? `${it.name} (${it.qty})` : it.name);
  const solidNames = (e) => (e.items || []).map(ingText).join(', ');
  // ----- allergens in solid-food meals -----
  const algNorm = (x) => ' ' + norm(x).replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const algHas = (str, w) => [w, w + 's', w + 'x'].some(v => str.includes(` ${v} `));
  const algMemo = new Map();
  const allergensOf = (name) => {
    const key = String(name || '');
    if (algMemo.has(key)) return algMemo.get(key);
    const s0 = algNorm(key), out = !s0.trim() ? [] : ALLERGENS.filter(a => {
      if ((a.no || []).some(p => s0.includes(` ${p} `))) return false;
      let str = s0;
      (a.x || []).forEach(p => { str = str.split(` ${p} `).join(' '); });
      return a.w.some(w => algHas(str, w));
    }).map(a => a.k);
    if (algMemo.size > 2000) algMemo.clear();
    algMemo.set(key, out);
    return out;
  };
  const algShort = (k) => (fr() ? ALG_BY[k].sf : ALG_BY[k].se);
  const mealAlgs = (e) => [...new Set((e.items || []).flatMap(it => allergensOf(it.name)))];
  // every solid-food meal (home screen and archive, each once), oldest first, and the first meal of each allergen
  let algCache = null;
  const algData = () => {
    if (algCache && algCache.a === state.archive && algCache.l === state.logs) return algCache;
    const m = new Map();
    [...state.archive, ...state.logs].forEach(e => { if (e && e.id && e.type === 'eat' && e.solid) m.set(e.id, e); });
    const meals = [...m.values()].sort((a, b) => a.timestamp - b.timestamp), firsts = new Map();
    meals.forEach(e => (e.items || []).forEach(it => allergensOf(it.name).forEach(k => { if (!firsts.has(k)) firsts.set(k, { e, food: it.name }); })));
    algCache = { a: state.archive, l: state.logs, meals, firsts };
    return algCache;
  };
  // allergens this meal gave for the first time
  const mealFirsts = (e) => ALLERGENS.map(a => a.k).filter(k => { const f = algData().firsts.get(k); return f && f.e.id === e.id; });
  const algGivenBefore = (k, ts, selfId) => algData().meals.some(e => e.id !== selfId && e.timestamp < ts && mealAlgs(e).includes(k));
  // under a food line while typing: "🥚 Œuf · allergène, 1re fois"
  const ingAlgHtml = (scope, name) => {
    const ks = allergensOf(name);
    if (!ks.length) return '';
    const d = scope === 'edit' ? state.editDraft : null;
    const ref = d ? (state.logs.find(x => x.id === d.id) || state.archive.find(x => x.id === d.id)) : null;
    const ts = ref ? ref.timestamp : Date.now(), id = ref ? ref.id : null;
    return ks.map(k => { const first = !algGivenBefore(k, ts, id); return `<span class="alg-tag${first ? ' first' : ''}">${ALG_BY[k].emoji} ${esc(algShort(k))} · ${esc(first ? L().algFirstTag : L().algTag)}</span>`; }).join('');
  };
  const reactKeys = (e) => String(e.reaction || '').split(',').filter(k => REACT_KEYS.includes(k));
  const reactionLabel = (e) => reactKeys(e).map(k => { const r = REACTIONS.find(x => x[0] === k), lb = fr() ? r[1] : r[2]; return k === 'other' && e.reactionNote ? `${lb} (${e.reactionNote})` : lb; }).join(', ');
  const firstsLabel = (e) => mealFirsts(e).map(k => algShort(k).toLowerCase()).join(', ');
  const consLabel = (key) => { const c = CONSISTENCIES.find(x => x.key === key); return c ? (fr() ? c.fr : c.en) : ''; };
  // "Gros · Purée" for the size and consistency of a poop entry
  const poopDesc = (e) => [e.size ? (L()[e.size] || e.size) : '', consLabel(e.consistency)].filter(Boolean).join(' · ');
  // a diaper: pee, poop or both (entries saved before v47 have no 'diaper' and are poops)
  const dKind = (e) => (e.diaper === 'pee' || e.diaper === 'both' ? e.diaper : 'poop');
  const hasPoop = (e) => dKind(e) !== 'pee';
  const hasPee = (e) => dKind(e) !== 'poop';
  const DIAPER_EMOJI = { pee: '💧', poop: '💩', both: '💧💩' };
  const PEE_C = '#f2cf5b', PEE_DIM = 'rgba(242,207,91,.44)';
  const diaperLabel = (e) => L().diaperKind[dKind(e)];
  const diaperDesc = (e) => [diaperLabel(e), poopDesc(e)].filter(Boolean).join(' · ');
  const entryEnd = (e) => e.endTimestamp || (e.timestamp + (e.duration || 0) * 1000);
  // the home card (and archive filter) an entry belongs to: falling-asleep entries go with the sleeps
  const inGroup = (e, type) => e.type === type || (type === 'sleep' && e.type === 'fall');
  // order of every copy of the data: sleeps, falling asleep, feeds, solid food, poops, notes, each oldest first
  const groupRank = (e) => (e.type === 'sleep' ? 0 : e.type === 'fall' ? 1 : e.type === 'eat' ? (e.solid ? 3 : 2) : e.type === 'poop' ? 4 : 5);
  const copyOrdered = (list) => [...list].sort((a, b) => groupRank(a) - groupRank(b) || a.timestamp - b.timestamp);
  // ----- positions during a sleep (or while falling asleep) -----
  // An entry keeps its positions in seq: [{ m: mode key, s: seconds }], only when there are 2 or more;
  // with a single position it only has mode. mode is always the last position.
  const seqOf = (e) => (Array.isArray(e.seq) && e.seq.length ? e.seq : e.mode ? [{ m: e.mode, s: e.duration || 0 }] : []);
  // whole minutes of each position, rounded on the running total so they add up to the rounded total (0 min is possible)
  const seqMins = (seq) => { let acc = 0; return seq.map(p => { const a = Math.round(acc / 60); acc += p.s || 0; return { m: p.m, min: Math.round(acc / 60) - a }; }); };
  // "Au sein (7 mins), Bras (1 min), Couché (132 mins)"
  const seqText = (e) => (phasedEntry(e)
    ? seqMins(e.seq).map((p, i) => `${L().phaseName[e.seq[i].p || 'D']} ${sleepModeLabel(p.m).toLowerCase()} (${p.min} min)`).join(', ')
    : seqMins(seqOf(e)).map(p => `${sleepModeLabel(p.m)} (${p.min} ${p.min > 1 ? 'mins' : 'min'})`).join(', '));
  // "🤱 7 min › 🤲 4 min › 🛏️ 132 min" under a row
  const seqShort = (e) => seqMins(seqOf(e)).map((p, i) => { const m = sleepModeOf(p.m), ph = phasedEntry(e) ? PHASE_PICTO[e.seq[i].p || 'D'] : ''; return `${ph}${m ? m.emoji : ''} ${p.min} min`; }).join(' › ');
  const hasSeq = (e) => Array.isArray(e.seq) && e.seq.length > 1;
  // new sleeps: one entry for the whole timer, each line with its state p ('D' asleep, 'E' falling asleep / awake)
  const phasedEntry = (e) => !!(e && e.type === 'sleep' && Array.isArray(e.seq) && e.seq.some(p => p.p));
  const linesOf = (e) => {
    const p0 = e.type === 'fall' ? 'E' : 'D', q = seqOf(e);
    return q.length ? q.map(p => ({ m: p.m, s: p.s || 0, p: p.p || p0 })) : [{ m: '', s: e.duration || 0, p: p0 }];
  };
  // time asleep of an entry (an old falling-asleep entry has none)
  const sleepSecs = (e) => (!e || e.type !== 'sleep' ? 0 : phasedEntry(e) ? e.seq.reduce((t, p) => t + (p.p === 'D' ? p.s || 0 : 0), 0) : (e.duration || 0));
  // the lines placed in time (the last one ends at the saved end)
  const sleepSegs = (e) => {
    const ls = linesOf(e);
    let t = e.timestamp;
    return ls.map((p, i) => { const a = t; t += p.s * 1000; return { start: a, end: i === ls.length - 1 ? Math.max(a, entryEnd(e)) : t, p: p.p, m: p.m }; });
  };
  // end of the last line asleep (baby is awake since then); null when there is none
  const lastAsleepEnd = (e) => { const d = sleepSegs(e).filter(x => x.p === 'D'); return d.length ? d[d.length - 1].end : null; };

  // Spreadsheet line: fields separated by ";" and no units; an empty field keeps the columns in place.
  // Date day/month, hours H:MM (24 h), durations in whole minutes, decimal comma in French.
  const sheetLine = (e) => {
    const l = L(), d = new Date(e.timestamp);
    const day = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, hm = (ts) => { const x = new Date(ts); return `${x.getHours()}:${pad(x.getMinutes())}`; };
    const mins = (sec) => String(Math.round((sec || 0) / 60)), txt = (v) => String(v == null ? '' : v).replace(/;/g, ',').replace(/[\r\n]+/g, ' ');
    const num = (v) => { const t = String(v == null ? '' : v).trim(); return fr() ? t.replace('.', ',') : t; };
    let f;
    const rhm = (ts) => hm(Math.round(ts / 60000) * 60000);
    if (phasedEntry(e)) f = [`${l.wSleep} ${mins(sleepSecs(e))}min`, day, rhm(e.timestamp), rhm(entryEnd(e)), ...sleepSegs(e).map(x => `${x.p}${SLEEP_LETTER[x.m] || ''}${rhm(x.start)}`)];
    else if (e.type === 'sleep') f = [l.wSleep, day, hm(e.timestamp), hm(entryEnd(e)), mins(e.duration), seqText(e)];
    else if (e.type === 'fall') f = [l.fallTitle, day, hm(e.timestamp), hm(entryEnd(e)), mins(e.duration), seqText(e)];
    else if (e.type === 'eat' && e.solid) f = [l.solid, day, hm(e.timestamp), (e.items || []).map(ingText).join(' + ')];
    else if (e.type === 'eat' && e.breast) f = [l.breastfeeding, day, hm(e.timestamp), hm(entryEnd(e)), mins(e.duration), num(e.milk), e.side ? sideLabel(e.side).toLowerCase() : ''];
    else if (e.type === 'eat') f = [l.bottle, day, hm(e.timestamp), hm(entryEnd(e)), mins(e.duration), num(e.milk)];
    else if (e.type === 'poop') f = [diaperLabel(e), day, hm(e.timestamp), e.size ? (l[e.size] || e.size) : '', consLabel(e.consistency), ...(e.anomaly ? [anomalyLabelFor(e).replace(/^./, c => c.toUpperCase())] : [])];
    else f = [l.wObs, day, hm(e.timestamp), obsLabel(e.obs), ...obsFields(e)];
    return f.map(txt).join(';');
  };
  const lineFor = (e) => {
    const l = L();
    const date = dateOf(e.timestamp), time = timeOf(e.timestamp);
    const durMin = Math.round((e.duration || 0) / 60);
    const end = timeOf(entryEnd(e));
    if (e.type === 'poop') {
      const size = poopDesc(e) ? ` · ${poopDesc(e)}` : '';
      const anom = e.anomaly ? ` • ${l.anomLabel} : ${anomalyLabelFor(e)}` : '';
      return `${diaperLabel(e)} · ${date} · ${time}${size}${anom}`;
    }
    if (e.type === 'obs') return `${l.wObs} · ${date} · ${time} · ${obsLine(e)}`;
    if (phasedEntry(e)) return `${l.wSleep} · ${date} · ${time} · ${end} · ${Math.round(sleepSecs(e) / 60)}min · ${seqText(e)}`;
    if (e.type === 'sleep') return `${l.wSleep} · ${date} · ${time} · ${end} · ${durMin}min${hasSeq(e) ? ` · ${seqText(e)}` : e.mode ? ` · ${sleepModeLabel(e.mode)}` : ''}`;
    if (e.type === 'fall') return `${l.fallTitle} · ${date} · ${time} - ${end} · ${durMin}min${seqOf(e).length ? ` · ${seqText(e)}` : ''}`;
    if (e.solid) return `${l.solid} · ${date} · ${time} · ${solidNames(e)}`;
    if (e.breast) {
      const side = e.side ? l.sideWord[e.side === 'left' ? 'left' : 'right'] : '';
      const tail = [e.milk ? `${e.milk}${e.unit || 'ml'}` : '', side].filter(Boolean).map(s => ` · ${s}`).join('');
      return `${l.breastfeeding} · ${date} · ${time} - ${end} · ${durMin}min${tail}`;
    }
    const milk = e.milk ? `${e.milk}${e.unit || 'ml'}` : '';
    return `${l.bottle} · ${date} · ${time} - ${end} · ${durMin}min · ${milk}`;
  };

  // ---------- timer math ----------
  // the timer shown on the full-screen timer view (view is 'sleep' or 'eat')
  const curT = () => state.timers[state.view] || null;
  const setTimerOf = (type, t) => set({ timers: { ...state.timers, [type]: t } });
  const patchTimer = (p) => { const t = curT(); if (t) setTimerOf(t.type, { ...t, ...p }); };
  const otherType = (type) => (type === 'sleep' ? 'eat' : 'sleep');
  const isStarted = (type) => !!(state.timers[type] && state.timers[type].startedAt);
  const elapsedMs = (a = curT()) => {
    if (!a || !a.startedAt) return 0;
    return a.accMs + (a.running ? Date.now() - a.lastStart : 0);
  };
  // positions of a running sleep / falling-asleep timer: the finished ones (a.seq) and the current one (a.mode),
  // which lasts from the last change to now, so the positions always add up to the measured time
  const seqUsed = (a) => (a.seq || []).reduce((t, p) => t + (p.s || 0), 0);
  const posKey = (a) => (a.type === 'eat' ? a.side : a.mode);
  const timerSeq = (a) => (posKey(a) ? [...(a.seq || []), { m: posKey(a), s: Math.max(0, Math.round(elapsedMs(a) / 1000) - seqUsed(a)), ...(a.type !== 'eat' ? { p: a.phase || 'D' } : {}) }] : []);
  // running sleep: time asleep so far (lines 'D')
  const timerDSecs = (a) => timerSeq(a).reduce((t, p) => t + (p.p === 'D' ? p.s : 0), 0);
  const dTotalLabel = (a) => L().dTotal(minsText(Math.floor(timerDSecs(a) / 60)));
  // sleep / falling asleep: the big timer shows the current position (from its own start)
  const curPosMs = (a) => Math.max(0, elapsedMs(a) - seqUsed(a) * 1000);
  const curPosStart = (a) => a.startedAt + seqUsed(a) * 1000;
  const posTimer = (a) => a.type === 'sleep' || a.type === 'fall';
  // ----- breastfeed with a change of side: the passages (seq + current side, like the sleep positions) are
  // grouped in one line per side; going back to a side joins its line, which moves last (it is the current one).
  // A finished passage keeps its real end time (e) so a pause does not shift the next side.
  // Each line is saved as its own breastfeed, with its own amount.
  const sideTimer = (a) => !!(a && a.type === 'eat' && a.breast && !a.solid && a.startedAt && a.side);
  const breastLines = (a) => {
    const seq = timerSeq(a), lines = [], now = a.running ? Date.now() : (a.pausedAt || Date.now());
    let acc = 0;
    seq.forEach((p, i) => {
      const at = i === 0 ? a.startedAt : (seq[i - 1].e || a.startedAt + acc * 1000);
      acc += p.s;
      const end = i === seq.length - 1 ? now : (p.e || a.startedAt + acc * 1000);
      let ln = lines.find(x => x.k === p.m);
      if (!ln) lines.push(ln = { k: p.m, s: 0, at, first: i });
      ln.s += p.s; ln.last = i; ln.end = end;
    });
    return lines.sort((x, y) => x.last - y.last);
  };
  const lineOf = (a, k) => breastLines(a).find(x => x.k === k);
  // the big timer of a breastfeed: all the time on the current side (its earlier passages included)
  const curLineMs = (a) => curPosMs(a) + (a.seq || []).reduce((t, p) => t + (p.m === a.side ? p.s : 0), 0) * 1000;
  const sideName = (k) => (k === 'left' ? `◀ ${L().left}` : `${L().right} ▶`);
  // minutes since the meal started (from the start time); for a sleep / falling asleep, all its positions added up
  const sinceStartLabel = (a) => {
    const min = Math.floor(Math.max(0, posTimer(a) ? elapsedMs(a) : Date.now() - a.startedAt) / 60000);
    const txt = min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${pad(min % 60)}`;
    const key = posTimer(a) ? a.type : (a.breast ? 'breast' : 'bottle');
    return fr() ? `${L().startedSince[key]} ${txt}` : `${L().startedSince[key]} ${txt}${L().ago}`;
  };
  // a run of sleeps / falling asleep that follow each other (5 min or less between the end of one and the next)
  const SERIES_GAP_MS = 5 * 60000;
  const seriesStart = (start, skipIds) => {
    const seen = new Set(skipIds || []);
    ['sleep', 'fall'].forEach(t => { const r = state.timers[t]; if (r && r.resumedId) seen.add(r.resumedId); });
    let st = start;
    for (let k = 0; k < 60; k++) {
      const prev = state.archive.find(e => (e.type === 'sleep' || e.type === 'fall') && !seen.has(e.id) && e.timestamp < st && Math.abs(st - entryEnd(e)) <= SERIES_GAP_MS);
      if (!prev) break;
      seen.add(prev.id); st = prev.timestamp;
    }
    return st;
  };
  const minsText = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${pad(min % 60)}`);
  // "Series started 1h20 ago": only when a sleep or falling asleep comes right before the running one
  const seriesLabel = (a) => {
    const st = seriesStart(a.startedAt);
    return st < a.startedAt ? L().seriesSince(minsText(Math.floor(Math.max(0, Date.now() - st) / 60000))) : '';
  };
  // morning: the last sleep ends a run that started at night (after the "night sleep" time or before 6:00)
  // and it ended before noon
  const isMorningWake = (e) => {
    if (!e) return false;
    const d = new Date(seriesStart(e.timestamp, [e.id])), m = d.getHours() * 60 + d.getMinutes();
    const end = new Date(entryEnd(e)), em = end.getHours() * 60 + end.getMinutes();
    return (m >= state.nightAt || m < 6 * 60) && em < 12 * 60;
  };
  const clockTime = (ts) => timeOf(ts, { hour: '2-digit', minute: '2-digit' });
  // "● Recording · 05:12 · from 11:32 PM" for the home cards
  const runningSub = (a) => `${a.running ? '● ' + (a.type === 'sleep' ? L().phaseName[a.phase || 'D'] : L().recording) : '❚❚ ' + L().paused} · ${clockLabel(elapsedMs(a))} · ${L().fromTime} ${clockTime(a.startedAt)}`;
  // from 19:30 until 06:00 a sleep starts as "Couché" (can still be changed)
  const defaultSleepMode = () => {
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    return (m >= 19 * 60 + 30 || m < 6 * 60) ? 'couche' : '';
  };
  const sleepModeOf = (key) => SLEEP_MODES.find(x => x.key === key);
  const sleepModeLabel = (key) => { const m = sleepModeOf(key); return m ? (fr() ? m.fr : m.en) : ''; };
  const freshTimer = (type) => {
    const breast = type === 'eat' && state.feedDefault === 'breast';
    return { type, startedAt: null, running: false, accMs: 0, lastStart: 0, milk: '', breast, mode: type === 'sleep' ? defaultSleepMode() : '', seq: [], ...(type === 'sleep' ? { phase: 'E' } : {}) };
  };
  // ----- default amount of a breastfeed (ml), from its length and the time since the last one on the same side -----
  // gap: 'ge5' (5h30 or more), 'mid' (2h to 5h30), 'lt2' (less than 2h); only whole minutes count
  const BREAST_ML = {
    ge5: [[3, 40], [5, 60], [7, 80], [9, 100], [11, 120], [13, 140], [Infinity, 160]],
    mid: [[3, 20], [5, 40], [7, 60], [9, 80], [11, 100], [13, 120], [Infinity, 140]],
    lt2: [[5, 20], [7, 40], [9, 60], [11, 80], [Infinity, 100]]
  };
  const breastMl = (gap, secs, side) => {
    const min = Math.floor((secs || 0) / 60);
    if (gap === 'mid' && side === 'right' && min >= 16) return 160;   // 160 ml only on the right side
    return BREAST_ML[gap].find(([max]) => min <= max)[1];
  };
  // time between the end of the last breastfeed on that side (before this one) and the start of this one
  const breastGap = (start, side, selfId) => {
    let last = null;
    [...state.archive, ...state.logs].forEach(e => {
      if (e.id === selfId || e.type !== 'eat' || !e.breast || e.solid || e.side !== side || e.timestamp >= start) return;
      const end = entryEnd(e);
      if (last == null || end > last) last = end;
    });
    if (last == null) return null;                 // nothing on this side yet: the window asks
    const h = (start - last) / 3600000;
    return h >= 5.5 ? 'ge5' : h >= 2 ? 'mid' : 'lt2';
  };
  // the amount is filled in only if none was typed by hand (an amount filled in before is computed again)
  const wantsAutoMilk = (a) => !!(a && a.type === 'eat' && a.breast && !a.solid && a.side && (!(parseFloat(a.milk) > 0) || a.milkAuto));
  // amount of one side: typed by hand (vol, kept as typed, '' = none), else from the rule (time since the last
  // breastfeed on that side, or the choice made in the window when there is none); null = not known yet
  const handVol = (a, k) => { const v = a && a.vol ? a.vol[k] : null; return v == null || String(v).trim() === '' ? '' : String(v); };
  const lineGap = (a, ln) => breastGap(ln.at, ln.k, a.resumedId) || ((a.gaps || {})[ln.k] && a.gaps[ln.k] !== 'none' ? a.gaps[ln.k] : null);
  const lineAutoMl = (a, ln) => { const g = lineGap(a, ln); return g ? breastMl(g, ln.s, ln.k) : null; };
  const lineVolText = (a, ln) => { const h = handVol(a, ln.k); if (h) return `${h} ${state.unit}`; const m = lineAutoMl(a, ln); return m == null ? '— ml' : `${m} ml`; };
  // value shown in a volume field (in the chosen unit)
  const lineVolValue = (a, ln) => { const h = handVol(a, ln.k); if (h) return h; const m = lineAutoMl(a, ln); return m == null ? '' : String(state.unit === 'oz' ? Math.round(m / ML_PER_OZ * 2) / 2 : m); };
  // the volume field of the feed page: the current side (before the start: what was typed for that side)
  const curVolValue = (a) => (sideTimer(a) ? lineVolValue(a, lineOf(a, a.side)) : a.breast && a.side ? handVol(a, a.side) : (a.milk || ''));
  const curVolText = (a) => {
    if (sideTimer(a)) { const t = lineVolText(a, lineOf(a, a.side)); return t.startsWith('—') ? '' : t; }
    const v = curVolValue(a);
    return parseFloat(v) > 0 ? `${v} ${state.unit}` : '';
  };
  // the side of a breastfeed, picked for the first time: a volume typed before goes to that side
  const withSide = (a, v) => {
    const next = { ...a, side: v };
    if (!a.side && parseFloat(a.milk) > 0 && !handVol(a, v)) { next.vol = { ...(a.vol || {}), [v]: a.milk }; next.milk = ''; }
    return next;
  };
  // a side with no amount typed and no breastfeed before on that side: the window asks (one side at a time)
  const needsFillChoice = (type) => {
    const a = state.timers[type];
    if (!sideTimer(a)) return null;
    const ln = breastLines(a).find(x => !handVol(a, x.k) && !(a.gaps || {})[x.k] && breastGap(x.at, x.k, a.resumedId) == null);
    return ln ? ln.k : null;
  };
  // a breastfeed gives one entry per side (the resumed entry keeps its id, on its side)
  const buildEntries = (a) => {
    if (!sideTimer(a)) return [buildEntryFromTimer(a)];
    const lines = breastLines(a), now = Date.now();
    const keep = a.resumedId ? (lines.find(x => x.k === a.resumedSide) || lines[0]) : null;
    return lines.map((ln, i) => {
      const e = { id: ln === keep ? a.resumedId : 'e' + (now + i), type: 'eat', breast: true, side: ln.k, timestamp: ln.at, trueStartedAt: ln.at, duration: Math.max(0, ln.s), endTimestamp: ln.end };
      const h = handVol(a, ln.k), g = (a.gaps || {})[ln.k];
      if (h) { e.milk = h; e.unit = state.unit; }
      else {
        const ml = lineAutoMl(a, ln);
        if (ml != null) { e.milk = String(ml); e.unit = 'ml'; e.milkAuto = true; }
        if (g) e.milkGap = g;
      }
      return e;
    });
  };
  const buildEntryFromTimer = (a) => {
    const ms = elapsedMs(a);
    const entry = {
      id: a.resumedId || (idPrefix(a.type) + Date.now()), type: a.type, timestamp: a.startedAt || Date.now(),
      trueStartedAt: a.startedAt || Date.now(), duration: Math.round(ms / 1000),
      endTimestamp: (!a.running && a.pausedAt) ? a.pausedAt : Date.now()
    };
    if (a.type === 'eat') {
      const milk = (a.milk || '').toString().trim();
      if (a.breast) {
        entry.breast = true;
        if (a.side) entry.side = a.side;
        if (wantsAutoMilk(a)) {
          const gap = breastGap(entry.timestamp, a.side, entry.id) || (a.milkGap !== 'none' ? a.milkGap : null);
          if (gap) { entry.milk = String(breastMl(gap, entry.duration, a.side)); entry.unit = 'ml'; entry.milkAuto = true; if (a.milkGap && a.milkGap !== 'none') entry.milkGap = a.milkGap; }
          else if (a.milkGap) entry.milkGap = a.milkGap;
        } else if (milk) { entry.milk = milk; entry.unit = state.unit; }   // optional for a breastfeed
      } else { entry.milk = milk; entry.unit = state.unit; }
    }
    if ((a.type === 'sleep' || a.type === 'fall') && a.mode) {
      entry.mode = a.mode;
      const seq = timerSeq(a);
      // a sleep keeps every line with its state (even a single one)
      if (a.type === 'sleep' || seq.length > 1) { seq[seq.length - 1].s = Math.max(0, entry.duration - seqUsed(a)); entry.seq = seq; }
    }
    return entry;
  };

  // ---------- clipboard / toast ----------
  let toastTimer;
  const showToast = (msg) => {
    state.toast = msg; render();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { state.toast = ''; render(); }, 1900);
  };
  const fallbackCopy = (text) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  };
  const copy = (text, msg) => {
    const done = () => showToast(msg || L().copied), fail = () => showToast(L().copyFail);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => (fallbackCopy(text) ? done() : fail()));
    } else (fallbackCopy(text) ? done() : fail());
  };

  // ---------- actions ----------
  const openTimer = (type) => {
    state.panel = null;
    set({ timers: { ...state.timers, [type]: state.timers[type] || freshTimer(type) }, view: type });
  };
  // the same timer, started at time `at` (no countdown pending, measured time back to 0)
  // (sleep: positions start again from the current one; a change within 30 s of the start replaces it)
  const startedTimer = (t, at) => ({ ...t, countdownEnd: null, startedAt: at, running: true, accMs: 0, lastStart: at, pausedAt: null, milkMemo: null, seq: [], swAt: at, canUndo: false });
  // feed modes: 'bottle', 'breast', 'solid' (diversification, no timer). Switching mode starts the volume at zero.
  // Before the timer is launched the volume typed in each mode is kept (milkMemo) and comes back when switching
  // back; once launched it is forgotten.
  const feedModeOf = (t) => (t.solid ? 'solid' : t.breast ? 'breast' : 'bottle');
  const withFeedMode = (t, mode) => {
    const cur = feedModeOf(t);
    if (cur === mode) return t;
    const base = { ...t, breast: mode === 'breast', solid: mode === 'solid' };
    if (mode === 'solid' && !(t.items && t.items.length)) base.items = emptyItems();
    if (t.startedAt) return { ...base, milk: '', milkMemo: null, seq: [], swAt: 0, canUndo: false, vol: {}, gaps: {} };
    const memo = { ...(t.milkMemo || {}) };
    if (cur !== 'solid') memo[cur] = t.milk || '';
    return { ...base, milk: mode === 'solid' ? '' : memo[mode] || '', milkMemo: memo };
  };
  const beginTimer = (type) => {
    const t = state.timers[type];
    setTimerOf(type, { ...startedTimer(t, Date.now()), ...(type === 'sleep' && !t.mode ? { mode: defaultSleepMode() } : {}) });
  };
  // ----- countdown before a sleep timer (length set in Settings) -----
  // Only the end time is stored. A web page cannot run while the phone is locked or the app is in the
  // background, so when the app wakes up (or ticks) it checks whether the end time has passed and, if so,
  // starts the sleep timer with that end time as its start: the recorded time is exact either way.
  const countdownLeft = (t = state.timers.sleep) => (t && !t.startedAt && t.countdownEnd ? Math.max(0, t.countdownEnd - Date.now()) : null);
  const checkCountdown = () => {
    const t = state.timers.sleep;
    if (!t || t.startedAt || !t.countdownEnd || Date.now() < t.countdownEnd) return;
    setTimerOf('sleep', { ...startedTimer(t, t.countdownEnd), mode: t.mode || defaultSleepMode() });
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  };
  // Stop a running timer and save its entry; the timer slot is emptied.
  // a running breastfeed cannot be saved before the side is known
  const needsSide = (type) => { const t = state.timers[type]; return !!(t && t.type === 'eat' && t.breast && !t.side); };
  const finishTimer = (type) => {
    commitEntries(buildEntries(state.timers[type]), { timers: { ...state.timers, [type]: null } });
    showToast(savedMsg(type));
  };
  const commitEntry = (entry, extra) => commitEntries([entry], extra);
  const commitEntries = (list, extra) => {
    const ids = new Set(list.map(e => e.id));
    set({ logs: [...list, ...state.logs.filter(l => !ids.has(l.id))], archive: sortDesc([...list, ...state.archive.filter(l => !ids.has(l.id))]), ...extra });
  };
  const savedMsg = (type) => typeLabel(type) + L().savedSuffix;

  const savePoop = () => {
    const sel = state.poopSel || {};
    if (!sel.kind) { showToast(L().diaperPick); return; }
    const poo = sel.kind !== 'pee';
    const entry = { id: 'p' + Date.now(), type: 'poop', diaper: sel.kind, timestamp: Date.now(), size: poo ? sel.size || '' : '' };
    if (poo && state.useCons && sel.consistency) entry.consistency = sel.consistency;
    if (poo && state.anomalyOn && state.anomalyKind) {
      entry.anomaly = state.anomalyKind;
      if (state.anomalyKind === 'other') entry.anomalyNote = (state.anomalyNote || '').trim();
    }
    state.poopPicker = false; state.poopSel = emptyPoopSel(); state.anomalyOn = false; state.anomalyKind = null; state.anomalyNote = '';
    set({ logs: [entry, ...state.logs], archive: upsertArchive(entry) });
    showToast(L().diaperLogged[sel.kind]);
  };
  const OBS_FIELDS = ['vax', 'vaxBrand', 'dose', 'med', 'medQty', 'temp', 'size', 'wt', 'len', 'hc'];
  const emptyObsForm = (kind) => ({ kind, vax: '', vaxBrand: '', dose: '', med: '', medQty: '', temp: '', size: '', wt: '', len: '', hc: '' });
  // a typed measurement: a number (comma or dot), or NaN
  const measNum = (x) => { const t = String(x || '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? +t : NaN; };
  const MEAS_RANGE = { wt: [0.5, 30, 100, 'badWt'], len: [30, 130, 10, 'badLen'], hc: [20, 60, 10, 'badHc'] };
  // the fields a kind keeps (cleaned); an error message when something required is missing
  const obsValues = (kind, src) => {
    const v = {}, t = (x) => String(x || '').trim();
    if (kind === 'vaccine') { if (t(src.vax)) v.vax = t(src.vax); if (t(src.vaxBrand)) v.vaxBrand = t(src.vaxBrand); if (DOSES.includes(src.dose)) v.dose = src.dose; }
    if (kind === 'med') { if (t(src.med)) v.med = t(src.med).slice(0, 100); if (t(src.medQty)) v.medQty = t(src.medQty).slice(0, 50); }
    if (kind === 'fever' && t(src.temp)) v.temp = String(Math.round(parseFloat(t(src.temp).replace(',', '.')) * 10) / 10);
    if (kind === 'vomit' && VOMIT_SIZES.includes(src.size)) v.size = src.size;
    if (kind === 'measure') MEAS.forEach(([k]) => { const n = measNum(src[k]); if (!isNaN(n)) v[k] = String(Math.round(n * MEAS_RANGE[k][2]) / MEAS_RANGE[k][2]); });
    return v;
  };
  const obsError = (kind, src) => {
    const l = L(), t = String(src.temp || '').trim().replace(',', '.');
    if (kind === 'vaccine' && !vaxOf(src.vax)) return l.needVax;
    if (kind === 'med' && !String(src.med || '').trim()) return l.needMed;
    if (kind === 'fever' && t && !(/^\d+(\.\d+)?$/.test(t) && +t >= 34 && +t <= 43)) return l.badTemp;
    if (kind === 'measure') {
      if (!MEAS.some(([k]) => String(src[k] || '').trim())) return l.needMeasure;
      for (const [k] of MEAS) { const [lo, hi, , msg] = MEAS_RANGE[k], n = measNum(src[k]); if (String(src[k] || '').trim() && !(n >= lo && n <= hi)) return l[msg]; }
    }
    return '';
  };
  const logObsKind = (key) => {
    const k = obsKindOf(key);
    if (k && k.form) return upd({ obsPicker: false, obsForm: emptyObsForm(key) });
    const entry = { id: 'o' + Date.now(), type: 'obs', timestamp: Date.now(), obs: key };
    state.obsPicker = false;
    set({ logs: [entry, ...state.logs], archive: upsertArchive(entry) });
    showToast(L().obsLogged);
  };
  const saveObsForm = () => {
    const f = state.obsForm;
    if (!f) return;
    const err = obsError(f.kind, f);
    if (err) return showToast(err);
    const entry = { id: 'o' + Date.now(), type: 'obs', timestamp: Date.now(), obs: f.kind, ...obsValues(f.kind, f) };
    state.obsForm = null;
    set({ logs: [entry, ...state.logs], archive: upsertArchive(entry) });
    showToast(L().obsLogged);
  };
  // the health window being filled: the new-entry window or the edit window
  const obsSrc = (scope) => (scope === 'edit' ? state.editDraft : state.obsForm);
  const patchObs = (scope, p) => { if (scope === 'edit') patchDraft(p); else state.obsForm = { ...state.obsForm, ...p }; };
  const splitV = (v) => { const i = String(v).indexOf('|'); return [String(v).slice(0, i), String(v).slice(i + 1)]; };
  // medicines matching what is typed: those already entered, then the built-in list; starting matches first
  const medMatches = (q) => {
    const n = norm(q.trim());
    if (!n) return [];
    const byKey = new Map();
    state.archive.filter(e => e.type === 'obs' && e.med).forEach(e => byKey.set(norm(e.med), e.med));
    MEDS.forEach(f => { const name = fr() ? f[0] : f[1]; if (!byKey.has(norm(name))) byKey.set(norm(name), name); });
    const keys = [...byKey.keys()].filter(k => k !== n);
    return [...keys.filter(k => k.startsWith(n)), ...keys.filter(k => !k.startsWith(n) && k.includes(n))].slice(0, 6).map(k => byKey.get(k));
  };
  // the last 3 different medicines given (name and amount)
  // ---- medicines: last dose and paracetamol guide (leaflet: 6 h between doses, 4 doses a day at most) ----
  const PARA_WORDS = ['paracetamol', 'doliprane', 'dafalgan', 'efferalgan', 'dolko', 'perfalgan', 'acetaminophen', 'tylenol'];
  // the name holds a paracetamol word, or is the start of one (4 letters or more: « dolip »)
  const isPara = (name) => { const n = normTxt(name || '').trim(); return PARA_WORDS.some(w => n.includes(w) || (n.length >= 4 && w.startsWith(n))); };
  const medEntries = () => {
    const seen = new Set();
    return [...state.logs, ...state.archive].filter(e => e && e.type === 'obs' && e.obs === 'med' && e.med && e.timestamp <= Date.now() && !seen.has(e.id) && seen.add(e.id)).sort((a, b) => b.timestamp - a.timestamp);
  };
  const agoText = (ms) => { const l = L(), m = Math.floor(ms / 60000); return m < 1 ? l.agoNow : m < 60 ? l.agoMin(m) : l.agoHM(Math.floor(m / 60), m % 60); };
  const whenText = (ts) => {
    const d = new Date(ts), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    if (ts >= t0.getTime() + 2 * DAY) return `${dateOf(ts)} ${timeOf(ts)}`;
    return ts >= t0.getTime() + DAY ? `${L().tomorrow} ${timeOf(ts)}` : ts >= t0.getTime() ? timeOf(ts) : ts >= t0.getTime() - DAY ? `${L().yesterday} ${timeOf(ts)}` : `${dateOf(ts)} ${timeOf(ts)}`;
  };
  // the paracetamol guide for a new dose now: { soon, last, next, n } or null
  const paraCheck = () => {
    const now = Date.now(), list = medEntries().filter(e => isPara(e.med) && e.timestamp > now - DAY);
    if (!list.length) return null;
    const last = list[0], soon = now - last.timestamp < 6 * 3600e3, many = list.length >= 4;
    // next possible dose: 6 h after the last one, and not before the 4th most recent leaves the 24 h
    const next = Math.max(last.timestamp + 6 * 3600e3, many ? list[3].timestamp + DAY : 0);
    return soon || many ? { soon, many, last, n: list.length, next } : null;
  };
  // under the name in the new-medicine window: its last dose, and the paracetamol warning
  const medInfoHtml = (name) => {
    const l = L(), n = String(name || '').trim();
    if (!n) return '';
    const last = medEntries().find(e => normTxt(e.med).trim() === normTxt(n));
    let h = last ? `<div class="med-last">🕒 ${esc(l.medLastOf(last.med, agoText(Date.now() - last.timestamp), whenText(last.timestamp)))}</div>` : '';
    const p = isPara(n) ? paraCheck() : null;
    if (p) h += `<div class="med-warn"><b>⚠️ ${esc(l.paraTitle)}</b>
      ${p.soon ? `<div>${esc(l.paraSoon(agoText(Date.now() - p.last.timestamp), p.last.med, whenText(p.last.timestamp)))} ${esc(l.paraNext(whenText(p.next)))}</div>` : ''}
      ${p.many ? `<div>${esc(l.paraMany(p.n))}${p.soon ? '' : ` ${esc(l.paraNext(whenText(p.next)))}`}</div>` : ''}
      <small>${esc(l.paraSrc)}</small></div>`;
    return h;
  };
  const paraWarn = (name) => isPara(name) && !!paraCheck();
  const recentMeds = () => {
    const seen = new Set(), out = [];
    for (const e of sortDesc(state.archive.filter(x => x.type === 'obs' && x.med))) {
      const key = norm(e.med) + '|' + norm(e.medQty || '');
      if (seen.has(key)) continue;
      seen.add(key); out.push({ med: e.med, medQty: e.medQty || '' });
      if (out.length === 3) break;
    }
    return out;
  };

  // Start-time buttons: moving the start later (+) shortens the measured time by the same amount,
  // moving it earlier (−) lengthens it. The start can't pass "now" and the time can't go below 0.
  const bumpStart = (d) => {
    const a = curT();
    if (!a || !a.startedAt) return;
    if (posTimer(a)) return shiftPosStart(a.type, (a.seq || []).length, d);   // sleep: the current position
    if (sideTimer(a)) return shiftPosStart('eat', lineOf(a, a.side).first, d); // breastfeed: the current side
    const el = elapsedMs(a);
    let shift = d > 0 ? Math.min(d * 60000, el, Math.max(0, Date.now() - a.startedAt)) : d * 60000;
    // with several positions, the first one gets shorter / longer (never below 0)
    const seq = a.seq && a.seq.length ? a.seq.map(p => ({ ...p })) : null;
    if (seq) { shift = Math.min(shift, seq[0].s * 1000); seq[0].s = Math.round(seq[0].s - shift / 1000); }
    patchTimer({ startedAt: a.startedAt + shift, accMs: el - shift, lastStart: Date.now(), ...(seq ? { seq } : {}) });
  };
  // Sleep / falling asleep: moves the start of position i by d minutes (+ = later). Position 0 is the start of
  // the whole timer (its total changes); any other start moves the limit with the position before, whose time
  // changes the other way (the total stays). No position goes below 0 min: the move stops there.
  const shiftPosStart = (type, i, d) => {
    const a = state.timers[type];
    if (!a || !a.startedAt) return;
    const seq = (a.seq || []).map(p => ({ ...p })), el = elapsedMs(a);
    if (i < 0 || i > seq.length) return;
    const own = i < seq.length ? seq[i].s * 1000 : Math.floor(curPosMs(a) / 1000) * 1000;
    let shift = d * 60000;
    if (shift > 0) shift = Math.min(shift, own);
    if (i > 0 && shift < 0) shift = Math.max(shift, -seq[i - 1].s * 1000);
    if (!shift) return;
    if (i < seq.length) seq[i].s = Math.round(seq[i].s - shift / 1000);
    if (i === 0) return setTimerOf(type, { ...a, seq, startedAt: a.startedAt + shift, accMs: el - shift, lastStart: Date.now() });
    seq[i - 1].s = Math.round(seq[i - 1].s + shift / 1000);
    if (seq[i - 1].e) seq[i - 1].e += shift;           // breastfeed: the real end of the passage before moves too
    setTimerOf(type, { ...a, seq });
  };
  // type of position i of a running sleep / falling asleep (the current one is the timer's mode)
  const setPosType = (type, i, m) => {
    const a = state.timers[type];
    if (!a || !a.startedAt || !sleepModeOf(m)) return;
    const seq = (a.seq || []).map(p => ({ ...p }));
    if (i < seq.length) { seq[i].m = m; setTimerOf(type, { ...a, seq }); }
    else if (i === seq.length) setTimerOf(type, { ...a, mode: m });
  };
  // state of position i of a running sleep ('D' asleep / 'E' falling asleep)
  const setPosPhase = (type, i, p) => {
    const a = state.timers[type];
    if (!a || !a.startedAt || (p !== 'D' && p !== 'E')) return;
    const seq = (a.seq || []).map(q => ({ ...q }));
    if (i < seq.length) { seq[i].p = p; setTimerOf(type, { ...a, seq }); }
    else if (i === seq.length) setTimerOf(type, { ...a, phase: p });
  };
  // delete position i; its time goes to the position before ('prev'), the next one ('next') or leaves the total
  // ('total': the start of the timer moves later). Deleting the current position makes the one before current.
  const deletePos = (type, i, how) => {
    const a = state.timers[type];
    if (!a || !a.startedAt) return render();
    const seq = (a.seq || []).map(p => ({ ...p })), n = seq.length + 1, el = elapsedMs(a), cur = i === n - 1;
    if (n < 2 || i < 0 || i >= n) return render();
    const own = cur ? Math.floor(curPosMs(a) / 1000) : seq[i].s;
    const next = { ...a, swAt: 0, canUndo: false };
    if (how === 'prev' && i > 0) {
      if (cur) { const q = seq.pop(); next.mode = q.m; if (q.p) next.phase = q.p; }   // the one before becomes current and keeps going
      else { seq[i - 1].s += own; seq.splice(i, 1); }
    } else if (how === 'next' && !cur) {
      if (i + 1 < seq.length) seq[i + 1].s += own;     // (the current position grows on its own)
      seq.splice(i, 1);
    } else if (how === 'total') {
      if (cur) { const q = seq.pop(); next.mode = q.m; if (q.p) next.phase = q.p; } else seq.splice(i, 1);
      Object.assign(next, { startedAt: a.startedAt + own * 1000, accMs: el - own * 1000, lastStart: Date.now() });
    } else return render();
    next.seq = seq;
    setTimerOf(type, next);
  };
  // breastfeed: delete the line of side k; its time goes to the other side ('give') or leaves the total
  // ('total': the start of the timer moves later). Passages next to each other on the same side are joined.
  const deleteSide = (k, how) => {
    const a = state.timers.eat;
    if (!sideTimer(a)) return render();
    const full = timerSeq(a).map(p => ({ ...p }));
    if (!full.some(p => p.m !== k) || !full.some(p => p.m === k)) return render();
    const other = k === 'left' ? 'right' : 'left';
    let removed = 0, list = [];
    if (how === 'give') list = full.map(p => (p.m === k ? { ...p, m: other } : p));
    else if (how === 'total') full.forEach(p => {
      if (p.m !== k) return list.push(p);
      removed += p.s;
      list.forEach(q => { if (q.e) q.e += p.s * 1000; });   // what came before moves later
    });
    else return render();
    const joined = [];
    list.forEach(p => { const last = joined[joined.length - 1]; if (last && last.m === p.m) { last.s += p.s; last.e = p.e; } else joined.push({ ...p }); });
    const cur = joined.pop(), el = elapsedMs(a);
    const vol = { ...(a.vol || {}) }, gaps = { ...(a.gaps || {}) };
    delete vol[k]; delete gaps[k];
    const next = { ...a, seq: joined, side: cur.m, swAt: 0, canUndo: false, vol, gaps };
    if (removed) Object.assign(next, { startedAt: a.startedAt + removed * 1000, accMs: el - removed * 1000, lastStart: Date.now() });
    setTimerOf('eat', next);
  };
  // the side touched on a breastfeed: before the start (or before any side) it is only the choice; while it runs
  // it starts a new passage now (like a sleep position: within 10 s it replaces the last change, ↩ undoes it)
  const switchSide = (v) => {
    const a = state.timers.eat;
    if (!a || (v !== 'left' && v !== 'right')) return;
    if (!a.startedAt || !a.side) return setTimerOf('eat', withSide(a, v));
    if (v === a.side) return;
    const now = Date.now(), done = (a.seq || []).map(p => ({ ...p }));
    if (now - (a.swAt || 0) < SWITCH_FIX_MS) {
      if (done.length && done[done.length - 1].m === v) { done.pop(); return setTimerOf('eat', { ...a, side: v, seq: done, swAt: 0, canUndo: false }); }
      return setTimerOf('eat', { ...a, side: v });
    }
    done.push({ m: a.side, s: Math.max(0, Math.round(elapsedMs(a) / 1000) - seqUsed(a)), e: now });
    setTimerOf('eat', { ...a, side: v, seq: done, swAt: now, canUndo: true });
  };
  // length of the current breast side (+ / − d minutes), its start staying: the time is added to / taken from the
  // current passage, then (going down) from its earlier passages on the same side, latest first, down to 0 min
  const bumpCurSide = (d) => {
    const a = state.timers.eat;
    if (!sideTimer(a)) return;
    const el = elapsedMs(a), now = Date.now();
    if (d >= 0) return setTimerOf('eat', { ...a, accMs: el + d * 60000, lastStart: now });
    let need = -d * 60000;
    const fromCur = Math.min(need, Math.floor(Math.max(0, el - seqUsed(a) * 1000) / 1000) * 1000);
    need -= fromCur;
    const seq = (a.seq || []).map(p => ({ ...p }));
    let fromSeq = 0;
    for (let i = seq.length - 1; i >= 0 && need > 0; i--) {
      if (seq[i].m !== a.side) continue;
      const take = Math.min(need, seq[i].s * 1000);
      seq[i].s -= take / 1000; need -= take; fromSeq += take;
    }
    setTimerOf('eat', { ...a, seq, accMs: el - fromCur - fromSeq, lastStart: now });
  };
  const setLineVol = (k, v) => { const a = state.timers.eat; if (a) setTimerOf('eat', { ...a, vol: { ...(a.vol || {}), [k]: v } }); };
  // Timer buttons: change the time shown on the main timer; the start time is untouched.
  const bumpTimer = (d) => {
    const a = curT();
    if (!a || !a.startedAt) return;
    // the current position gets shorter / longer: the time cannot go below the finished positions
    patchTimer({ accMs: Math.max(seqUsed(a) * 1000, elapsedMs(a) + d * 60000), lastStart: Date.now() });
  };
  const bumpMilk = (d) => {
    const a = curT();
    if (a && a.breast && a.side) return setLineVol(a.side, String(Math.max(0, Math.round(((parseFloat(curVolValue(a)) || 0) + d) * 10) / 10)));
    const have = parseFloat(a && a.milk) || 0;
    patchTimer({ milk: String(Math.max(0, Math.round((have + d) * 10) / 10)), milkAuto: false });
  };

  // a sleep or a falling asleep can be resumed even while another one runs: the window offers to discard it
  const canResume = (e) => {
    if (e.type === 'poop' || e.type === 'obs' || e.solid) return false;
    if (e.type === 'eat' && isStarted('eat')) return false;
    return Date.now() - entryEnd(e) < RESUME_WINDOW_MS;     // counted from the end of the timer
  };
  const sleepish = (type) => type === 'sleep' || type === 'fall';
  // running sleep / falling-asleep timers that resuming a sleep or a falling asleep would discard
  const resumeConflicts = () => ['sleep', 'fall'].filter(isStarted);
  // addGap: the time since the entry was stopped is added to its last position (as if it had never stopped)
  const resumeEntry = (id, addGap) => {
    const e = state.logs.find(l => l.id === id);
    state.resumePrompt = null;
    if (!e) return render();
    const now = Date.now(), gap = addGap ? Math.max(0, now - entryEnd(e)) : 0;
    const active = {
      type: e.type, startedAt: e.timestamp, running: true, pausedAt: null,
      accMs: (e.duration || 0) * 1000 + gap, lastStart: now, milk: e.milk || '', breast: !!e.breast, side: e.side || '', mode: e.mode || '', resumedId: e.id,
      seq: hasSeq(e) ? e.seq.slice(0, -1).map(p => ({ ...p })) : [], swAt: 0, canUndo: false     // the sequence goes on from its last position
    };
    if (e.milkAuto) active.milkAuto = true;
    if (e.milkGap) active.milkGap = e.milkGap;
    if (e.type === 'eat' && e.breast) Object.assign(active, { milk: '', vol: e.side && e.milk && !e.milkAuto ? { [e.side]: e.milk } : {}, gaps: e.side && e.milkGap ? { [e.side]: e.milkGap } : {}, resumedSide: e.side || '' });
    const tt = e.type === 'fall' ? 'sleep' : e.type;
    if (sleepish(e.type)) {
      const ls = linesOf(e), last = ls[ls.length - 1];
      Object.assign(active, { type: 'sleep', seq: ls.slice(0, -1), mode: last.m || e.mode || '', phase: last.p });
    }
    const timers = { ...state.timers, [tt]: active };
    if (sleepish(e.type)) {
      state.panel = null;
      resumeConflicts().forEach(t => { if (t !== e.type) timers[t] = null; });
    }
    set({ logs: state.logs.filter(l => l.id !== id), timers, view: tt, ...(e.type === 'eat' && e.unit ? { unit: e.unit } : {}) });
  };

  // "Copy sleep data"…: every entry of the type, home screen and archive (each entry once)
  const copyType = (type) => {
    const all = new Map();
    [...state.archive, ...state.logs].forEach(e => { if (e && e.id && inGroup(e, type)) all.set(e.id, e); });
    const items = copyOrdered([...all.values()]);
    if (!items.length) return showToast(L().nothingCopy);
    copy(items.map(lineFor).join('\n\n'), L().copiedN(items.length));
  };
  // "Copy all data" first asks what the copy is for: reading (the readable text) or another phone (a code)
  const copyAll = () => {
    if (!state.logs.length) return showToast(L().nothingCopy);
    moveCode = null;
    const logs = state.logs;
    encodeEntries(logs).then(c => { if (state.shareChoice && state.logs === logs) moveCode = c; }).catch(() => {});
    upd({ shareChoice: true });
  };
  const copyOrder = () => copyOrdered(state.logs);
  const copyRead = () => {
    state.shareChoice = false;
    const g = copyOrder();
    copy(g.map(lineFor).join('\n\n'), L().copiedAll(g.length));
  };
  const copySheet = () => {
    state.shareChoice = false;
    const g = copyOrder();
    copy(g.map(sheetLine).join('\n'), L().copiedAll(g.length));
  };
  const copyMove = async () => {
    const n = state.logs.length;
    let code = moveCode;
    if (!code) { try { code = await encodeEntries(state.logs); } catch (e) { state.shareChoice = false; return showToast(L().copyFail); } }
    state.shareChoice = false;
    copy(`${L().moveHead(n)}\n${code}`, L().movedAll(n));
  };

  // ---------- transfer between phones ----------
  // The entries of the home screen (not the archive) are written as JSON, compressed (deflate) when the browser can, and turned into letters
  // and digits only (base64url), so the code survives a text message. "LT1:" = compressed, "LT0:" = not.
  // The code carries everything (ids, times to the second), so importing it twice adds nothing twice
  // and an entry edited on the other phone replaces the old one instead of making a copy.
  let moveCode = null;
  const b64u = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = (txt) => { const s = atob(txt.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  const pipeBytes = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  const encodeEntries = async (entries) => {
    const raw = new TextEncoder().encode(JSON.stringify({ v: 1, e: entries }));
    if (canZip()) { try { return 'LT1:' + b64u(await pipeBytes(raw, new CompressionStream('deflate-raw'))); } catch (e) {} }
    return 'LT0:' + b64u(raw);
  };
  // the entries found in a pasted text; null = no code, false = a code that can't be read
  const decodeEntries = async (text) => {
    const m = /LT([01]):([A-Za-z0-9_-]+)/.exec(text || '');
    if (!m) return null;
    try {
      let bytes = unb64u(m[2]);
      if (m[1] === '1') { if (!canZip()) return false; bytes = await pipeBytes(bytes, new DecompressionStream('deflate-raw')); }
      const data = JSON.parse(new TextDecoder().decode(bytes));
      if (!data || !Array.isArray(data.e)) return false;
      return data.e.map(cleanEntry).filter(Boolean);
    } catch (e) { return false; }
  };
  // keep only the fields an entry can have, with the right kinds of values
  const ENTRY_STR = ['id', 'type', 'mode', 'unit', 'side', 'size', 'consistency', 'anomaly', 'anomalyNote', 'diaper', 'obs', 'milk', 'vax', 'vaxBrand', 'dose', 'med', 'medQty', 'temp', 'wt', 'len', 'hc', 'reaction', 'reactionNote'];
  const ENTRY_NUM = ['timestamp', 'trueStartedAt', 'duration', 'endTimestamp'];
  const cleanEntry = (x) => {
    if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !x.id || x.id.length > 60 || !ENTRY_TYPES.includes(x.type) || !Number.isFinite(x.timestamp)) return null;
    const e = {};
    ENTRY_STR.forEach(k => { if (typeof x[k] === 'string' || (k === 'milk' && typeof x[k] === 'number')) e[k] = String(x[k]).slice(0, 300); });
    ENTRY_NUM.forEach(k => { if (Number.isFinite(x[k])) e[k] = x[k]; });
    if (x.breast === true) e.breast = true;
    if (x.solid === true) e.solid = true;
    if (x.milkAuto === true) e.milkAuto = true;
    if (['lt2', 'mid', 'ge5', 'none'].includes(x.milkGap)) e.milkGap = x.milkGap;
    if (Array.isArray(x.seq)) { const q = x.seq.filter(p => p && typeof p.m === 'string' && Number.isFinite(p.s) && p.s >= 0).slice(0, 200).map(p => ({ m: p.m.slice(0, 20), s: Math.round(p.s), ...(p.p === 'D' || p.p === 'E' ? { p: p.p } : {}) })); if (q.length > 1 || q.some(p => p.p)) e.seq = q; }
    if (Array.isArray(x.items)) e.items = cleanItems(x.items.filter(it => it && typeof it === 'object').map(it => ({ name: String(it.name || '').slice(0, 100), qty: String(it.qty || '').slice(0, 50) })));
    return e;
  };
  const sameEntry = (a, b) => { const k = (o) => JSON.stringify(Object.keys(o).sort().map(x => [x, o[x]])); return k(a) === k(b); };
  // sort the pasted entries into new / changed / already here
  const sortImport = (list) => {
    const out = { add: [], upd: [], same: 0 };
    const byId = new Map();
    [...state.archive, ...state.logs].forEach(e => byId.set(e.id, e));
    const seen = new Set();
    list.forEach(e => {
      if (seen.has(e.id)) return; seen.add(e.id);
      const cur = byId.get(e.id);
      if (!cur) out.add.push(e); else if (sameEntry(cur, e)) out.same++; else out.upd.push(e);
    });
    return out;
  };
  let importSeq = 0;
  const checkImport = async () => {
    const seq = ++importSeq, list = await decodeEntries(state.importText);
    if (seq !== importSeq || !state.importOpen) return;
    const l = L();
    let info;
    if (list === null) info = { msg: state.importText.trim() ? l.impNone : '', bad: !!state.importText.trim(), n: 0 };
    else if (list === false || !list.length) info = { msg: l.impBad, bad: true, n: 0 };
    else {
      const r = sortImport(list), n = r.add.length + r.upd.length;
      info = { msg: n ? l.impSum(r.add.length, r.upd.length, r.same) : l.impNothing, bad: false, n, entries: [...r.add, ...r.upd] };
    }
    state.importInfo = info;
    const box = root.querySelector('.imp-sum');
    if (box) { box.textContent = info.msg; box.classList.toggle('bad', info.bad); }
    const go = root.querySelector('.imp-go');
    if (go) go.disabled = !info.n;
  };
  // An imported entry always goes to the archive. It is updated on the home screen if it is already there,
  // and added to it if it is new to this phone. An entry that was archived from the home screen here
  // stays only in the archive.
  const doImport = () => {
    const info = state.importInfo;
    if (!info || !info.n) return;
    const inLogs = new Set(state.logs.map(e => e.id)), inArch = new Set(state.archive.map(e => e.id));
    const incoming = new Map(info.entries.map(e => [e.id, e]));
    const logs = [...state.logs.map(e => incoming.get(e.id) || e), ...info.entries.filter(e => !inLogs.has(e.id) && !inArch.has(e.id))];
    const archive = [...state.archive.filter(e => !incoming.has(e.id)), ...info.entries];
    Object.assign(state, { importOpen: false, importText: '', importInfo: null });
    set({ logs: sortDesc(logs), archive: sortDesc(archive) });
    showToast(L().imported(info.n));
  };

  // A position touched during a sleep (or falling asleep) is added to the sequence at that time.
  // Touched within 10 s of the start or of the previous change, it replaces it instead
  // (and merges with the one before when it goes back to it). Before the start it is only the choice.
  // The last change can be undone (↩ button) until the next one.
  // the state of a new line: up the hierarchy = awake ('E'); down or same level = unchanged
  // (baby can be put down still falling asleep, to finish falling asleep alone)
  const nextPhase = (from, to, p) => { const a = SLEEP_LEVEL[from] || 0, b = SLEEP_LEVEL[to] || 0; return a && b && b > a ? 'E' : p; };
  const pickPosition = (v) => {
    const a = curT();
    if (!a || !sleepModeOf(v)) return;
    if (!a.startedAt) return patchTimer({ mode: v });
    if (v === a.mode) return;
    const now = Date.now(), done = (a.seq || []).map(p => ({ ...p })), ph = a.phase || 'D';
    if (now - (a.swAt || 0) < SWITCH_FIX_MS) {
      const prev = done[done.length - 1];
      if (!prev) return patchTimer({ mode: v });                    // right after the start: only the choice
      const p2 = nextPhase(prev.m, v, prev.p || 'D');
      if (prev.m === v && (prev.p || 'D') === p2) { done.pop(); return patchTimer({ mode: v, phase: p2, seq: done, swAt: 0, canUndo: false }); }
      return patchTimer({ mode: v, phase: p2 });
    }
    done.push({ m: a.mode, s: Math.max(0, Math.round(elapsedMs(a) / 1000) - seqUsed(a)), p: ph });
    patchTimer({ mode: v, phase: nextPhase(a.mode, v, ph), seq: done, swAt: now, canUndo: true });
  };
  // the Sleep / Falling asleep toggle: before the start only the choice; while it runs a new line starts now
  // (same rules as a type change: within 10 s it replaces the last change, ↩ undoes it)
  const pickPhase = (v) => {
    const a = state.timers.sleep;
    if (!a || (v !== 'D' && v !== 'E')) return;
    if (!a.startedAt) return setTimerOf('sleep', { ...a, phase: v });
    if (v === (a.phase || 'D')) return;
    const now = Date.now(), done = (a.seq || []).map(p => ({ ...p }));
    if (now - (a.swAt || 0) < SWITCH_FIX_MS) {
      const prev = done[done.length - 1];
      if (prev && prev.m === a.mode && (prev.p || 'D') === v) { done.pop(); return setTimerOf('sleep', { ...a, phase: v, seq: done, swAt: 0, canUndo: false }); }
      return setTimerOf('sleep', { ...a, phase: v });
    }
    done.push({ m: a.mode, s: Math.max(0, Math.round(elapsedMs(a) / 1000) - seqUsed(a)), p: a.phase || 'D' });
    setTimerOf('sleep', { ...a, phase: v, seq: done, swAt: now, canUndo: true });
  };
  // ↩ undo the last change: the previous position comes back and goes on until now
  const undoPosition = () => {
    const a = curT();
    if (!a || !a.canUndo || !(a.seq && a.seq.length)) return;
    const done = a.seq.map(p => ({ ...p })), prev = done.pop();
    patchTimer({ [a.type === 'eat' ? 'side' : 'mode']: prev.m, ...(a.type !== 'eat' ? { phase: prev.p || 'D' } : {}), seq: done, swAt: 0, canUndo: false });
  };
  // panel open on a timer page: the sleep type panel is open unless another one was picked ('' = all closed)
  const openPanel = () => (state.panel == null && ((state.view === 'sleep' && isStarted('sleep')) || (state.view === 'fall' && state.timers.fall)) ? 'mode' : state.panel);

  // edit draft
  const openEdit = (id) => {
    const e = state.logs.find(l => l.id === id);
    if (!e) return;
    const dur = e.duration || 0;
    upd({ editDraft: {
      id, type: e.type, dt: toLocalInput(e.timestamp), endDt: toLocalInput(entryEnd(e)), milk: e.milk || '', unit: e.unit || 'ml',
      origMis: entryEnd(e) - (e.timestamp + dur * 1000), mode: e.mode || '',
      seq: hasSeq(e) || phasedEntry(e) ? e.seq.map(p => ({ m: p.m, s: p.s, ...(p.p ? { p: p.p } : {}) })) : null,
      size: e.size || '', consistency: e.consistency || '', diaper: e.type === 'poop' ? dKind(e) : '', obs: e.obs || '', breast: !!e.breast, side: e.side || '',
      vax: e.vax || '', vaxBrand: e.vaxBrand || '', dose: e.dose || '', med: e.med || '', medQty: e.medQty || '', temp: e.temp || '', wt: e.wt || '', len: e.len || '', hc: e.hc || '',
      autoMilk: !!e.breast && (!!e.milkAuto || !String(e.milk || '').trim()), milkGap: e.milkGap || '', origSide: e.side || '',
      reaction: reactKeys(e), reactionNote: e.reactionNote || '',
      solid: !!e.solid, items: e.solid ? [...(e.items || []).map(it => ({ name: it.name, qty: it.qty || '' })), ...emptyItems()].slice(0, Math.max(2, (e.items || []).length)) : null,
      ...durParts(dur)
    } });
  };
  // with several positions the duration is their sum
  const draftTotalText = (d) => {
    const t = `${L().seqTotal} : ${durLabel(draftSecs(d))}`;
    return d.seq && d.seq.some(p => p.p) ? `${t} · ${L().dTotal(durLabel(d.seq.reduce((a, p) => a + (p.p === 'D' ? p.s || 0 : 0), 0)))}` : t;
  };
  const draftSecs = (d) => (d.seq ? d.seq.reduce((t, p) => t + (p.s || 0), 0) : (parseFloat(d.durH) || 0) * 3600 + (parseFloat(d.durM) || 0) * 60 + (parseFloat(d.durS) || 0));
  // gap between the saved end time and start + duration (ms); null when it does not apply
  const draftMismatch = (d) => {
    if (!hasDuration(d.type) || d.solid) return null;
    const s = new Date(d.dt).getTime(), e = new Date(d.endDt).getTime();
    if (isNaN(s) || isNaN(e)) return null;
    return e - (s + Math.round(draftSecs(d)) * 1000);
  };
  const saveEdit = () => {
    const d = state.editDraft, ts = new Date(d.dt).getTime();
    if (!d.dt || isNaN(ts)) return showToast(L().badDate);
    if (d.solid && !cleanItems(d.items).length) return showToast(L().solidEmpty);
    if (d.type === 'obs') { const err = obsError(d.obs, d); if (err) return showToast(err); }
    // warn only when this edit created a new gap (entries from timers can already differ slightly)
    const mis = draftMismatch(d);
    if (mis != null && Math.abs(mis) > 60000 && Math.abs(mis - (d.origMis || 0)) > 60000) return upd({ mismatchPrompt: true });
    commitEdit();
  };
  const commitEdit = () => {
    const d = state.editDraft, ts = new Date(d.dt).getTime();
    state.mismatchPrompt = false;
    const apply = (l) => {
      if (l.id !== d.id) return l;
      const next = { ...l, timestamp: ts };
      if (hasDuration(l.type) && !l.solid) {
        next.duration = Math.max(0, Math.round(draftSecs(d)));
        const endTs = new Date(d.endDt).getTime();
        next.endTimestamp = !isNaN(endTs) ? endTs : ts + next.duration * 1000;
      }
      if (l.type === 'poop') {
        next.diaper = d.diaper || 'poop';
        next.size = next.diaper === 'pee' ? '' : d.size || '';
        if (d.consistency && next.diaper !== 'pee') next.consistency = d.consistency; else delete next.consistency;
        if (next.diaper === 'pee') { delete next.anomaly; delete next.anomalyNote; }
      }
      if (l.type === 'obs') { next.obs = d.obs || l.obs; OBS_FIELDS.forEach(k => delete next[k]); Object.assign(next, obsValues(next.obs, d)); }
      if (l.type === 'sleep' || l.type === 'fall') {
        if (d.seq) { next.seq = d.seq.map(p => ({ m: p.m, s: p.s, ...(p.p ? { p: p.p } : {}) })); next.mode = d.seq[d.seq.length - 1].m; }
        else if (d.mode) next.mode = d.mode; else delete next.mode;
      }
      if (l.type === 'eat' && l.solid) {
        next.items = cleanItems(d.items); next.endTimestamp = ts; next.trueStartedAt = ts;
        const r = REACT_KEYS.filter(k => (d.reaction || []).includes(k)), note = r.includes('other') ? String(d.reactionNote || '').trim().slice(0, 100) : '';
        if (r.length) next.reaction = r.join(','); else delete next.reaction;
        if (note) next.reactionNote = note; else delete next.reactionNote;
      }
      else if (l.type === 'eat') {
        const milk = (d.milk || '').toString().trim();
        if (d.breast) {
          next.breast = true;
          if (d.side) next.side = d.side; else delete next.side;
          if (milk) { next.milk = milk; next.unit = d.unit; } else delete next.milk;
          if (d.autoMilk) { if (milk) next.milkAuto = true; else delete next.milkAuto; }
          else delete next.milkAuto;
        } else { next.milk = milk; next.unit = d.unit; }
      }
      return next;
    };
    state.editDraft = null;
    set({ logs: sortDesc(state.logs.map(apply)), archive: sortDesc(state.archive.map(apply)) });
    showToast(L().entryUpdated);
  };
  const patchDraft = (p) => { state.editDraft = { ...state.editDraft, ...p }; };

  const confirmDelete = () => {
    const t = state.deleteTarget;
    state.deleteTarget = null;
    set({ logs: t === 'all' ? [] : state.logs.filter(l => !inGroup(l, t)) });
    showToast(t === 'all' ? L().allDeleted : L().cleared);
  };

  let planScroll = false;   // set when the plan opens: scroll it so "now" is visible
  const A = {
    setLang: (v) => set({ lang: v }),
    openSettings: () => set({ view: 'settings', setQuery: '' }),
    setCat: (v) => upd({ setOpen: { ...state.setOpen, [v]: !state.setOpen[v] } }),
    clearSetSearch: () => { upd({ setQuery: '' }); const el = document.getElementById('setSearch'); if (el) el.focus(); },
    openArchive: () => set({ view: 'archive' }),
    openVaxBook: () => { state.obsPicker = false; set({ view: 'vax' }); },
    closePage: () => set({ view: 'home' }),
    toggleDurLink: () => set({ durLink: !state.durLink }),
    toggleCons: () => set({ useCons: !state.useCons }),
    setFeedDefault: (v) => {
      // a feed timer that was opened but not started yet follows the new default
      const t = state.timers.eat;
      const timers = t && !t.startedAt ? { ...state.timers, eat: withFeedMode(t, v) } : state.timers;
      set({ feedDefault: v, timers });
    },
    // +/- buttons of a numeric setting; v = "key:delta"
    numBump: (v) => { const [k, d] = v.split(':'), f = NUM_FIELDS[k]; set({ [k]: Math.min(f.max, Math.max(f.min, state[k] + (+d))) }); },
    openPlan: () => { planScroll = true; set({ view: 'plan' }); },
    toggleNap: () => set({ useNap: !state.useNap }),
    toggleFeedBar: () => set({ useFeedBar: !state.useFeedBar }),
    toggleRgo: () => set({ useRgo: !state.useRgo }),
    toggleRemVitD: () => set({ remVitD: !state.remVitD }),
    toggleRemPara: () => set({ remPara: !state.remPara }),
    toggleRemLate: () => set({ remLate: !state.remLate }),
    remHide: (k) => { const r = remindList().find(x => x.k === k); if (r) set({ remHide: { ...state.remHide, [k]: r.inst } }); },
    remVitDNote: () => { const last = medEntries().find(e => isVitD(e.med)); upd({ obsPicker: false, obsForm: { ...emptyObsForm('med'), med: last ? last.med : (fr() ? 'Vitamine D' : 'Vitamin D'), medQty: last ? last.medQty || '' : '' } }); },
    toggleCountdown: () => set({ useCountdown: !state.useCountdown }),
    // collapsible timer panels: toggled in place (no re-render) so the CSS transition can animate
    panel: (v) => {
      state.panel = openPanel() === v ? '' : v;
      root.querySelectorAll('.tpanel').forEach(p => {
        const open = p.classList.contains('locked') || p.dataset.panel === openPanel();
        p.classList.toggle('open', open);
        const h = p.querySelector('.tp-head'); if (h) h.setAttribute('aria-expanded', open);
      });
    },
    openSleep: () => openTimer('sleep'),
    openEat: () => openTimer('eat'),
    logPoop: () => upd({ poopPicker: true, poopSel: emptyPoopSel(), anomalyOn: false, anomalyKind: null, anomalyNote: '' }),
    logObs: () => upd({ obsPicker: true }),
    cancelObs: () => upd({ obsPicker: false }),
    obsKind: logObsKind,
    cancelObsForm: () => upd({ obsForm: null }),
    guide: (v) => { if (GUIDES[v]) upd({ tour: { key: v, i: 0, dir: 1 } }); },
    toggleGuides: () => (state.guidesAgain ? set({ guidesAgain: false, guidesSeen: [...GUIDE_KEYS], tourHold: null }) : set({ guidesAgain: true, guidesSeen: [], tourHold: guideKey() })),
    openRules: () => upd({ rulesOpen: true }),
    openChildren: () => upd({ childPicker: true }),
    closeChildren: () => upd({ childPicker: false }),
    switchChild: (v) => (v === state.child ? upd({ childPicker: false }) : switchChild(v)),
    addChild: () => upd({ childPicker: false, profileForm: { mode: 'new', name: '', birth: '', sex: '' } }),
    editChild: () => { const c = curKid(); upd({ childPicker: false, profileForm: { mode: 'edit', id: c.id, name: c.name, birth: c.birth, sex: c.sex } }); },
    profSex: (v) => { const f = state.profileForm; if (f) upd({ profileForm: { ...f, sex: f.sex === v ? '' : v } }); },
    profileLater: () => set({ profileForm: null, profileAsked: true }),
    cancelProfile: () => upd({ profileForm: null }),
    saveProfile: () => {
      const f = state.profileForm, l = L();
      if (!f) return;
      const name = f.name.trim().slice(0, 40), birth = parseBirth(f.birth) ? f.birth : '';
      if (!name) return showToast(l.needName);
      if (birth && birth > todayIso()) return showToast(l.badBirth);
      if (f.mode === 'new') {
        const id = 'c' + Date.now().toString(36);
        state.children = [...state.children, { id, name, birth, sex: f.sex }];
        state.profileForm = null;
        switchChild(id);
      } else {
        const id = f.mode === 'edit' ? f.id : state.child;
        set({ children: state.children.map(c => (c.id === id ? { ...c, name, birth, sex: f.sex } : c)), profileForm: null, profileAsked: true });
      }
      showToast(l.kidSaved);
    },
    saveBackup: () => saveBackup(),   // defined further down
    pickBackup: () => pickBackup(),
    cancelRestore: () => upd({ restoreAsk: null }),
    confirmRestore: () => doRestore(),
    askDeleteChild: () => { if (state.children.length > 1) upd({ deleteChildAsk: true }); },
    cancelDeleteChild: () => upd({ deleteChildAsk: false }),
    confirmDeleteChild: () => {
      const f = state.profileForm, id = f && f.id;
      if (!id || state.children.length < 2) return;
      try { [...CHILD_KEYS, 'active'].forEach(k => localStorage.removeItem(`ict_${id}_${k}`)); } catch (e) {}
      state.children = state.children.filter(c => c.id !== id);
      state.profileForm = null; state.deleteChildAsk = false;
      if (id === state.child) switchChild(state.children[0].id, true); else set({});
      showToast(L().kidDeleted);
    },
    closeRules: () => upd({ rulesOpen: false }),
    saveObsForm,
    obsVax: (v) => { const [sc, k] = splitV(v), src = obsSrc(sc), vx = vaxOf(k); patchObs(sc, { vax: k, vaxBrand: vx && vx.brands.includes(src.vaxBrand) ? src.vaxBrand : '' }); render(); },
    obsBrand: (v) => { const [sc, b] = splitV(v); patchObs(sc, { vaxBrand: obsSrc(sc).vaxBrand === b ? '' : b }); render(); },
    obsDose: (v) => { const [sc, d] = splitV(v); patchObs(sc, { dose: obsSrc(sc).dose === d ? '' : d }); render(); },
    obsSize: (v) => { const [sc, z] = splitV(v); patchObs(sc, { size: obsSrc(sc).size === z ? '' : z }); render(); },
    pickMed: (v) => { const [sc, name] = splitV(v); patchObs(sc, { med: name }); render(); },
    useMed: (v) => { const [sc, i] = splitV(v), m = recentMeds()[+i]; if (m) { patchObs(sc, { med: m.med, medQty: m.medQty }); render(); } },
    cancelPoop: () => upd({ poopPicker: false, poopSel: emptyPoopSel(), anomalyOn: false, anomalyKind: null, anomalyNote: '' }),
    // size and consistency are only picked here; "Confirm" saves the entry
    poopKind: (v) => upd(v === 'pee' ? { poopSel: { ...emptyPoopSel(), kind: v }, anomalyOn: false, anomalyKind: null, anomalyNote: '' } : { poopSel: { ...state.poopSel, kind: v } }),
    poopSize: (v) => upd({ poopSel: { ...state.poopSel, size: state.poopSel.size === v ? '' : v } }),
    poopCons: (v) => upd({ poopSel: { ...state.poopSel, consistency: state.poopSel.consistency === v ? '' : v } }),
    confirmPoop: savePoop,
    toggleAnomaly: () => upd({ anomalyOn: !state.anomalyOn, anomalyKind: null, anomalyNote: '' }),
    anomalyKind: (v) => upd({ anomalyKind: v }),
    toggleExpand: (t) => upd({ expanded: { ...state.expanded, [t]: !state.expanded[t] } }),
    copyType, copyAll, copyRead, copyMove, copySheet,
    cancelShare: () => upd({ shareChoice: false }),
    openImport: () => upd({ importOpen: true, importText: '', importInfo: null }),
    cancelImport: () => { importSeq++; upd({ importOpen: false, importText: '', importInfo: null }); },
    pasteImport: async () => {
      try { const t = await navigator.clipboard.readText(); state.importText = t || ''; render(); checkImport(); } catch (e) { showToast(L().copyFail); }
    },
    doImport,
    clear: (t) => upd({ deleteTarget: t }),
    askDeleteAll: () => upd({ deleteTarget: 'all' }),
    cancelDelete: () => upd({ deleteTarget: null }),
    confirmDelete,
    edit: openEdit,
    // sleep / falling asleep: a window asks whether to add the time since the stop; a feed resumes at once
    resume: (id) => { const e = state.logs.find(l => l.id === id); if (e && sleepish(e.type)) upd({ resumePrompt: id }); else resumeEntry(id); },
    resumeAdd: () => resumeEntry(state.resumePrompt, true),
    resumeNoAdd: () => resumeEntry(state.resumePrompt, false),
    cancelResume: () => upd({ resumePrompt: null }),
    cancelEdit: () => upd({ editDraft: null }),
    saveEdit,
    mismatchContinue: () => upd({ mismatchPrompt: false }),
    mismatchSave: () => commitEdit(),
    editCons: (v) => { patchDraft({ consistency: state.editDraft.consistency === v ? '' : v }); render(); },
    editSize: (v) => { patchDraft({ size: v }); render(); },
    editDiaper: (v) => { patchDraft(v === 'pee' ? { diaper: v, size: '', consistency: '' } : { diaper: v }); render(); },
    editSide: (v) => { patchDraft({ side: v }); refreshDraftMilk(); render(); },
    // shift the duration by v minutes (never below 0); the end time follows when the setting is on
    editDur: (v) => {
      const d = state.editDraft, secs = Math.max(0, Math.round(draftSecs(d) + v * 60));
      const start = new Date(d.dt).getTime();
      patchDraft({ ...durParts(secs), ...(isNaN(start) || !state.durLink ? {} : { endDt: toLocalInput(start + secs * 1000) }) });
      refreshDraftMilk(); render();
    },
    editUnit: (v) => { patchDraft({ unit: v, autoMilk: false }); render(); },
    editObs: (v) => { patchDraft({ obs: v }); render(); },
    editMode: (v) => { patchDraft({ mode: v }); render(); },
    sleepMode: (v) => pickPosition(v),
    sleepPhase: (v) => pickPhase(v),
    posPhase: (v) => { const pe = state.posEdit; if (pe && !pe.side) setPosPhase(pe.type, pe.idx, v); },
    undoPosition: () => undoPosition(),
    // small window to move the start of one position (tap on its time in the sequence)
    posEdit: (v) => upd({ posEdit: state.view === 'eat' ? { type: 'eat', side: v } : { type: state.view, idx: +v } }),
    posBump: (v) => {
      const pe = state.posEdit;
      if (pe && pe.side) { const ln = lineOf(state.timers.eat, pe.side); if (ln) shiftPosStart('eat', ln.first, +v); }
      else if (pe) shiftPosStart(pe.type, pe.idx, +v);
    },
    closePosEdit: () => upd({ posEdit: null }),
    posType: (v) => { const pe = state.posEdit; if (pe) setPosType(pe.type, pe.idx, v); },
    posDur: (v) => {                                    // the next position adjusts
      const pe = state.posEdit;
      const a = state.timers.eat;
      if (pe && pe.side) {
        const ln = lineOf(a, pe.side);
        if (ln && ln.k === a.side) bumpCurSide(+v);         // the current side: its start stays, its time changes
        else if (ln) shiftPosStart('eat', ln.last + 1, +v);
      } else if (pe) shiftPosStart(pe.type, pe.idx + 1, +v);
    },
    lineVolBump: (v) => {
      const pe = state.posEdit, a = state.timers.eat, ln = pe && pe.side && a && lineOf(a, pe.side);
      if (ln) setLineVol(ln.k, String(Math.max(0, Math.round(((parseFloat(lineVolValue(a, ln)) || 0) + +v) * 10) / 10)));
    },
    posDelAsk: () => upd({ posEdit: { ...state.posEdit, del: true } }),
    posDelBack: () => upd({ posEdit: { ...state.posEdit, del: false } }),
    posDel: (v) => { const pe = state.posEdit; state.posEdit = null; if (pe && pe.side) deleteSide(pe.side, v); else if (pe) deletePos(pe.type, pe.idx, v); else render(); },
    // alert shown when a timer is started while the other kind is still running
    cancelSwitch: () => upd({ switchPrompt: null }),
    keepBoth: () => {
      const type = state.switchPrompt;
      state.switchPrompt = null;
      beginTimer(type);
    },
    stopOtherAndStart: () => {
      const type = state.switchPrompt, other = otherType(type);
      if (needsSide(other)) return upd({ sidePrompt: 'switch' });
      const fillSide = needsFillChoice(other);
      if (fillSide) return upd({ fillPrompt: 'switch', fillSide });
      state.switchPrompt = null;
      const entries = buildEntries(state.timers[other]);
      if (type === 'sleep') state.panel = null;
      commitEntries(entries, { timers: { ...state.timers, [other]: null, [type]: startedTimer(state.timers[type], Date.now()) } });
      showToast(savedMsg(other));
    },
    goHome: () => set({ view: 'home' }),
    switchView: (v) => { state.panel = null; set({ view: v }); },
    cancelTimer: () => { const t = curT(); set({ timers: { ...state.timers, [t.type]: null }, view: 'home', solidRecentOpen: false }); },
    startTimer: () => {
      const t = curT();
      if (t.type === 'sleep' && !t.mode) return showToast(L().needMode);   // the sleep type is required
      if (isStarted(otherType(t.type))) return upd({ switchPrompt: t.type });
      state.panel = null;
      beginTimer(t.type);
    },
    startCountdown: () => { if (!curT().mode) return showToast(L().needMode); patchTimer({ countdownEnd: Date.now() + state.cdMinutes * 60000 }); },
    // "Woke up": the sleep is saved and the falling-asleep timer starts on its own page
    wake: () => {
      const a = state.timers.sleep;
      if (!a || !a.startedAt) return;
      const entry = buildEntryFromTimer(a), now = Date.now();
      const fall = startedTimer({ type: 'fall', mode: a.mode || '', prevMode: a.mode || '' }, now);
      state.panel = null;
      commitEntry(entry, { timers: { ...state.timers, sleep: null, fall }, view: 'fall' });
      showToast(savedMsg('sleep'));
    },
    openFall: () => { state.panel = null; set({ view: 'fall' }); },
    // falling-asleep timer started from the sleep page, without a sleep (on the chosen position)
    startFall: () => {
      const t = curT();
      if (!t || t.type !== 'sleep' || t.startedAt) return;
      if (!t.mode) return showToast(L().needMode);
      const fall = startedTimer({ type: 'fall', mode: t.mode, prevMode: t.mode }, Date.now());
      state.panel = null;
      set({ timers: { ...state.timers, sleep: null, fall }, view: 'fall' });
    },
    // "Fell back asleep": the falling asleep is saved and a new sleep starts now, on the last position of the previous sleep
    fallBack: () => {
      const f = state.timers.fall;
      if (!f) return;
      const entry = buildEntryFromTimer(f), now = Date.now();
      const sleep = { ...startedTimer(freshTimer('sleep'), now), mode: f.prevMode || f.mode || defaultSleepMode() };
      state.panel = null;
      commitEntry(entry, { timers: { ...state.timers, fall: null, sleep }, view: 'sleep' });
      showToast(savedMsg('fall'));
    },
    // "Awake for good": the falling asleep is saved (like "Fell back asleep") and no sleep starts
    wakeFinal: () => {
      const f = state.timers.fall;
      if (!f) return;
      commitEntry(buildEntryFromTimer(f), { timers: { ...state.timers, fall: null }, view: 'home' });
      showToast(savedMsg('fall'));
    },
    // "Discard": the falling asleep is dropped, nothing is saved
    cancelFall: () => set({ timers: { ...state.timers, fall: null }, view: 'home' }),
    cancelCountdown: () => patchTimer({ countdownEnd: null }),
    togglePause: () => {
      const a = { ...curT() };
      if (a.running) { const t = Date.now(); a.accMs += t - a.lastStart; a.running = false; a.pausedAt = t; }
      else { a.running = true; a.lastStart = Date.now(); a.pausedAt = null; }
      setTimerOf(a.type, a);
    },
    stopTimer: () => {
      const type = curT().type;
      if (needsSide(type)) return upd({ sidePrompt: 'stop' });
      const fillSide = needsFillChoice(type);
      if (fillSide) return upd({ fillPrompt: 'stop', fillSide });
      state.view = 'home'; finishTimer(type);
    },
    // popup shown when a breastfeed is stopped without a side: pick one, then the stop continues
    pickSide: (v) => {
      const then = state.sidePrompt;
      state.sidePrompt = null;
      state.timers = { ...state.timers, eat: withSide(state.timers.eat, v) };
      if (then === 'switch') A.stopOtherAndStart(); else A.stopTimer();
    },
    cancelSidePrompt: () => upd({ sidePrompt: null }),
    // window shown when no breastfeed is logged on that side: the chosen gap fills the amount ('none' = leave it empty)
    pickFillGap: (v) => {
      const then = state.fillPrompt, t = state.timers.eat, k = state.fillSide || t.side;
      state.fillPrompt = null; state.fillSide = null;
      state.timers = { ...state.timers, eat: { ...t, gaps: { ...(t.gaps || {}), [k]: v } } };
      if (then === 'switch') A.stopOtherAndStart(); else A.stopTimer();
    },
    cancelFillPrompt: () => upd({ fillPrompt: null, fillSide: null }),
    bumpStart: (v) => bumpStart(+v), bumpTimer: (v) => bumpTimer(+v), bumpMilk: (v) => bumpMilk(+v),
    // presets are in ml: pick ml so the value shown matches the button
    presetMilk: (v) => patchTimer({ milk: String(v), breast: false, milkAuto: false }),
    modeBottle: () => { const t = curT(); if (t) setTimerOf(t.type, withFeedMode(t, 'bottle')); },
    modeBreast: () => { const t = curT(); if (t) setTimerOf(t.type, withFeedMode(t, 'breast')); },
    modeSolid: () => { const t = curT(); if (t && !t.startedAt) setTimerOf(t.type, withFeedMode(t, 'solid')); },
    // ----- solid-food meal editor (scope 'new' = the feed screen, 'edit' = the edit window)
    addIng: (scope) => {
      const list = [...ingList(scope), { name: '', qty: '' }];
      setIngList(scope, list); render();
      const el = document.getElementById(`ingn_${scope}_${list.length - 1}`); if (el) el.focus();
    },
    toggleReact: (k) => { const r = state.editDraft.reaction || []; patchDraft({ reaction: r.includes(k) ? r.filter(x => x !== k) : [...r, k] }); render(); },
    pickIng: (v) => {
      const [scope, idx, ...rest] = v.split('|');
      setIngList(scope, ingList(scope).map((it, i) => (i === +idx ? { ...it, name: rest.join('|') } : it))); render();
      const el = document.getElementById(`ingq_${scope}_${idx}`); if (el) el.focus();
    },
    useRecent: (i) => {
      const m = recentSolidMeals()[+i];
      if (!m) return;
      const items = m.items.map(it => ({ name: it.name, qty: it.qty || '' }));
      while (items.length < 2) items.push({ name: '', qty: '' });
      setIngList('new', items); render();
    },
    toggleRecent: () => upd({ solidRecentOpen: !state.solidRecentOpen }),
    saveSolid: () => {
      const items = cleanItems(state.timers.eat.items);
      if (!items.length) return showToast(L().solidEmpty);
      const n = Date.now();
      const entry = { id: 'e' + n, type: 'eat', solid: true, timestamp: n, trueStartedAt: n, duration: 0, endTimestamp: n, items };
      state.solidRecentOpen = false; state.view = 'home';
      commitEntry(entry, { timers: { ...state.timers, eat: null } });
      showToast(L().solidSaved);
    },
    breastSide: (v) => switchSide(v),
    // the unit is a global setting: convert the volume typed in a running feed timer
    setUnit: (v) => {
      if (v === state.unit) return;
      const conv = (x) => { const n = parseFloat(x); return !isNaN(n) && n > 0 ? String(v === 'oz' ? Math.round(n / ML_PER_OZ * 2) / 2 : Math.round(n * ML_PER_OZ)) : x; };
      const t = state.timers.eat;
      const memo = t && t.milkMemo ? Object.fromEntries(Object.entries(t.milkMemo).map(([k, x]) => [k, conv(x)])) : null;
      const timers = t ? { ...state.timers, eat: { ...t, milk: conv(t.milk), milkMemo: memo } } : state.timers;
      set({ unit: v, timers });
    },
    openGraphs: () => upd({ view: 'graphs', selectedDay: null }),
    openGrowth: () => upd({ view: 'growth', selectedDay: null }),
    closeGrowth: () => upd({ view: 'graphs', selectedDay: null }),
    openSummary: () => upd({ view: 'summary', selectedDay: null }),
    openAllergy: () => upd({ view: 'allergy', selectedDay: null }),
    sumDays: (v) => upd({ sumDays: +v }),
    copySummary: () => copy(summaryText(), L().smCopied),
    growthTab: (v) => upd({ growthTab: v }),
    closeGraphs: () => upd({ view: 'home', selectedDay: null }),
    metric: (v) => upd({ metric: v }),
    selectDay: (v) => upd({ selectedDay: +v }),
    closeDay: () => upd({ selectedDay: null }),
    archiveFilter: (v) => upd({ archiveFilter: v }),
    archiveSort: () => upd({ archiveSort: state.archiveSort === 'desc' ? 'asc' : 'desc' }),
    removeArchive: (id) => set({ archive: state.archive.filter(l => l.id !== id) })
  };

  // ----- ingredient lines of a solid-food meal
  const ingList = (scope) => (scope === 'edit' ? state.editDraft.items : state.timers.eat.items) || emptyItems();
  const setIngList = (scope, list) => {
    if (scope === 'edit') state.editDraft = { ...state.editDraft, items: list };
    else { state.timers = { ...state.timers, eat: { ...state.timers.eat, items: list } }; save(); }
  };
  const cleanItems = (list) => (list || []).map(it => ({ name: (it.name || '').trim(), qty: (it.qty || '').trim() }))
    .filter(it => it.name).map(it => (it.qty ? it : { name: it.name }));
  // the last 3 different meals (same foods in the same order = same meal)
  const recentSolidMeals = () => {
    const seen = new Set(), out = [];
    for (const e of sortDesc(state.archive.filter(x => x.solid && x.items && x.items.length))) {
      const key = e.items.map(i => norm(i.name)).join('|');
      if (seen.has(key)) continue;
      seen.add(key); out.push({ items: e.items, label: e.items.map(i => i.name).join(', ') });
      if (out.length === 3) break;
    }
    return out;
  };
  // foods matching what is typed: built-in list plus foods already entered; starting matches first
  const foodMatches = (q) => {
    const n = norm(q.trim());
    if (!n) return [];
    const byKey = new Map();
    state.archive.filter(e => e.solid).forEach(e => (e.items || []).forEach(i => byKey.set(norm(i.name), i.name)));
    FOODS.forEach(f => { const name = fr() ? f[0] : f[1]; if (!byKey.has(norm(name))) byKey.set(norm(name), name); });
    const keys = [...byKey.keys()].filter(k => k !== n);
    return [...keys.filter(k => k.startsWith(n)), ...keys.filter(k => !k.startsWith(n) && k.includes(n))].slice(0, 6).map(k => byKey.get(k));
  };
  // breastfeed in the edit window: an amount not typed by hand is computed again from the rule when the length,
  // the start or the side changes (the choice made in the window "Last breastfeed…" only counts for its own side)
  const draftAutoMilk = (d) => {
    if (!d || d.type !== 'eat' || !d.breast || d.solid || !d.autoMilk || !d.side) return null;
    const start = new Date(d.dt).getTime();
    if (isNaN(start)) return null;
    const gap = breastGap(start, d.side, d.id) || (d.side === d.origSide && d.milkGap && d.milkGap !== 'none' ? d.milkGap : null);
    return gap ? breastMl(gap, Math.round(draftSecs(d)), d.side) : null;
  };
  const refreshDraftMilk = (root) => {
    const d = state.editDraft, m = draftAutoMilk(d);
    if (m == null) return;
    d.milk = String(m); d.unit = 'ml';
    if (!root) return;
    const el = root.querySelector('[data-i="editMilk"]'); if (el) el.value = d.milk;
    root.querySelectorAll('.milk-row .pick.unit').forEach(b => b.classList.toggle('on-unit', b.dataset.v === 'ml'));
  };
  const anyIng = (list) => (list || []).some(it => (it.name || '').trim());
  // when the setting is on, the end time follows start + duration while the user types
  const followEnd = (root) => {
    const d = state.editDraft, start = new Date(d.dt).getTime();
    if (isNaN(start) || !hasDuration(d.type) || !state.durLink) return;
    d.endDt = toLocalInput(start + draftSecs(d) * 1000);
    const el = root.querySelector('[data-i="editEndDt"]'); if (el) el.value = d.endDt;
  };
  const setIngField = (el, field, v) => {
    const scope = el.dataset.scope, idx = +el.dataset.idx;
    setIngList(scope, ingList(scope).map((it, i) => (i === idx ? { ...it, [field]: v } : it)));
  };
  const INPUTS = {
    importText: (v) => { state.importText = v; checkImport(); },
    ing_name: (v, root, el) => {
      setIngField(el, 'name', v);
      const alg = root.querySelector(`#inga_${el.dataset.scope}_${el.dataset.idx}`); if (alg) alg.innerHTML = ingAlgHtml(el.dataset.scope, v);
      const box = el.parentElement.querySelector('.ing-sugg'), m = foodMatches(v);
      box.innerHTML = m.map(name => `<button type="button" ${attr('pickIng', `${el.dataset.scope}|${el.dataset.idx}|${name}`)}>${esc(name)}</button>`).join('');
      box.hidden = !m.length;
      if (el.dataset.scope === 'new') {
        const r = root.querySelector('.recent'); if (r) r.classList.toggle('min', anyIng(state.timers.eat.items) && !state.solidRecentOpen);
        const lbl = root.querySelector('.tpanel.volume .tp-lbl'); if (lbl) lbl.innerHTML = volumeTitle(state.timers.eat);
      }
    },
    ing_qty: (v, root, el) => setIngField(el, 'qty', v),
    reactNote: (v) => { if (state.editDraft) patchDraft({ reactionNote: v }); },
    setSearch: (v) => upd({ setQuery: v }),
    prof_name: (v) => { if (state.profileForm) state.profileForm.name = v; },
    prof_birth: (v) => { if (state.profileForm) state.profileForm.birth = v; },
    obs_med: (v, root, el) => {
      const sc = el.dataset.scope; patchObs(sc, { med: v });
      const box = el.parentElement.querySelector('.ing-sugg'), m = medMatches(v);
      box.innerHTML = m.map(name => `<button type="button" ${attr('pickMed', `${sc}|${name}`)}>${esc(name)}</button>`).join('');
      box.hidden = !m.length;
      if (sc === 'new') {   // no redraw while typing: refresh the last dose, the warning and the button
        const info = root.querySelector('#medinfo_new'), btn = root.querySelector('[data-a="saveObsForm"]');
        if (info) info.innerHTML = medInfoHtml(v);
        if (btn) btn.textContent = paraWarn(v) ? L().saveAnyway : L().save;
      }
    },
    obs_medQty: (v, root, el) => patchObs(el.dataset.scope, { medQty: v }),
    obs_temp: (v, root, el) => patchObs(el.dataset.scope, { temp: v }),
    obs_wt: (v, root, el) => patchObs(el.dataset.scope, { wt: v }),
    obs_len: (v, root, el) => patchObs(el.dataset.scope, { len: v }),
    obs_hc: (v, root, el) => patchObs(el.dataset.scope, { hc: v }),
    // typed volume: no redraw (a redraw would recreate the field and send the cursor back to the start);
    // only the panel title and the highlighted preset are refreshed
    milk: (v, root) => {
      const t = state.timers.eat;
      if (!t) return;
      state.timers = { ...state.timers, eat: t.breast && t.side ? { ...t, vol: { ...(t.vol || {}), [t.side]: v } } : { ...t, milk: v, milkAuto: false } };
      const nt = state.timers.eat;
      if (sideTimer(nt)) root.querySelectorAll(`[data-lvol="${nt.side}"]`).forEach(el => { el.textContent = lineVolText(nt, lineOf(nt, nt.side)); });
      const lbl = root.querySelector('.tpanel.volume .tp-lbl');
      if (lbl) lbl.innerHTML = volumeTitle(state.timers.eat);
      const n = parseFloat(v);
      root.querySelectorAll('.presets button').forEach(b => b.classList.toggle('on', parseFloat(b.dataset.v) === n));
    },
    // volume typed in the window of one breast side (empty = the amount from the rule)
    lineVol: (v, root) => {
      const pe = state.posEdit, t = state.timers.eat;
      if (!pe || !pe.side || !t) return;
      state.timers = { ...state.timers, eat: { ...t, vol: { ...(t.vol || {}), [pe.side]: v } } };
      save();
      const nt = state.timers.eat, ln = lineOf(nt, pe.side);
      if (ln) root.querySelectorAll(`[data-lvol="${pe.side}"]`).forEach(el => { el.textContent = lineVolText(nt, ln); });
    },
    anomalyNote: (v) => { state.anomalyNote = v; },
    editDt: (v, root) => { patchDraft({ dt: v }); followEnd(root); refreshDraftMilk(root); },
    editEndDt: (v, root) => {
      patchDraft({ endDt: v });
      const d = state.editDraft, s = new Date(d.dt).getTime(), e = new Date(v).getTime();
      if (isNaN(s) || isNaN(e)) return;
      const dur = Math.max(0, Math.round((e - s) / 1000));
      Object.assign(d, durParts(dur));
      ['durH', 'durM', 'durS'].forEach(k => { const el = root.querySelector(`[data-i="edit_${k}"]`); if (el) el.value = d[k]; });
      refreshDraftMilk(root);
    },
    editMilk: (v) => patchDraft({ milk: v, autoMilk: false }),   // typed by hand: no longer computed
    // positions of an entry in the edit window: the total follows, without redrawing (keeps the keyboard open)
    seqM: (v, root, el) => { const d = state.editDraft; d.seq = d.seq.map((p, i) => (i === +el.dataset.idx ? { ...p, m: v } : p)); },
    seqP: (v, root, el) => {
      const d = state.editDraft; d.seq = d.seq.map((p, i) => (i === +el.dataset.idx ? { ...p, p: v === 'E' ? 'E' : 'D' } : p));
      const t = root.querySelector('[data-seqtotal]'); if (t) t.textContent = draftTotalText(d);
    },
    seqMin: (v, root, el) => {
      const d = state.editDraft, n = parseFloat(String(v).replace(',', '.'));
      d.seq = d.seq.map((p, i) => (i === +el.dataset.idx ? { ...p, s: Math.max(0, Math.round((isNaN(n) ? 0 : n) * 60)) } : p));
      const t = root.querySelector('[data-seqtotal]'); if (t) t.textContent = draftTotalText(d);
      followEnd(root);
    }
  };
  // numbers typed in Settings: saved without re-rendering so the keyboard stays open
  Object.keys(NUM_FIELDS).forEach(k => {
    INPUTS['num_' + k] = (v) => { const n = parseInt(v, 10), f = NUM_FIELDS[k]; if (n >= f.min && n <= f.max) { state[k] = n; save(); } };
  });
  Object.keys(TIME_FIELDS).forEach(k => {
    INPUTS['time_' + k] = (v) => { const t = /^(\d{1,2}):(\d{2})$/.exec(v); if (t) { state[k] = +t[1] * 60 + +t[2]; save(); } };
  });
  ['durH', 'durM', 'durS'].forEach(k => {
    INPUTS['edit_' + k] = (v, root) => { patchDraft({ [k]: v }); followEnd(root); refreshDraftMilk(root); };
  });

  // ---------- "best time" bars on the home screen (sleep and feed) ----------
  // The cursor follows the time since the end of the last sleep / feed. Four zones: grey (too early), green
  // (best time), orange (getting late), red (past the limit); the bar ends a bit after the limit.
  // Sleep only: if the last sleep lasted SHORT_NAP_MIN minutes or less, every milestone is SHORT_NAP_CUT min earlier.
  const GAUGES = {
    nap: { type: 'sleep', on: 'useNap', keys: ['napMin', 'napMax', 'napLimit'], emoji: '😴', title: 'napTitle', none: 'napNone', busy: 'napSleeping', since: 'napAwake' },
    feed: { type: 'eat', on: 'useFeedBar', keys: ['feedMin', 'feedMax', 'feedLimit'], emoji: '🍼', title: 'feedBarTitle', none: 'feedNone', busy: 'feedEating', since: 'feedSince' }
  };
  const lastEntry = (type) => state.archive.reduce((best, e) => (e.type === type && !e.solid && (!best || entryEnd(e) > entryEnd(best)) ? e : best), null);
  // milestones (minutes) of a bar; lastDurSec = duration of the previous sleep (null if none)
  const gaugeCfg = (kind, lastDurSec, morning) => {
    const g = GAUGES[kind];
    let [min, max, limit] = g.keys.map(k => state[k]);
    max = Math.max(min, max); limit = Math.max(max, limit);
    const extra = kind === 'nap' && morning ? state.napMorning : 0;   // after the night sleep
    min += extra; max += extra; limit += extra;
    const shortened = kind === 'nap' && lastDurSec != null && lastDurSec <= SHORT_NAP_MIN * 60;
    if (shortened) { min = Math.max(1, min - SHORT_NAP_CUT); max = Math.max(min, max - SHORT_NAP_CUT); limit = Math.max(max, limit - SHORT_NAP_CUT); }
    return { min, max, limit, shortened, total: limit + Math.max(10, Math.round(limit * 0.25)) };
  };
  // the last sleep for the sleep bar: baby is awake since the end of its last line asleep; the time asleep of
  // its series (sleeps following each other, 5 min or less apart) decides the short-nap rule
  const napInfo = () => {
    let e = null, end = null;
    state.archive.forEach(x => { if (x.type !== 'sleep') return; const t = lastAsleepEnd(x); if (t != null && (end == null || t > end)) { e = x; end = t; } });
    if (!e) return null;
    let secs = sleepSecs(e), st = e.timestamp;
    const seen = new Set([e.id]);
    for (let k = 0; k < 60; k++) {
      const prev = state.archive.find(x => (x.type === 'sleep' || x.type === 'fall') && !seen.has(x.id) && x.timestamp < st && Math.abs(st - entryEnd(x)) <= SERIES_GAP_MS);
      if (!prev) break;
      seen.add(prev.id); st = prev.timestamp; secs += sleepSecs(prev);
    }
    return { e, end, secs };
  };
  const gaugeStatus = (kind) => {
    const g = GAUGES[kind], nap = kind === 'nap' ? napInfo() : null, last = kind === 'nap' ? nap && nap.e : lastEntry(g.type);
    const c = gaugeCfg(kind, kind === 'nap' ? (nap ? nap.secs : null) : (last ? last.duration || 0 : null), kind === 'nap' && isMorningWake(last));
    if (isStarted(g.type)) return { c, busy: true };
    if (!last) return { c, none: true };
    const mins = Math.max(0, (Date.now() - (nap ? nap.end : entryEnd(last))) / 60000);
    return { c, shortened: c.shortened, mins, pct: Math.min(100, (mins / c.total) * 100), zone: mins < c.min ? 'early' : mins < c.max ? 'ideal' : mins < c.limit ? 'late' : 'over' };
  };
  const gaugeDur = (m) => (m < 60 ? `${Math.floor(m)} min` : `${Math.floor(m / 60)}h${pad(Math.floor(m % 60))}`);
  const gaugeTexts = (kind, st) => {
    const l = L(), g = GAUGES[kind];
    if (st.busy) return { zone: 'busy', status: l[g.busy], since: '', note: '', noteCls: '' };
    if (st.none) return { zone: 'none', status: l[g.none], since: '', note: '', noteCls: '' };
    const t = { zone: st.zone, status: { early: l.napEarly, ideal: l.napIdeal, late: l.napLate, over: l.napOver }[st.zone], since: l[g.since](gaugeDur(st.mins)), note: st.shortened ? l.napShortened(SHORT_NAP_CUT) : '', noteCls: '' };
    if (kind === 'feed' && state.useRgo) {                 // reflux: stay upright until the milestone, then tummy time is fine
      const ok = st.mins >= RGO_MIN;
      Object.assign(t, { note: ok ? l.rgoOk : l.rgoHold, noteCls: ok ? 'rgo-ok' : 'rgo-hold' });
    }
    return t;
  };
  const gaugeHtml = (kind) => {
    const g = GAUGES[kind];
    if (!state[g.on]) return '';
    const l = L(), st = gaugeStatus(kind), c = st.c, t = gaugeTexts(kind, st);
    const pc = (m) => `${(m / c.total) * 100}%`;
    const zones = [['early', c.min], ['ideal', c.max - c.min], ['late', c.limit - c.max], ['over', c.total - c.limit]]
      .map(([z, m]) => `<i class="z-${z}" style="width:${pc(m)}"></i>`).join('');
    const rgo = kind === 'feed' && state.useRgo;
    const ticks = [c.min, c.max, c.limit].map(m => `<span style="left:${pc(m)}">${gaugeDur(m)}</span>`).join('') + (rgo ? `<span class="rgo" style="left:${pc(RGO_MIN)}">${gaugeDur(RGO_MIN)}</span>` : '');
    return `<div class="gauge" data-kind="${kind}">
      <div class="gauge-top"><span class="gauge-title">${g.emoji} ${l[g.title]}</span><span class="gauge-status zone-${t.zone}">${esc(t.status)}</span></div>
      <div class="gauge-bar"><div class="gauge-track">${zones}</div>${rgo ? `<i class="gauge-rgo" style="left:${pc(RGO_MIN)}"></i>` : ''}<b class="gauge-cursor" style="left:${st.pct == null ? 0 : st.pct}%"${st.pct == null ? ' hidden' : ''}></b></div>
      <div class="gauge-ticks">${ticks}</div>
      <div class="gauge-foot"><span class="gauge-since">${esc(t.since)}</span><span class="gauge-note ${t.noteCls}">${esc(t.note)}</span></div>
    </div>`;
  };
  // both bars share one card; tapping it opens the day's plan
  const gaugesHtml = () => {
    const kinds = Object.keys(GAUGES).filter(k => state[GAUGES[k].on]);
    if (!kinds.length) return '';
    const l = L();
    const summary = kinds.map(k => { const t = gaugeTexts(k, gaugeStatus(k)); return [l[GAUGES[k].title], t.status, t.since, k === 'nap' ? t.note && l.napShortenedWhy(SHORT_NAP_MIN) : t.note].filter(Boolean).join(' · '); });
    return `<div class="gauges" role="button" tabindex="0" ${attr('openPlan')} aria-label="${esc([l.planTitle, ...summary].join(' — '))}">${kinds.map(gaugeHtml).join('')}<span class="gauges-go" aria-hidden="true">›</span></div>`;
  };
  // refresh cursors and texts every second without redrawing the screen
  const updateGauges = () => {
    root.querySelectorAll('.gauge').forEach(el => {
      const kind = el.dataset.kind, st = gaugeStatus(kind), t = gaugeTexts(kind, st), cur = el.querySelector('.gauge-cursor');
      cur.hidden = st.pct == null;
      if (st.pct != null) cur.style.left = st.pct + '%';
      const setText = (sel, v) => { const n = el.querySelector(sel); if (n.textContent !== v) n.textContent = v; };
      el.querySelector('.gauge-status').className = 'gauge-status zone-' + t.zone;
      setText('.gauge-status', t.status); setText('.gauge-since', t.since); setText('.gauge-note', t.note);
      el.querySelector('.gauge-note').className = 'gauge-note ' + t.noteCls;
    });
  };

  // ---------- the day's plan ("frise") ----------
  // Actual sleeps and feeds of the day plus planned ones. A planned sleep / feed is placed in the middle of the
  // green zone after the previous one; its length is the average of past ones starting around the same time of day.
  // Nothing planned overlaps the evening routine or the night sleep; a feed planned during a sleep moves to just
  // after it; no feed is planned from the "last feed outside the routine" time on.
  const PLAN_PX_PER_MIN = 1.5;
  const PLAN_FALLBACK_MIN = { sleep: 60, eat: 20 };   // used when there is no history yet
  const minutesOfDay = (ts) => { const d = new Date(ts); return d.getHours() * 60 + d.getMinutes(); };
  const avgDuration = (type, at) => {
    const since = Date.now() - 14 * DAY;
    // night sleeps (4 h and more) and empty entries do not count
    const len = (e) => (type === 'sleep' ? sleepSecs(e) : e.duration || 0);   // a sleep: its time asleep
    const all = state.archive.filter(e => e.type === type && !e.solid && e.timestamp >= since && len(e) >= 60 && (type !== 'sleep' || len(e) < 4 * 3600));
    const m = minutesOfDay(at);
    const near = all.filter(e => { const d = Math.abs(minutesOfDay(e.timestamp) - m); return Math.min(d, 1440 - d) <= 60; });
    const pool = near.length ? near : all;
    return (pool.length ? pool.reduce((a, e) => a + len(e), 0) / pool.length : PLAN_FALLBACK_MIN[type] * 60) * 1000;
  };
  const planModel = () => {
    const now = Date.now(), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const day0 = t0.getTime(), at = (m) => day0 + m * 60000;
    const routineTs = at(state.routineAt), nightTs = Math.max(at(state.nightAt), routineTs + 15 * 60000), cutTs = at(state.feedCutoff);
    // actual entries (a resumed entry is replaced by its running timer)
    const running = ['sleep', 'eat'].map(type => state.timers[type]).filter(t => t && t.startedAt);
    const items = [];
    state.archive
      .filter(e => (e.type === 'sleep' || e.type === 'eat') && !e.solid && entryEnd(e) > day0 && e.timestamp < day0 + DAY && !running.some(t => t.resumedId === e.id))
      .forEach(e => {
        if (phasedEntry(e)) sleepSegs(e).forEach(x => items.push({ type: 'sleep', fall: x.p === 'E', start: x.start, end: x.end, pred: false, e: { mode: x.m } }));
        else items.push({ type: e.type, start: e.timestamp, end: entryEnd(e), pred: false, e });
      });
    const runVol = (t) => { if (!sideTimer(t)) return { milk: t.milk, unit: state.unit }; const ln = lineOf(t, t.side), h = handVol(t, t.side), m = lineAutoMl(t, ln); return h ? { milk: h, unit: state.unit } : { milk: m == null ? '' : String(m), unit: 'ml' }; };
    running.forEach(t => {
      if (t.type !== 'sleep') return items.push({ type: t.type, start: t.startedAt, end: now, pred: false, e: { breast: t.breast, side: t.side, ...runVol(t), mode: t.mode } });
      let acc = t.startedAt;
      const ls = timerSeq(t).length ? timerSeq(t) : [{ m: t.mode, s: 0, p: t.phase || 'D' }];
      ls.forEach((x, i) => { const a = acc; acc += x.s * 1000; items.push({ type: 'sleep', fall: x.p === 'E', start: a, end: i === ls.length - 1 ? now : acc, pred: false, e: { mode: x.m } }); });
    });
    // falling asleep: shown in grey in the sleep column, but baby is awake (it is not a sleep)
    state.archive.filter(e => e.type === 'fall' && entryEnd(e) > day0 && e.timestamp < day0 + DAY && !(state.timers.fall && state.timers.fall.resumedId === e.id)).forEach(e => items.push({ type: 'sleep', fall: true, start: e.timestamp, end: entryEnd(e), pred: false, e }));
    if (state.timers.fall && state.timers.fall.startedAt) items.push({ type: 'sleep', fall: true, start: state.timers.fall.startedAt, end: now, pred: false, e: {} });
    // the frise starts when the night sleep ended (else at the first entry of the day, else now)
    const night = state.archive.filter(e => e.type === 'sleep' && e.timestamp < day0 + 6 * 3600000 && entryEnd(e) > day0).sort((a, b) => entryEnd(b) - entryEnd(a))[0];
    let origin = night ? entryEnd(night) : Math.min(now, ...items.filter(i => i.start >= day0).map(i => i.start));
    origin = Math.min(origin, routineTs - 3600000);
    const hour = 3600000, axisStart = Math.floor(origin / hour) * hour, axisEnd = Math.ceil((nightTs + hour) / hour) * hour;
    // ---- planned sleeps (only if the sleep bar is on)
    const planned = [];
    const lastOf = (type) => {
      const t = state.timers[type];
      if (t && t.startedAt) return { end: Math.max(now, t.startedAt + avgDuration(type, t.startedAt)), dur: null, from: t.startedAt };
      if (type === 'sleep') { const n = napInfo(); return n ? { end: n.end, dur: n.secs, morning: isMorningWake(n.e) } : null; }
      const l = lastEntry(type); return l ? { end: entryEnd(l), dur: l.duration || 0 } : null;
    };
    const mid = (c) => ((c.min + c.max) / 2) * 60000;
    const naps = [];
    if (state.useNap) {
      let b = lastOf('sleep');
      if (b) {
        let durSec = b.dur != null ? b.dur : (b.end - b.from) / 1000;
        if (b.from != null && b.end > now) naps.push({ type: 'sleep', start: now, end: b.end, pred: true, rest: true });   // rest of the sleep in progress
        for (let i = 0; i < 6; i++) {
          const start = Math.max(b.end + mid(gaugeCfg('nap', durSec, !!b.morning)), now), end = start + avgDuration('sleep', start);
          if (end > routineTs) break;                       // overlaps the routine / night sleep: not shown
          naps.push({ type: 'sleep', start, end, pred: true });
          b = { end }; durSec = (end - start) / 1000;
        }
      }
    }
    planned.push(...naps);
    // ---- planned feeds (only if the feed bar is on)
    if (state.useFeedBar) {
      let b = lastOf('eat');
      if (b) {
        if (b.from != null && b.end > now) planned.push({ type: 'eat', start: now, end: b.end, pred: true, rest: true });
        const sleeps = [...items.filter(i => i.type === 'sleep' && !i.fall && i.end > now), ...naps].map(i => ({ start: i.start, end: Math.max(i.end, now) }));
        for (let i = 0; i < 10; i++) {
          let start = Math.max(b.end + mid(gaugeCfg('feed', null)), now), end;
          for (let k = 0; k < 10; k++) {                    // a feed planned during a sleep moves to just after it
            end = start + avgDuration('eat', start);
            const hit = sleeps.find(z => z.start < end && z.end > start);
            if (!hit) break;
            start = hit.end;
          }
          if (start >= cutTs || end > routineTs) break;     // the routine includes the feed
          planned.push({ type: 'eat', start, end, pred: true });
          b = { end };
        }
      }
    }
    const all = [...items, ...planned].filter(i => i.end > axisStart && i.start < axisEnd);
    return { now, axisStart, axisEnd, routineTs, nightTs, items: all };
  };
  const planHtml = () => {
    const l = L(), m = planModel(), px = PLAN_PX_PER_MIN;
    const y = (ts) => ((ts - m.axisStart) / 60000) * px;
    const hours = [];
    for (let t = m.axisStart; t <= m.axisEnd; t += 3600000) hours.push(t);
    const axis = hours.map(t => `<span style="top:${y(t)}px">${pad(new Date(t).getHours())}:00</span>`).join('');
    const lines = hours.map(t => `<i class="plan-hl" style="top:${y(t)}px"></i>`).join('');
    const range = (a, b) => `${clockTime(a)}–${clockTime(b)}`;
    const span = (cls, from, to, label) => `<div class="plan-span ${cls}" style="top:${y(from)}px;height:${y(to) - y(from)}px"><b>${label}</b></div>`;
    const spans = span('routine', m.routineTs, m.nightTs, `🛁 ${l.planRoutine} · ${range(m.routineTs, m.nightTs)}`) + span('night', m.nightTs, m.axisEnd, `🌙 ${l.planNight} · ${l.planFrom(clockTime(m.nightTs))}`);
    const label = (i) => {
      const e = i.e, th = i.type === 'sleep' ? '🌙' : '🍼';
      if (i.fall) return `😪 ${l.fallTitle}`;
      if (i.type === 'sleep') return `${th} ${e && e.mode ? sleepModeLabel(e.mode) : l.planSleep}`;
      if (e && e.breast) return `🤱 ${sideLabel(e.side) || l.breastfeeding}${e.milk ? ` · ${e.milk} ${e.unit || 'ml'}` : ''}`;
      return `${th} ${e && e.milk ? `${e.milk} ${e.unit || 'ml'}` : l.planEat}`;
    };
    const block = (i) => {
      const start = Math.max(i.start, m.axisStart), top = y(start), h = Math.max(26, y(Math.min(i.end, m.axisEnd)) - top);
      const r = range(i.start, i.end), tall = h >= 42;
      return `<div class="plan-blk ${i.type}${i.fall ? ' fall' : ''}${i.pred ? ' pred' : ''}" style="top:${top}px;height:${h}px" title="${esc(label(i) + ' · ' + r)}">${tall ? `<b>${esc(label(i))}</b><span>${r}${i.pred ? ' · ' + l.planPred : ''}</span>` : `<span>${label(i).split(' ')[0]} ${r}${i.pred ? ' · ' + l.planPred : ''}</span>`}</div>`;
    };
    const col = (type) => m.items.filter(i => i.type === type).map(block).join('');
    const nowLine = m.now >= m.axisStart && m.now <= m.axisEnd ? `<div class="plan-now" style="top:${y(m.now)}px"><span>${clockTime(m.now)}</span></div>` : '';
    return `<div class="full graphs"><div class="full-in">
      ${pageBar(l.planTitle, '', 'plan')}
      <div class="plan-legend"><span><i class="lg-sleep"></i>${l.planSleep}</span><span><i class="lg-eat"></i>${l.planEat}</span><span><i class="lg-pred"></i>${l.planPredLegend}</span></div>
      <div class="plan-heads"><span></span><span>🌙 ${l.planSleep}</span><span>🍼 ${l.planEat}</span></div>
      <div class="plan" style="height:${y(m.axisEnd)}px">
        <div class="plan-axis">${axis}</div>
        <div class="plan-area">${lines}${spans}<div class="plan-cols"><div class="plan-col">${col('sleep')}</div><div class="plan-col">${col('eat')}</div></div>${nowLine}</div>
      </div>
    </div></div>`;
  };

  // ---------- views ----------
  const attr = (a, v) => `data-a="${a}"${v !== undefined ? ` data-v="${esc(v)}"` : ''}`;
  const themeVars = (t) => `--c:${t.c};--ink-on:${t.ink};--tx:${t.tx || t.c};--shadow:${t.shadow || t.c}`;

  const rowsFor = (type) => sortDesc(state.logs.filter(l => inGroup(l, type)));

  const rowHtml = (type, e) => {
    const l = L(), th = THEME[type], end = timeOf(entryEnd(e));
    let main, line = '', big = false, anom = '';
    let seqLine = '';
    if (e.type === 'fall') {
      main = durLabel(e.duration); line = `${timeOf(e.timestamp)} → ${end}`; big = true;
      anom = `<span class="pill-mode fall">😪 ${esc(l.fallTitle)}</span>`;
      if (seqOf(e).length) seqLine = seqShort(e);
    } else if (type === 'sleep') {
      main = durLabel(sleepSecs(e)); line = `${timeOf(e.timestamp)} → ${end}`; big = true;
      if (e.mode && sleepModeOf(e.mode)) anom = `<span class="pill-mode">${sleepModeOf(e.mode).emoji} ${esc(sleepModeLabel(e.mode))}</span>`;
      if (hasSeq(e) || phasedEntry(e)) seqLine = seqShort(e);
    }
    else if (type === 'eat' && e.solid) {
      main = `🥄 ${l.solid}`; line = `${timeOf(e.timestamp)} · ${solidNames(e)}`; big = true;
      const fl = firstsLabel(e);
      if (fl) anom = `<span class="pill-first">✨ ${esc(l.algFirstRow(fl))}</span>`;
      if (reactKeys(e).length) anom += `<span class="pill-anom">⚠ ${esc(l.reactRow(reactionLabel(e)))}</span>`;
    }
    else if (type === 'eat') {
      main = e.breast ? `🤱 ${e.milk ? `${e.milk} ${e.unit || 'ml'}` : (sideLabel(e.side) || l.breastfeeding)}` : (e.milk ? `${e.milk} ${e.unit || 'ml'}` : durLabel(e.duration));
      line = `${timeOf(e.timestamp)} → ${end} · ${durLabel(e.duration)}${e.breast && e.milk && e.side ? ' · ' + sideLabel(e.side) : ''}`; big = true;
    } else if (type === 'poop') {
      main = timeOf(e.timestamp); line = `${DIAPER_EMOJI[dKind(e)]} ${diaperDesc(e)}`;
      if (e.anomaly) anom = `<span class="pill-anom">⚠ ${esc(anomalyLabelFor(e))}</span>`;
    } else { main = timeOf(e.timestamp); line = `${obsEmoji(e.obs)} ${obsLine(e)}`; }
    const resume = canResume(e) ? `<button class="resume-btn" ${attr('resume', e.id)}>${l.resume}</button>` : '';
    return `<div class="row" data-swipe="${esc(e.id)}">
      <div class="row-bin">🗑</div>
      <div class="row-body">
        <div class="row-text">
          <span class="row-main${big ? ' big' : ''}">${esc(main)}</span>
          <span class="row-line">${esc(line)}</span>
          <span class="row-meta"><span class="row-date">${esc(dateOf(e.timestamp))}</span>${anom}</span>
          ${seqLine ? `<span class="row-seq">${esc(seqLine)}</span>` : ''}
        </div>
        <div class="row-side"><button class="edit-btn" aria-label="Edit" ${attr('edit', e.id)}>✎</button>${resume}</div>
      </div></div>`;
  };

  const fallSub = () => `😪 ${L().fallRunning} · ${clockLabel(elapsedMs(state.timers.fall))}`;
  const cdSub = (a) => `⏳ ${L().cdSub} ${clockLabel(countdownLeft(a) || 0)}`;
  const cardHtml = (type) => {
    const l = L(), th = THEME[type], rows = rowsFor(type), open = !!state.expanded[type] && rows.length > 0;
    const a = state.timers[type];
    const started = isStarted(type);
    const cfg = {
      sleep: { title: l.sleeping, empty: l.noSleep, copy: l.copySleep, act: state.timers.fall ? 'openFall' : 'openSleep', arrow: '›' },
      eat: { title: l.eating, empty: l.noEat, copy: l.copyEat, act: 'openEat', arrow: '›' },
      poop: { title: l.pooping, empty: l.noPoop, copy: l.copyPoop, act: 'logPoop', arrow: '+', sub: l.tapPoop },
      obs: { title: l.obs, empty: l.noObs, copy: l.copyObs, act: 'logObs', arrow: '+', sub: l.obsSub }
    }[type];
    const cd = type === 'sleep' ? countdownLeft(a) : null;
    const sub = cfg.sub || (type === 'sleep' && state.timers.fall ? fallSub() : started ? runningSub(a) : cd != null ? cdSub(a) : l.tapStart);
    const more = rows.length - 1;
    const foot = open ? l.less : more > 0 ? l.more(more) : l.actions;
    const footAria = open ? l.less : (more === 0 ? l.showActions : l.showMore(more));
    return `<div class="card${open ? ' wide' : ''}" style="${themeVars(th)}">
      <button class="card-main" ${attr(cfg.act)}>
        <span class="card-top"><span class="card-dot">${th.emoji}</span><span class="card-title">${esc(cfg.title)}</span><span class="card-arrow">${cfg.arrow}</span></span>
        <span class="card-sub" data-live="${type}">${esc(sub)}</span>
      </button>
      ${rows.length === 0 ? `<div class="empty">${cfg.empty}</div>` : ''}
      ${(open ? rows : rows.slice(0, 1)).map(e => rowHtml(type, e)).join('')}
      ${open ? `<div class="card-actions"><button ${attr('copyType', type)}>${cfg.copy}</button><button class="clear" ${attr('clear', type)}>${l.clear}</button></div>` : ''}
      ${rows.length > 0 ? `<button class="card-foot${open ? ' open' : ''}" aria-expanded="${open}" aria-label="${esc(footAria)}" ${attr('toggleExpand', type)}><span>${esc(foot)}</span><span class="chev">▾</span></button>` : ''}
    </div>`;
  };

  // Flat icons built from the same palette as the stats bars: violet, orange, coral (and lilac).
  const svg = (inner) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${inner}</svg>`;
  const gearPath = (() => {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      [[i * 45 - 15, 7.2], [i * 45 - 10, 10], [i * 45 + 10, 10], [i * 45 + 15, 7.2]].forEach(([deg, r]) => {
        const t = (deg - 90) * Math.PI / 180;
        pts.push((12 + r * Math.cos(t)).toFixed(2) + ' ' + (12 + r * Math.sin(t)).toFixed(2));
      });
    }
    return 'M' + pts.join('L') + 'ZM15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0Z';
  })();
  const ICON = {
    // import: a tray with an arrow coming down into it
    import: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v11"/><path d="M7.5 9.5 12 14l4.5-4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
    // floppy disk: violet body, orange shutter, coral label
    save: svg(`<path d="M4 4a1 1 0 0 1 1-1h12l3.5 3.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" fill="${THEME.sleep.c}"/><rect x="7.5" y="3" width="7" height="5" rx="1" fill="${THEME.eat.c}"/><rect x="12.3" y="4" width="1.6" height="3" rx=".5" fill="#161320"/><rect x="7" y="13" width="10" height="8" rx="1.2" fill="${THEME.poop.c}"/>`),
    // gear: one 8-tooth outline with a hole, filled with a brushed-metal grey gradient
    gear: svg(`<defs><linearGradient id="metal" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e3e6eb"/><stop offset=".55" stop-color="#9aa1ac"/><stop offset="1" stop-color="#6b7280"/></linearGradient></defs><path fill="url(#metal)" fill-rule="evenodd" d="${gearPath}"/><circle cx="12" cy="12" r="3" fill="none" stroke="#5b616b" stroke-width=".8"/>`)
  };

  // ---- reminders: banners at the top of the home screen (only while the app is open) ----
  const VITD_WORDS = ['vitamine d', 'vitamin d', 'zymad', 'zyma d', 'adrigyl', 'uvesterol', 'sterogyl'];
  const isVitD = (name) => { const n = normTxt(name || ''); return VITD_WORDS.some(w => n.includes(w)); };
  // each reminder due now: { k, inst (the occurrence, for ×), icon, text, act }
  const remindList = () => {
    const l = L(), out = [], now = Date.now(), d = new Date();
    if (state.remVitD && d.getHours() * 60 + d.getMinutes() >= state.remVitDAt) {
      const t0 = new Date(); t0.setHours(0, 0, 0, 0);
      if (!medEntries().some(e => e.timestamp >= t0.getTime() && isVitD(e.med))) out.push({ k: 'vitd', inst: todayIso(), icon: '💊', text: l.remVitD, act: 'remVitDNote' });
    }
    if (state.remPara) {
      const p = paraCheck();
      if (p && now < p.next) out.push({ k: 'para', inst: p.last.id, icon: '🌡️', text: l.remPara(whenText(p.next)) });
    }
    if (state.remLate) {
      [['nap', 'remNap', '🌙'], ['feed', 'remFeed', '🍼']].forEach(([kind, key, icon]) => {
        const st = gaugeStatus(kind);
        if (st.busy || st.none || st.zone !== 'over') return;
        const inst = kind === 'nap' ? String(napInfo().end) : String(entryEnd(lastEntry('eat')));
        out.push({ k: kind, inst, icon, text: l[key](gaugeDur(st.mins), gaugeDur(st.c.limit)) });
      });
    }
    return out.filter(r => state.remHide[r.k] !== r.inst);
  };
  let remSig = '';
  const remindHtml = () => {
    const list = remindList(), l = L();
    remSig = list.map(r => r.k + r.inst).join('|');
    if (!list.length) return '';
    return `<div class="reminds">${list.map(r => `<div class="remind rem-${r.k}"><span class="rem-ic">${r.icon}</span><span class="rem-tx" data-rem="${r.k}">${esc(r.text)}</span>
      ${r.act ? `<button class="rem-go" ${attr(r.act)}>${esc(l.remNote)}</button>` : ''}<button class="rem-x" aria-label="${esc(l.remClose)}" ${attr('remHide', r.k)}>×</button></div>`).join('')}</div>`;
  };
  // every second: redraw the home screen when a reminder comes or goes, otherwise refresh its text
  const updateReminds = () => {
    if (state.view !== 'home' || overlayOpen() || state.tour) return;
    const list = remindList();
    if (list.map(r => r.k + r.inst).join('|') !== remSig) return render();
    list.forEach(r => { const el = root.querySelector(`[data-rem="${r.k}"]`); if (el && el.textContent !== r.text) el.textContent = r.text; });
  };
  const homeHtml = () => {
    const l = L();
    const counts = TYPES.map(t => `<span>${THEME[t].emoji} ${rowsFor(t).length}</span>`).join('');
    return `<div class="page"><div class="col">
      <div class="head">
        <div>
          <div class="title">Little Tracker</div>
          <button class="child-chip" aria-label="${esc(l.kidChip)}" ${attr('openChildren')}><span>${curKid().sex === 'f' ? '👧' : curKid().sex === 'm' ? '👦' : '👶'}</span><b>${esc(kidName(curKid()))}</b>${curKid().birth ? `<span class="age">· ${esc(ageLabel(curKid().birth))}</span>` : ''}${state.children.length > 1 ? '<span class="chev">▾</span>' : ''}</button>
          <div class="today">${esc(new Date().toLocaleDateString(locale(), { weekday: 'long', month: 'long', day: 'numeric' }))}</div>
          <div class="counts">${counts}</div>
        </div>
        <div class="head-tools">
          ${helpBtn('home', 'icon-btn')}
          <button class="icon-btn stats-btn" aria-label="${esc(l.trends)}" ${attr('openGraphs')}>
            <span style="height:9px;background:${THEME.sleep.c}"></span><span style="height:16px;background:${THEME.eat.c}"></span><span style="height:12px;background:${THEME.poop.c}"></span>
          </button>
          <button class="icon-btn" aria-label="${esc(l.archive)}" ${attr('openArchive')}>${ICON.save}</button>
          <button class="icon-btn" aria-label="${esc(l.settings)}" ${attr('openSettings')}>${ICON.gear}</button>
        </div>
      </div>
      ${remindHtml()}
      ${gaugesHtml()}
      <div class="grid${TYPES.some(t => state.expanded[t] && rowsFor(t).length) ? ' has-open' : ''}">${TYPES.map(cardHtml).join('')}</div>
      <div class="bottom">
        <button class="btn-ghost" ${attr('copyAll')}>${l.copyAll}</button>
        <button class="btn-danger-soft" ${attr('askDeleteAll')}>${l.deleteAll}</button>
      </div>
    </div></div>`;
  };

  const modal = (inner, cls) => `<div class="scrim"><div class="modal ${cls || ''}">${inner}</div></div>`;

  const fillHtml = () => {
    const a = state.fillPrompt && state.timers.eat;
    if (!a) return '';
    const l = L(), side = ((state.fillSide || a.side) === 'right' ? l.right : l.left).toLowerCase();
    return modal(`
      <div class="warn">🤱</div>
      <div class="modal-title">${esc(l.fillTitle(side))}</div>
      <div class="modal-body">${l.fillBody}</div>
      <div class="modal-btns stack">
        ${['lt2', 'mid', 'ge5'].map(g => `<button class="btn-solid" ${attr('pickFillGap', g)}>${l.fillGaps[g]}</button>`).join('')}
        <button class="btn-solid alt" ${attr('pickFillGap', 'none')}>${l.fillNone}</button>
      </div>`);
  };

  const resumeHtml = () => {
    const e = state.resumePrompt != null && state.logs.find(l => l.id === state.resumePrompt);
    if (!e) return '';
    const l = L(), end = entryEnd(e), gap = Math.max(0, Math.round((Date.now() - end) / 60000));
    const drops = resumeConflicts().map(t => `<div class="modal-body resume-drop">${esc(l.resumeDrop[t](clockTime(state.timers[t].startedAt)))}</div>`).join('');
    return modal(`
      <div class="warn">${e.type === 'fall' ? '😪' : '🌙'}</div>
      <div class="modal-title">${l.resumeTitle[e.type]}</div>
      <div class="modal-body">${esc(l.resumeStopped(clockTime(end), gap))}</div>
      ${drops}
      <div class="modal-btns stack">
        <button class="btn-solid" ${attr('resumeAdd')}>${esc(l.resumeAdd(gap))}</button>
        <button class="btn-solid alt" ${attr('resumeNoAdd')}>${l.resumeNoAdd}</button>
        <button class="btn-line" ${attr('cancelResume')}>${l.cancel}</button>
      </div>`);
  };

  const switchHtml = () => {
    if (state.switchPrompt == null) return '';
    const l = L(), type = state.switchPrompt, other = otherType(type);
    const nt = typeLabel(type).toLowerCase(), ct = typeLabel(other).toLowerCase();
    return modal(`
      <div class="warn">⚠️</div>
      <div class="modal-title">${l.switchTitle(ct)}</div>
      <div class="modal-body">${l.switchBody(nt)}</div>
      <div class="modal-btns stack">
        <button class="btn-solid" ${attr('stopOtherAndStart')}>${l.switchStop(ct, nt)}</button>
        <button class="btn-solid alt" ${attr('keepBoth')}>${l.keepBoth}</button>
        <button class="btn-line" ${attr('cancelSwitch')}>${l.cancel}</button>
      </div>`);
  };

  const sideHtml = () => {
    if (!state.sidePrompt) return '';
    const l = L();
    return modal(`
      <div class="warn">🤱</div>
      <div class="modal-title">${l.whichSide}</div>
      <div class="modal-body">${l.sideRequired}</div>
      <div class="sides big"><button class="pick side" ${attr('pickSide', 'left')}>◀ ${l.left}</button><button class="pick side" ${attr('pickSide', 'right')}>${l.right} ▶</button></div>
      <button class="cancel-wide" ${attr('cancelSidePrompt')}>${l.back}</button>`);
  };

  // one side of the running breastfeed (tap on its time): start, length (finished side), volume, delete
  const breastLineHtml = (pe, a) => {
    if (!sideTimer(a)) return '';
    const lines = breastLines(a), ln = lines.find(x => x.k === pe.side);
    if (!ln) return '';
    const l = L(), cur = ln.k === a.side, oz = state.unit === 'oz';
    const bumps = (fn) => `<div class="dur-bumps">${[-5, -1, 1, 5].map(v => `<button ${attr(fn, v)}>${v > 0 ? '+' : '−'}${Math.abs(v)} min</button>`).join('')}</div>`;
    const head = `<div class="modal-title">${l.bLineTitle}</div>
      <div class="modal-body pos-edit"><span>${esc(sideName(ln.k))}</span><b>${esc(clockTime(ln.at))}</b><span${cur ? ' data-live="bmin"' : ''}>${Math.floor(ln.s / 60)} min</span><span data-lvol="${ln.k}"${cur ? ' data-live="bvol"' : ''}>${esc(lineVolText(a, ln))}</span></div>`;
    if (pe.del) return modal(`${head}
      <div class="modal-body">${l.bDelTitle}</div>
      <div class="modal-btns stack">
        <button class="btn-solid" ${attr('posDel', 'give')}>${l.bDelOther}</button>
        <button class="btn-solid alt" ${attr('posDel', 'total')}>${l.posDelTotal}</button>
        <button class="btn-line" ${attr('posDelBack')}>${l.back}</button>
      </div>`, 'm370');
    return modal(`${head}
      <div class="fl">${l.startAdjust}</div>${bumps('posBump')}
      <div class="fl">${l.posDur}</div>${bumps('posDur')}
      <div class="fl">${l.bVolume}</div>
      <div class="line-vol"><div class="milk-main"><input type="number" inputmode="decimal" id="linevol" data-i="lineVol" value="${esc(lineVolValue(a, ln))}" placeholder="0"><span class="unit-tag">${state.unit}</span></div>
      <div class="mbumps two">${(oz ? [-0.5, 0.5] : [-20, 20]).map(v => `<button ${attr('lineVolBump', v)}>${v > 0 ? '+' : '−'}${Math.abs(v)}</button>`).join('')}</div></div>
      ${lines.length > 1 ? `<button class="pos-del" ${attr('posDelAsk')}>${l.bDelete}</button>` : ''}
      <button class="cancel-wide" ${attr('closePosEdit')}>${l.okBtn}</button>`, 'm370');
  };
  // start time of one position of the running sleep / falling asleep (tap on a time in the sequence)
  const posEditHtml = () => {
    const pe = state.posEdit, a = pe && state.timers[pe.type];
    if (!a || !a.startedAt || state.view !== pe.type) return '';
    if (pe.side) return breastLineHtml(pe, a);
    const seq = timerSeq(a), p = seq[pe.idx];
    if (!p) return '';
    const l = L(), m = sleepModeOf(p.m), mins = seqMins(seq), cur = pe.idx === seq.length - 1;
    const at = a.startedAt + seq.slice(0, pe.idx).reduce((t, q) => t + q.s, 0) * 1000;
    const bumps = (fn) => `<div class="dur-bumps">${[-5, -1, 1, 5].map(v => `<button ${attr(fn, v)}>${v > 0 ? '+' : '−'}${Math.abs(v)} min</button>`).join('')}</div>`;
    const head = `<div class="modal-title">${l.posTitle}</div>
      <div class="modal-body pos-edit"><span>${PHASE_PICTO[p.p || 'D']} ${m ? m.emoji : ''} ${esc(sleepModeLabel(p.m))}</span><b>${esc(clockTime(at))}</b><span>${mins[pe.idx].min} min</span></div>`;
    if (pe.del) return modal(`${head}
      <div class="modal-body">${l.posDelTitle}</div>
      <div class="modal-btns stack">
        ${pe.idx > 0 ? `<button class="btn-solid" ${attr('posDel', 'prev')}>${l.posDelPrev}</button>` : ''}
        ${!cur ? `<button class="btn-solid" ${attr('posDel', 'next')}>${l.posDelNext}</button>` : ''}
        <button class="btn-solid alt" ${attr('posDel', 'total')}>${l.posDelTotal}</button>
        <button class="btn-line" ${attr('posDelBack')}>${l.back}</button>
      </div>`, 'm370');
    return modal(`${head}
      <div class="fl">${l.sleepType}</div>
      <div class="mode-opts pos-modes">${SLEEP_PICK.map(x => `<button class="${p.m === x.key ? 'on' : ''}" ${attr('posType', x.key)}><span>${x.emoji}</span>${esc(fr() ? x.fr : x.en)}</button>`).join('')}</div>
      <div class="fl">${l.sleepState}</div>
      <div class="sl-toggle">${['D', 'E'].map(x => `<button class="${(p.p || 'D') === x ? 'on' : ''}" aria-pressed="${(p.p || 'D') === x}" ${attr('posPhase', x)}>${PHASE_PICTO[x]} ${l.phaseName[x]}</button>`).join('')}</div>
      <div class="fl">${l.startAdjust}</div>${bumps('posBump')}
      ${cur ? '' : `<div class="fl">${l.posDur}</div>${bumps('posDur')}`}
      ${seq.length > 1 ? `<button class="pos-del" ${attr('posDelAsk')}>${l.posDelete}</button>` : ''}
      <button class="cancel-wide" ${attr('closePosEdit')}>${l.okBtn}</button>`, 'm370');
  };

  const poopHtml = () => {
    if (!state.poopPicker) return '';
    const l = L();
    const sizes = POOP_SIZES.map((k, i) => [k, `${20 + i * 8}px`]);
    const kinds = [['color', l.anomColorBtn], ['blood', l.anomBloodBtn], ['other', l.anomOtherBtn]];
    return modal(`
      ${helpBtn('poop', 'corner')}<div class="modal-title">${l.diaperTitle}</div>
      <div class="hint">${l.diaperWhat}</div>
      <div class="dk-row${state.poopSel.kind ? ' has-sel' : ''}">${['pee', 'poop', 'both'].map(k => `<button class="dk-btn dk-${k}${state.poopSel.kind === k ? ' on' : ''}" aria-pressed="${state.poopSel.kind === k}" ${attr('poopKind', k)}><span>${DIAPER_EMOJI[k]}</span>${esc(l.diaperKind[k])}</button>`).join('')}</div>
      ${state.poopSel.kind && state.poopSel.kind !== 'pee' ? `<div class="modal-sub">${l.howBig}</div>
      <div class="sizes${state.poopSel.size ? ' has-sel' : ''}">${sizes.map(([k, fs]) => `<button class="size-btn${state.poopSel.size === k ? ' on' : ''}" aria-pressed="${state.poopSel.size === k}" ${attr('poopSize', k)}><span style="font-size:${fs}">💩</span><span>${l[k]}</span></button>`).join('')}</div>
      ${state.useCons ? `<div class="modal-sub">${l.consistency}</div>
      <div class="cons-row">${CONSISTENCIES.map(c => `<button class="cons-btn${state.poopSel.consistency === c.key ? ' on' : ''}" aria-pressed="${state.poopSel.consistency === c.key}" ${attr('poopCons', c.key)}><span>${c.emoji}</span>${esc(fr() ? c.fr : c.en)}</button>`).join('')}</div>` : ''}
      <button class="anom-row${state.anomalyOn ? ' on' : ''}" ${attr('toggleAnomaly')}><span class="check">${state.anomalyOn ? '✓' : ''}</span><span class="anom-label">${l.anomaly}</span></button>
      ${state.anomalyOn ? `<div class="anom-kinds"><div class="lbl">${l.anomalyKind}</div>
        <div class="btns">${kinds.map(([k, lb]) => `<button class="${state.anomalyKind === k ? 'on' : ''}" ${attr('anomalyKind', k)}>${lb}</button>`).join('')}</div>
        ${state.anomalyKind === 'other' ? `<input class="text-in" data-i="anomalyNote" id="anomalyNote" value="${esc(state.anomalyNote)}" placeholder="${esc(l.anomalyPlaceholder)}">` : ''}
      </div>` : ''}` : ''}
      <div class="modal-btns"><button class="btn-line" ${attr('cancelPoop')}>${l.cancel}</button><button class="btn-solid poop" ${attr('confirmPoop')}>${l.confirm}</button></div>`, 'm370');
  };

  const obsHtml = () => {
    if (!state.obsPicker) return '';
    const l = L();
    return `<div class="scrim sheet-wrap" data-a="cancelObs" data-self="1">
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(l.obsWhat)}">
        <div class="grabber"></div>${helpBtn('obs', 'corner')}
        <div class="modal-title">${l.obsWhat}</div>
        <div class="hint">${l.obsHint}</div>
        <div class="obs-die">${OBS_PICK.map(k => { const lm = k.key === 'med' ? medEntries()[0] : null; return `<button class="obs-item" ${attr('obsKind', k.key)}><span class="em">${k.emoji}</span><span class="lb">${esc(fr() ? k.fr : k.en)}${lm ? `<small class="obs-last">${esc(l.medLastAny(lm.med, agoText(Date.now() - lm.timestamp)))}</small>` : ''}</span></button>`; }).join('')}</div>
        <button class="rules-link vb-link" ${attr('openVaxBook')}>${l.vbOpen}</button>
        <button class="cancel-wide" ${attr('cancelObs')}>${l.cancel}</button>
      </div></div>`;
  };

  // the fields of a health kind (new-entry window and edit window)
  const obsFieldsHtml = (kind, src, sc) => {
    const l = L();
    if (kind === 'vaccine') {
      const vx = vaxOf(src.vax);
      if (!vx) {
        // under each vaccine, small: its first two brands and the ages of the doses
        const group = (g) => vaxGroup(g).map(v => `<button class="pick obs-opt" ${attr('obsVax', `${sc}|${v.key}`)}><span>💉</span><span class="vax-txt"><span>${esc(fr() ? v.fr : v.en)}</span><small class="vax-sub">${esc(v.brands.slice(0, 2).join(', '))} · ${esc(vaxWhen(v))}</small></span></button>`).join('');
        return `<div class="fl">${l.vaxPick}</div><div class="obs-grp">${l.vaxMust}</div><div class="pick-col">${group('must')}</div>
          <div class="obs-grp">${l.vaxRec}</div><div class="pick-col">${group('rec')}</div>
          <div class="obs-grp">${l.vaxOld}</div><div class="pick-col">${group('old')}</div>`;
      }
      return `<div class="fl">${l.vaxPick}</div><div class="vax-sel"><span class="vax-txt"><span>💉 ${esc(fr() ? vx.fr : vx.en)}</span><small class="vax-sub">${esc(vaxWhen(vx))}</small></span><button class="vax-change" ${attr('obsVax', `${sc}|`)}>${l.vaxChange}</button></div>
        <div class="fl">${l.vaxBrand}</div><div class="obs-chips">${vx.brands.map(b => `<button class="pick${src.vaxBrand === b ? ' on-obs' : ''}" aria-pressed="${src.vaxBrand === b}" ${attr('obsBrand', `${sc}|${b}`)}>${esc(b)}</button>`).join('')}</div>
        <div class="fl">${l.doseLbl}</div><div class="obs-chips">${DOSES.map(d => `<button class="pick${src.dose === d ? ' on-obs' : ''}" aria-pressed="${src.dose === d}" ${attr('obsDose', `${sc}|${d}`)}>${l.doseName[d]}</button>`).join('')}</div>`;
    }
    if (kind === 'med') {
      const rec = recentMeds();
      return `${rec.length ? `<div class="fl">${l.medRecent}</div><div class="recent-list">${rec.map((m, i) => `<button type="button" ${attr('useMed', `${sc}|${i}`)}>${esc(m.med)}${m.medQty ? ' · ' + esc(m.medQty) : ''}</button>`).join('')}</div>` : ''}
        <div class="fl">${l.medLbl}</div>
        <div class="ing-name"><input type="text" id="obsmed_${sc}" data-i="obs_med" data-scope="${sc}" value="${esc(src.med || '')}" placeholder="${esc(l.medPh)}" autocomplete="off" enterkeyhint="next"><div class="ing-sugg" hidden></div></div>
        ${sc === 'new' ? `<div class="med-info" id="medinfo_new">${medInfoHtml(src.med)}</div>` : ''}
        <div class="fl">${l.medQty}</div>
        <input type="text" class="ing-qty" id="obsqty_${sc}" data-i="obs_medQty" data-scope="${sc}" value="${esc(src.medQty || '')}" placeholder="${esc(l.medQtyPh)}" autocomplete="off" enterkeyhint="done">`;
    }
    if (kind === 'fever') return `<div class="fl">${l.tempLbl}</div>
      <div class="temp-row"><input type="text" inputmode="decimal" class="ing-qty" id="obstemp_${sc}" data-i="obs_temp" data-scope="${sc}" value="${esc(src.temp ? tempText(src.temp) : '')}" placeholder="${esc(l.tempPh)}" autocomplete="off" enterkeyhint="done"><span>°C</span></div>`;
    if (kind === 'measure') return `<div class="hint">${l.measHint}</div>` + MEAS.map(([k, lb, ph, u]) => `<div class="fl">${l[lb]}</div>
      <div class="temp-row"><input type="text" inputmode="decimal" class="ing-qty" id="obs${k}_${sc}" data-i="obs_${k}" data-scope="${sc}" value="${esc(src[k] ? tempText(src[k]) : '')}" placeholder="${esc(l[ph])}" autocomplete="off" enterkeyhint="${k === 'hc' ? 'done' : 'next'}"><span>${u}</span></div>`).join('');
    if (kind === 'vomit') return `<div class="fl">${l.howBig}</div>
      <div class="sizes vomit${src.size ? ' has-sel' : ''}">${VOMIT_SIZES.map((k, i) => `<button class="size-btn${src.size === k ? ' on' : ''}" aria-pressed="${src.size === k}" ${attr('obsSize', `${sc}|${k}`)}><span style="font-size:${20 + i * 9}px">🤮</span><span>${l[k]}</span></button>`).join('')}</div>`;
    return '';
  };
  const obsFormHtml = () => {
    const f = state.obsForm;
    if (!f) return '';
    const l = L(), k = obsKindOf(f.kind);
    return modal(`<div class="modal-title">${k ? k.emoji : ''} ${esc(obsLabel(f.kind))}</div>
      ${obsFieldsHtml(f.kind, f, 'new')}
      <div class="modal-btns"><button class="btn-line" ${attr('cancelObsForm')}>${l.cancel}</button><button class="btn-solid obs" ${attr('saveObsForm')}>${f.kind === 'med' && paraWarn(f.med) ? l.saveAnyway : l.save}</button></div>`, 'm370');
  };

  const deleteHtml = () => {
    const t = state.deleteTarget;
    if (t == null) return '';
    const l = L();
    return modal(`<div class="warn">⚠️</div>
      <div class="modal-title">${t === 'all' ? l.delAllTitle : l.clearTitle[t]}</div>
      <div class="modal-body">${t === 'all' ? l.delAllBody : l.clearBody}</div>
      <div class="modal-btns"><button class="btn-line" ${attr('cancelDelete')}>${l.cancel}</button><button class="btn-solid danger" ${attr('confirmDelete')}>${t === 'all' ? l.delAllCta : l.clearCta}</button></div>`);
  };

  const shareHtml = () => {
    if (!state.shareChoice) return '';
    const l = L();
    return modal(`
      <div class="modal-title">${l.shareTitle}</div>
      <div class="share-opts">
        <button class="share-opt" ${attr('copyRead')}><b>${l.shareRead}</b><span>${l.shareReadSub}</span></button>
        <button class="share-opt" ${attr('copyMove')}><b>${l.shareMove}</b><span>${l.shareMoveSub}</span></button>
        <button class="share-opt" ${attr('copySheet')}><b>${l.shareSheet}</b><span>${l.shareSheetSub}</span></button>
      </div>
      <button class="cancel-wide" ${attr('cancelShare')}>${l.cancel}</button>`, 'm370');
  };

  const importHtml = () => {
    if (!state.importOpen) return '';
    const l = L(), info = state.importInfo;
    return modal(`
      <div class="modal-title">${l.importTitle}</div>
      <div class="modal-body">${l.importHelp}</div>
      <textarea class="text-in imp-text" id="importText" data-i="importText" rows="5" placeholder="${esc(l.importPlaceholder)}">${esc(state.importText)}</textarea>
      ${navigator.clipboard && navigator.clipboard.readText ? `<button class="btn-line imp-paste" ${attr('pasteImport')}>📋 ${l.importPaste}</button>` : ''}
      <div class="imp-sum${info && info.bad ? ' bad' : ''}" aria-live="polite">${esc(info ? info.msg : '')}</div>
      <div class="modal-btns"><button class="btn-line" ${attr('cancelImport')}>${l.cancel}</button><button class="btn-solid imp-go" ${info && info.n ? '' : 'disabled'} ${attr('doImport')}>${l.importGo}</button></div>`, 'm370');
  };

  const editHtml = () => {
    const d = state.editDraft;
    if (!d) return '';
    const l = L(), hasDur = hasDuration(d.type) && !d.solid;
    const emoji = THEME[d.type].emoji;
    const num = (key, val) => `<input type="number" inputmode="numeric" min="0" data-i="edit_${key}" value="${esc(val)}" placeholder="0">`;
    let body = `<div class="edit-title">${emoji} ${l.edit} ${l.kind[d.type]}</div>
      <div class="fl">${l.dateTime}</div>
      <input class="dt-in" style="font-weight:600;font-size:16px;padding:13px 14px" type="datetime-local" data-i="editDt" value="${esc(d.dt)}">`;
    if (hasDur && d.seq) body += `
      <div class="fl">${l.endTime}</div>
      <input class="dt-in" type="datetime-local" data-i="editEndDt" value="${esc(d.endDt)}">
      <div class="fl">${l.sleepType}</div>
      <div class="seq-edit">${seqMins(d.seq).map((p, i) => { const ph = d.seq[i].p; return `<div class="seq-erow${ph ? ' ph' : ''}">
        ${ph ? `<select data-i="seqP" data-idx="${i}" aria-label="${esc(l.sleepState)} ${i + 1}">${['D', 'E'].map(x => `<option value="${x}"${x === ph ? ' selected' : ''}>${PHASE_PICTO[x]} ${esc(l.phaseName[x])}</option>`).join('')}</select>` : ''}
        <select data-i="seqM" data-idx="${i}" aria-label="${esc(l.sleepType)} ${i + 1}">${modeChoices(p.m).map(m => `<option value="${m.key}"${m.key === p.m ? ' selected' : ''}>${m.emoji} ${esc(fr() ? m.fr : m.en)}</option>`).join('')}</select>
        <input type="number" inputmode="numeric" min="0" id="seqmin_${i}" data-i="seqMin" data-idx="${i}" value="${p.min}"><span>min</span></div>`; }).join('')}
        <div class="seq-total" data-seqtotal>${esc(draftTotalText(d))}</div></div>`;
    else if (hasDur) body += `
      <div class="fl">${l.endTime}</div>
      <input class="dt-in" type="datetime-local" data-i="editEndDt" value="${esc(d.endDt)}">
      <div class="fl">${l.duration}</div>
      <div class="dur-row">${num('durH', d.durH)}<span>h</span>${num('durM', d.durM)}<span>min</span>${num('durS', d.durS)}<span>s</span></div>
      <div class="dur-bumps">${[-5, -1, 1, 5].map(v => `<button ${attr('editDur', v)}>${v > 0 ? '+' : '−'}${Math.abs(v)} min</button>`).join('')}</div>`;
    if (d.type === 'poop') body += `<div class="fl">${l.diaperType}</div><div class="pick-row">${['pee', 'poop', 'both'].map(k => `<button class="pick${d.diaper === k ? ' on-poop' : ''}" ${attr('editDiaper', k)}>${DIAPER_EMOJI[k]} ${esc(l.diaperKind[k])}</button>`).join('')}</div>`;
    if (d.type === 'poop' && d.diaper !== 'pee') body += `<div class="fl">${l.size}</div><div class="pick-row">${POOP_SIZES.map(s => `<button class="pick${d.size === s ? ' on-poop' : ''}" ${attr('editSize', s)}>${l[s]}</button>`).join('')}</div>
      ${state.useCons ? `<div class="fl">${l.consistency}</div><div class="pick-row">${CONSISTENCIES.map(c => `<button class="pick${d.consistency === c.key ? ' on-poop' : ''}" ${attr('editCons', c.key)}>${c.emoji} ${esc(fr() ? c.fr : c.en)}</button>`).join('')}</div>` : ''}`;
    if ((d.type === 'sleep' || d.type === 'fall') && !d.seq) body += `<div class="fl">${l.sleepType}</div><div class="mode-opts">${modeChoices(d.mode).map(m => `<button class="${d.mode === m.key ? 'on' : ''}" ${attr('editMode', d.mode === m.key ? '' : m.key)}><span>${m.emoji}</span>${esc(fr() ? m.fr : m.en)}</button>`).join('')}</div>`;
    if (d.type === 'obs') body += `<div class="fl">${l.obsKind}</div><div class="pick-col">${OBS_KINDS.filter(k => !k.old || k.key === d.obs).map(k => `<button class="pick obs-opt${d.obs === k.key ? ' on-obs' : ''}" ${attr('editObs', k.key)}><span>${k.emoji}</span><span>${esc(fr() ? k.fr : k.en)}</span></button>`).join('')}</div>`;
    if (d.type === 'obs') body += obsFieldsHtml(d.obs, d, 'edit');
    if (d.type === 'eat' && d.solid) {
      const rs = d.reaction || [];
      body += `<div class="fl">${l.ingredients}</div>${ingEditor('edit', d.items || emptyItems())}
        <div class="fl">${l.reactLbl}</div>
        <div class="react-btns">${REACTIONS.map(([k, f, en]) => `<button type="button" class="${rs.includes(k) ? 'on' : ''}" aria-pressed="${rs.includes(k)}" ${attr('toggleReact', k)}>${esc(fr() ? f : en)}</button>`).join('')}</div>
        ${rs.includes('other') ? `<input class="text-in react-note" data-i="reactNote" id="reactNote" value="${esc(d.reactionNote || '')}" placeholder="${esc(l.reactNotePh)}" maxlength="100">` : ''}`;
    }
    else if (d.type === 'eat') body += `<div class="fl">${d.breast ? l.breastVolume : l.milkLabel}</div>
      <div class="milk-row"><input type="number" inputmode="decimal" data-i="editMilk" value="${esc(d.milk)}" placeholder="0">
      <button class="pick unit${d.unit === 'ml' ? ' on-unit' : ''}" ${attr('editUnit', 'ml')}>ml</button><button class="pick unit${d.unit === 'oz' ? ' on-unit' : ''}" ${attr('editUnit', 'oz')}>oz</button></div>`;
    if (d.type === 'eat' && d.breast) body += `<div class="fl">${l.whichSide}</div>
      <div class="pick-row"><button class="pick side${d.side === 'left' ? ' on-eat' : ''}" ${attr('editSide', 'left')}>◀ ${l.left}</button><button class="pick side${d.side === 'right' ? ' on-eat' : ''}" ${attr('editSide', 'right')}>${l.right} ▶</button></div>`;
    body += `<div class="modal-btns"><button class="btn-line" ${attr('cancelEdit')}>${l.cancel}</button><button class="btn-solid" ${attr('saveEdit')}>${l.save}</button></div>`;
    return modal(body, 'm370');
  };

  // the feed panel title is the volume itself (value + unit), not the word "Volume"
  const volumeTitle = (a) => a.solid
    ? `🥄 <span>${anyIng(a.items) ? L().ingCount(cleanItems(a.items).length) : L().solid}</span>`
    : a.breast
    ? `🤱 <span>${sideLabel(a.side) || L().whichSide}${curVolText(a) ? ` · ${esc(curVolText(a))}` : ''}</span>`
    : `🍼 <span class="vol-val">${esc(a.milk || '0')} ${state.unit}</span>`;
  // ingredient lines (a name with suggestions below it, an optional amount) and the "+" button
  const ingEditor = (scope, items) => `<div class="ing-list">${items.map((it, i) => `<div class="ing-row">
      <div class="ing-name"><input type="text" id="ingn_${scope}_${i}" data-i="ing_name" data-scope="${scope}" data-idx="${i}" value="${esc(it.name || '')}" placeholder="${esc(L().ingPh(i + 1))}" autocomplete="off" enterkeyhint="next"><div class="ing-sugg" hidden></div></div>
      <input type="text" class="ing-qty" id="ingq_${scope}_${i}" data-i="ing_qty" data-scope="${scope}" data-idx="${i}" value="${esc(it.qty || '')}" placeholder="${esc(L().qtyPh)}" autocomplete="off" enterkeyhint="next">
    </div><div class="ing-alg" id="inga_${scope}_${i}">${ingAlgHtml(scope, it.name)}</div>`).join('')}</div>
    <button type="button" class="ing-add" ${attr('addIng', scope)}>${L().addIng}</button>`;
  const recentHtml = (items) => {
    const meals = recentSolidMeals();
    if (!meals.length) return '';
    return `<div class="recent${anyIng(items) && !state.solidRecentOpen ? ' min' : ''}"><button type="button" class="recent-head" ${attr('toggleRecent')}><span>🕘 ${L().recentMeals}</span><i>▾</i></button>
      <div class="recent-list">${meals.map((m, i) => `<button type="button" ${attr('useRecent', i)}>${esc(m.label)}</button>`).join('')}</div></div>`;
  };
  // position buttons, then (once started) the sequence: a small list that scrolls, showing the last 3
  const positionsHtml = (a) => {
    // once started, the 5 positions sit on one compact line to leave room for the sequence
    const opts = `<div class="mode-opts${a.startedAt ? ' row5' : ''}">${SLEEP_MODES.map(m => `<button class="${a.mode === m.key ? 'on' : ''}" ${attr('sleepMode', m.key)}><span>${m.emoji}</span>${esc(fr() ? m.fr : m.en)}</button>`).join('')}</div>`;
    if (!a.startedAt || !a.mode) return opts;
    const seq = timerSeq(a), mins = seqMins(seq), undo = !!a.canUndo && seq.length > 1;
    let acc = 0;
    const rows = seq.map((p, i) => {
      const at = a.startedAt + acc * 1000, m = sleepModeOf(p.m), cur = i === seq.length - 1;
      acc += p.s;
      const btn = cur && undo ? `<button class="seq-undo" aria-label="${esc(L().undoChange)}" title="${esc(L().undoChange)}" ${attr('undoPosition')}>↩</button>` : '<span></span>';
      return `<div class="seq-row${cur ? ' cur' : ''}"><span>${m ? m.emoji : ''} ${esc(sleepModeLabel(p.m))}</span><button class="seq-time" aria-label="${esc(L().posTitle)} : ${esc(clockTime(at))}" ${attr('posEdit', i)}>${esc(clockTime(at))}</button><b${cur ? ' data-live="seqcur"' : ''}>${mins[i].min} min</b>${btn}</div>`;
    });
    // newest first in the page, shown upside down (column-reverse): the list opens on the last positions
    return `${opts}<div class="seq">${rows.reverse().join('')}</div>`;
  };
  // the sides of a running breastfeed: one line per side (time, length, volume), the current one last
  const breastRowsHtml = (a) => {
    const lines = breastLines(a), undo = !!a.canUndo && lines.length > 1;
    const rows = lines.map(ln => {
      const cur = ln.k === a.side;
      const btn = cur && undo ? `<button class="seq-undo" aria-label="${esc(L().undoChange)}" title="${esc(L().undoChange)}" ${attr('undoPosition')}>↩</button>` : '<span></span>';
      return `<div class="seq-row${cur ? ' cur' : ''}"><span>${esc(sideName(ln.k))}</span><button class="seq-time" aria-label="${esc(L().bLineTitle)} : ${esc(clockTime(ln.at))}" ${attr('posEdit', ln.k)}>${esc(clockTime(ln.at))}</button><b${cur ? ' data-live="bmin"' : ''}>${Math.floor(ln.s / 60)} min</b><b data-lvol="${ln.k}"${cur ? ' data-live="bvol"' : ''}>${esc(lineVolText(a, ln))}</b>${btn}</div>`;
    });
    return `<div class="seq bseq">${rows.reverse().join('')}</div>`;
  };
  const seqCurLabel = (a) => { const m = seqMins(timerSeq(a)); return m.length ? `${m[m.length - 1].min} min` : ''; };
  // falling-asleep page (after "Woke up"): its timer, its start, the positions and two ways out
  const fallHtml = () => {
    const a = state.timers.fall;
    if (!a) return '';
    const l = L(), cur = sleepModeOf(a.mode);
    const title = cur ? `${cur.emoji} <span>${esc(fr() ? cur.fr : cur.en)}</span>` : `<span>${l.sleepNone}</span>`;
    const bumps = vals => vals.map(v => `<button ${attr('bumpStart', v)}>${v > 0 ? '+' : '−'}${Math.abs(v)}</button>`).join('');
    const panel = (key, kind, label, body) => {
      const open = openPanel() === key;
      return `<div class="tpanel ${kind}${open ? ' open' : ''}" data-panel="${key}">
        <button class="tp-head" aria-expanded="${open}" ${attr('panel', key)}><span class="tp-lbl">${label}</span><i class="tp-chev">▾</i></button>
        <div class="tp-body"><div class="tp-in">${body}</div></div></div>`;
    };
    return `<div class="full"><div class="full-in sleepc fallc" style="${themeVars(THEME.sleep)}">
      <div class="bar">
        <button class="back" ${attr('goHome')}>‹ ${l.menu}</button>
        <div class="mid"><span class="em">😪</span>${l.fallTitle}</div>
        <button class="discard" ${attr('cancelFall')}>${l.discard}</button>
      </div>
      <div class="timer-body roomy">
        <div class="t-top">
        <div class="status" style="font-size:14px">${l.recording}</div>
        <div class="clock" data-live="clock" style="font-size:76px">${clockLabel(curPosMs(a))}</div>
        <div class="from-time" data-live="from">${l.startedAt} ${esc(clockTime(curPosStart(a)))}</div>
        <div class="since" data-live="since">${esc(sinceStartLabel(a))}</div>
        ${seriesLabel(a) ? `<div class="since" data-live="series">${esc(seriesLabel(a))}</div>` : ''}
        </div>
        <div class="t-mid">${panel('start', 'start', `🕐 ${l.startAdjust}`, `<div class="tg-btns">${bumps([-5, -1, 1, 5])}</div><div class="tg-unit">min</div>`)}${panel('mode', 'volume', title, positionsHtml(a))}</div>
      </div>
      <div class="ctas stack"><button class="cta" ${attr('fallBack')}>🌙 ${l.fallBack}</button><button class="cta-ghost" ${attr('wakeFinal')}>☀️ ${l.wakeFinal}</button></div>
    </div></div>`;
  };
  // the lines of the running sleep: state, type, start (tap to change it), length; the last ones at the bottom
  const sleepRowsHtml = (a) => {
    if (!a.mode) return '';
    const seq = timerSeq(a), mins = seqMins(seq), undo = !!a.canUndo && seq.length > 1;
    let acc = 0;
    const rows = seq.map((p, i) => {
      const at = a.startedAt + acc * 1000, m = sleepModeOf(p.m), cur = i === seq.length - 1;
      acc += p.s;
      const btn = cur && undo ? `<button class="seq-undo" aria-label="${esc(L().undoChange)}" title="${esc(L().undoChange)}" ${attr('undoPosition')}>↩</button>` : '<span></span>';
      return `<div class="seq-row${cur ? ' cur' : ''}"><span>${PHASE_PICTO[p.p || 'D']} ${m ? m.emoji : ''} ${esc(sleepModeLabel(p.m))}</span><button class="seq-time" aria-label="${esc(L().posTitle)} : ${esc(clockTime(at))}" ${attr('posEdit', i)}>${esc(clockTime(at))}</button><b${cur ? ' data-live="seqcur"' : ''}>${mins[i].min} min</b>${btn}</div>`;
    });
    return `<div class="seq sl-seq">${rows.reverse().join('')}</div>`;
  };
  // sleep page: falling asleep and sleep on one page (state toggle), soft colours for a dark bedroom
  const sleepPageHtml = () => {
    const a = state.timers.sleep, l = L(), started = !!a.startedAt, cdLeft = countdownLeft(a), ph = a.phase || 'E';
    const ot = state.timers.eat;
    const otherChip = isStarted('eat') ? `<button class="other-chip dimmable" style="--oc:${THEME.eat.c}" ${attr('switchView', 'eat')}><span>${THEME.eat.emoji} ${l.feeding}${ot.running ? '' : ' ❚❚'}</span><b data-live="chip">${clockLabel(elapsedMs(ot))}</b><span>›</span></button>` : '';
    const status = cdLeft != null ? l.cdStatus : !started ? l.ready : l.phaseRun[ph];
    const opts = `<div class="mode-opts sl-modes">${SLEEP_PICK.map(m => `<button class="${a.mode === m.key ? 'on' : ''}" ${attr('sleepMode', m.key)}><span>${m.emoji}</span>${esc(fr() ? m.fr : m.en)}</button>`).join('')}</div>`;
    const toggle = `<div class="sl-toggle">${['D', 'E'].map(p => `<button class="${ph === p ? 'on' : ''}" aria-pressed="${ph === p}" ${attr('sleepPhase', p)}>${PHASE_PICTO[p]} ${l.phaseName[p]}</button>`).join('')}</div>`;
    const step = (v) => `<button class="sl-step${Math.abs(v) === 1 ? ' small' : ''}" aria-label="${esc(v < 0 ? l.startMinus(-v) : l.startPlus(v))}" ${attr('bumpStart', v)}>${v > 0 ? '+' : '−'}${Math.abs(v)}</button>`;
    const startRow = started ? `<div class="sl-start dimmable">${step(-1)}${step(-5)}<span class="from-time" data-live="from">${l.startedAt} ${esc(clockTime(curPosStart(a)))}</span>${step(5)}${step(1)}</div>` : '';
    const totals = started ? `<div class="since dimmable" data-live="dtotal">${esc(dTotalLabel(a))}</div>${seriesLabel(a) ? `<div class="since dimmable" data-live="series">${esc(seriesLabel(a))}</div>` : ''}` : '';
    let ctas;
    if (cdLeft != null) ctas = `<button class="cta" ${attr('startTimer')}>${l.startNow}</button><button class="cta-ghost" ${attr('cancelCountdown')}>${l.cancel}</button>`;
    else if (!started) {
      ctas = `<button class="cta" ${attr('startTimer')}>${l.start}</button>`;
      if (state.useCountdown) ctas += `<button class="cta-ghost" aria-label="${esc(l.cdAria(state.cdMinutes))}" ${attr('startCountdown')}>⏳ ${l.countdown} · ${state.cdMinutes} min</button>`;
    } else ctas = `<button class="cta" ${attr('stopTimer')}>${l.stop}</button>`;
    return `<div class="full"><div class="full-in sleepn">
      <div class="bar dimmable">
        <button class="back" ${attr('goHome')}>‹ ${l.menu}</button>
        <div class="mid"><span class="em">🌙</span>${l.sleepingNow}${helpBtn('sleep')}</div>
        <button class="discard" ${attr('cancelTimer')}>${l.discard}</button>
      </div>
      ${otherChip}
      <div class="timer-body sl-body">
        <div class="t-top">
          <div class="status dimmable">${status}</div>
          <div class="clock${cdLeft != null ? ' cd' : ''}" data-live="clock">${clockLabel(cdLeft != null ? cdLeft : started ? curPosMs(a) : 0)}</div>
          ${startRow}${totals}
        </div>
        <div class="t-mid dimmable">${opts}${toggle}${started ? sleepRowsHtml(a) : ''}</div>
      </div>
      <div class="ctas stack dimmable">${ctas}</div>
    </div></div>`;
  };
  const timerHtml = () => {
    const a = curT();
    if (!a) return '';
    if (a.type === 'sleep') return sleepPageHtml();
    const l = L(), isEat = a.type === 'eat', isSleep = a.type === 'sleep', th = THEME[a.type];
    const started = !!a.startedAt, running = !!a.running;
    const cdLeft = isSleep ? countdownLeft(a) : null;
    const solidMode = isEat && !!a.solid && !started;
    const status = solidMode ? l.solidTitle : cdLeft != null ? l.cdStatus : !started ? l.ready : running ? l.recording : l.paused;
    // shortcut to the other timer when both are running
    const other = otherType(a.type), ot = state.timers[other];
    const otherChip = isStarted(other)
      ? `<button class="other-chip dimmable" style="--oc:${THEME[other].c}" ${attr('switchView', other)}><span>${THEME[other].emoji} ${other === 'eat' ? l.feeding : l.sleepingNow}${ot.running ? '' : ' ❚❚'}</span><b data-live="chip">${clockLabel(elapsedMs(ot))}</b><span>›</span></button>`
      : '';
    const unit = state.unit, oz = unit === 'oz';
    const presetBtn = (v) => `<button class="${parseFloat(a.milk) === v ? 'on' : ''}" ${attr('presetMilk', v)}>${v}</button>`;
    const bumps = (fn, vals) => vals.map(v => `<button ${attr(fn, v)}>${v > 0 ? '+' : '−'}${Math.abs(v)}</button>`).join('');
    // Each group sits in a collapsible panel; only one is open at a time. The head button is the
    // toggle (bigger and centered while open) and the body grows/shrinks with a CSS transition.
    // before the timer starts the volume panel stays open and cannot be folded
    const panel = (key, kind, label, body) => {
      const locked = (key === 'volume' || key === 'mode') && !started;
      const open = locked || openPanel() === key;
      return `<div class="tpanel ${kind} dimmable${open ? ' open' : ''}${locked ? ' locked' : ''}" data-panel="${key}">
        <button class="tp-head" aria-expanded="${open}" ${locked ? 'tabindex="-1"' : attr('panel', key)}><span class="tp-lbl">${label}</span><i class="tp-chev">▾</i></button>
        <div class="tp-body"><div class="tp-in">${body}</div></div></div>`;
    };
    let mid = '', sinceHtml = '';
    if (started) {
      sinceHtml = `<div class="since dimmable" data-live="since">${esc(sinceStartLabel(a))}</div>`;
      if (isSleep && seriesLabel(a)) sinceHtml += `<div class="since dimmable" data-live="series">${esc(seriesLabel(a))}</div>`;
      if (!isSleep && !a.breast) mid += panel('timer', 'timer', `⏱ ${l.chronoAdjust}`, `<div class="tg-btns">${bumps('bumpTimer', [-5, -1, 1, 5])}</div><div class="tg-unit">min</div>`);
      mid += panel('start', 'start', `🕐 ${l.startAdjust}`, `<div class="tg-btns">${bumps('bumpStart', [-5, -1, 1, 5])}</div><div class="tg-unit">min</div>`);
    }
    if (isSleep) {
      // like the volume for feeds: open and locked before the start, then a panel titled with the choice
      const cur = sleepModeOf(a.mode);
      const title = cur ? `${cur.emoji} <span>${esc(fr() ? cur.fr : cur.en)}</span>` : `<span>${l.sleepNone}</span>`;
      mid += panel('mode', 'volume', title, positionsHtml(a));
    }
    if (isEat) {
      const breast = !!a.breast, solid = !!a.solid;
      let body = `<div class="modes${started ? '' : ' three'}"><button class="${breast || solid ? '' : 'on'}" ${attr('modeBottle')}>🍼 ${l.bottle}</button><button class="${breast ? 'on' : ''}" ${attr('modeBreast')}>🤱 ${l.breastfeeding}</button>${started ? '' : `<button class="${solid ? 'on' : ''}" ${attr('modeSolid')}>🥄 ${l.solid}</button>`}</div>`;
      const milkInput = `<div class="milk-main"><input type="number" inputmode="decimal" id="milk" data-i="milk" value="${esc(breast ? curVolValue(a) : a.milk || '')}" placeholder="0"><span class="unit-tag">${unit}</span></div>`;
      if (solid) body += `${recentHtml(a.items)}<div class="vol-lb">${l.ingredients}</div>${ingEditor('new', a.items || emptyItems())}`;
      else if (breast) body += `<div class="breast-q">${l.whichSide}</div>
        <div class="sides"><button class="pick side${a.side === 'left' ? ' on-eat' : ''}" ${attr('breastSide', 'left')}>◀ ${l.left}</button><button class="pick side${a.side === 'right' ? ' on-eat' : ''}" ${attr('breastSide', 'right')}>${l.right} ▶</button></div>
        ${sideTimer(a) ? breastRowsHtml(a) : ''}
        <div class="vol-lb">${l.breastVolume}</div>${milkInput}
        <div class="mbumps two">${bumps('bumpMilk', oz ? [-0.5, 0.5] : [-20, 20])}</div>`;
      else body += `${milkInput}
        <div class="vol-lb">${l.snack}</div>
        <div class="presets snack">${(oz ? [0.5, 1, 1.5, 2] : [20, 40, 60, 80]).map(presetBtn).join('')}</div>
        <div class="vol-lb">${l.fullBottle}</div>
        <div class="presets bottle">${(oz ? [3, 4, 5, 6, 7, 8] : [100, 120, 140, 160, 180, 200]).map(presetBtn).join('')}</div>
        <div class="mbumps">${bumps('bumpMilk', oz ? [-1, -0.5, 0.5, 1] : [-10, -5, 5, 10])}</div>`;
      mid += panel('volume', 'volume', volumeTitle(a), body);
      mid += `<button class="obs-quick dimmable" ${attr('logObs')}>🩺 ${l.obsQuick}</button>`;
      // solid food: the save button sits right under the note button, so the phone keyboard does not hide it
      if (solidMode) mid += `<button class="cta solid-save" ${attr('saveSolid')}>${l.solidSave}</button>`;
    }
    let ctas;
    if (cdLeft != null) ctas = `<button class="cta" ${attr('startTimer')}>${l.startNow}</button><button class="cta-ghost" ${attr('cancelCountdown')}>${l.cancel}</button>`;
    else if (solidMode) ctas = '';
    else if (!started) {
      ctas = `<button class="cta" ${attr('startTimer')}>${l.start}</button>`;
      if (isSleep) ctas += `<button class="cta-ghost" ${attr('startFall')}>😪 ${l.fallTitle}</button>`;
      if (isSleep && state.useCountdown) ctas += `<button class="cta-ghost" aria-label="${esc(l.cdAria(state.cdMinutes))}" ${attr('startCountdown')}>⏳ ${l.countdown} · ${state.cdMinutes} min</button>`;
    } else if (isSleep) ctas = `<button class="cta" ${attr('stopTimer')}>${l.stop}</button><button class="cta-ghost" ${attr('wake')}>☀️ ${l.wake}</button>`;
    else ctas = `<button class="cta" ${attr('stopTimer')}>${l.stop}</button><button class="cta-ghost" ${attr('togglePause')}>${running ? l.pause : l.resume}</button>`;
    return `<div class="full"><div class="full-in${isSleep ? ' sleepc' : ''}" style="${themeVars(th)}">
      <div class="bar dimmable">
        <button class="back" ${attr('goHome')}>‹ ${l.menu}</button>
        <div class="mid"><span class="em">${th.emoji}</span>${isEat ? l.feeding : l.sleepingNow}${isEat ? helpBtn(a.solid ? 'solid' : a.breast ? 'breast' : 'bottle') : ''}</div>
        <button class="discard" ${attr('cancelTimer')}>${l.discard}</button>
      </div>
      ${otherChip}
      <div class="timer-body${isSleep ? ' roomy' : ' eat'}">
        <div class="t-top">
        <div class="status dimmable" style="font-size:${isEat ? 12 : 14}px">${status}</div>
        <div class="clock${cdLeft != null ? ' cd' : ''}" data-live="clock" style="font-size:${isEat ? 58 : 76}px">${solidMode ? clockTime(Date.now()) : clockLabel(cdLeft != null ? cdLeft : isSleep && started ? curPosMs(a) : sideTimer(a) ? curLineMs(a) : elapsedMs())}</div>
        ${started ? `<div class="from-time dimmable"${isSleep ? ' data-live="from"' : ''}>${l.startedAt} ${esc(clockTime(isSleep ? curPosStart(a) : sideTimer(a) ? lineOf(a, a.side).at : a.startedAt))}</div>` : solidMode ? `<div class="since">${l.solidTimeHint}</div>` : ''}
        ${sinceHtml}
        </div>
        <div class="t-mid">${mid}</div>
      </div>
      ${ctas ? `<div class="ctas dimmable${isSleep ? ' stack' : started ? ' row eatc' : ''}" style="--shadow:${th.shadow}">${ctas}</div>` : ''}
    </div></div>`;
  };

  // ----- trends -----
  const windowStart3w = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - 20 * DAY; };

  const buildChart = () => {
    const m = state.metric, th = THEME[m], l = L();
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const todayStart = t0.getTime();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const start = todayStart - i * DAY;
      const items = state.archive.filter(e => e.type === m && e.timestamp >= start && e.timestamp < start + DAY);
      if (m === 'poop') { const pee = items.filter(hasPee).length, poo = items.filter(hasPoop).length; days.push({ start, val: pee + poo, pee, poo, isToday: i === 0, label: i === 0 ? l.today : new Date(start).toLocaleDateString(locale(), { weekday: 'short' }) }); continue; }
      const val = m === 'sleep' ? items.reduce((s, e) => s + sleepSecs(e), 0) / 3600
        : m === 'eat' ? items.reduce((s, e) => s + toMl(e.milk, e.unit), 0) : items.length;
      days.push({ start, val, isToday: i === 0, label: i === 0 ? l.today : new Date(start).toLocaleDateString(locale(), { weekday: 'short' }) });
    }
    const max = m === 'poop' ? Math.max(...days.map(d => Math.max(d.pee, d.poo)), 0) : Math.max(...days.map(d => d.val), 0), total = days.reduce((s, d) => s + d.val, 0);
    const pctOf = (v) => (max > 0 ? Math.max((v / max) * 100, v > 0 ? 5 : 0) : 0);
    const bars = days.map(d => {
      const disp = d.val > 0 ? (m === 'sleep' ? d.val.toFixed(1) : String(Math.round(d.val))) : '';
      const pct = max > 0 ? Math.max((d.val / max) * 100, d.val > 0 ? 5 : 0) : 0;
      return { ...d, disp, pct, bg: d.isToday ? th.c : th.dim, ...(m === 'poop' ? { peePct: pctOf(d.pee), pooPct: pctOf(d.poo), peeBg: d.isToday ? PEE_C : PEE_DIM } : {}) };
    });
    let heading, big, unit, sub;
    if (m === 'sleep') { heading = l.hSleep; big = total.toFixed(1); unit = 'h'; sub = l.avgSleep((total / 7).toFixed(1)); }
    else if (m === 'eat') {
      heading = l.hMilk; big = String(Math.round(total)); unit = 'ml';
      const feeds = state.archive.filter(e => e.type === 'eat' && !e.solid && e.timestamp >= days[0].start).length;
      sub = l.sumEat(feeds, Math.round(total / 7));
    } else {
      const pee = days.reduce((s, d) => s + d.pee, 0), poo = days.reduce((s, d) => s + d.poo, 0);
      heading = l.hPoop; big = String(state.archive.filter(e => e.type === 'poop' && e.timestamp >= days[0].start).length); unit = ''; sub = l.avgDiaper((pee / 7).toFixed(1), (poo / 7).toFixed(1));
    }
    return { bars, heading, big, unit, sub, empty: total === 0 };
  };

  const distSub = (days, peak) => `${L().last3w} · ${L().daysWithData(days)} · ${L().peakAt(peak)}`;
  const distHtml = (title, sub, legend, counts, grid) => {
    const max = Math.max(...counts, 1);
    const hours = counts.map((total, i) => {
      const segs = grid[i].segs.map(s => `<div style="width:100%;height:${(s.n / total) * 100}%;background:${s.bg}"></div>`).join('');
      return `<div class="hour${i % 6 === 0 ? ' tick' : ''}"><div class="hour-fill${total ? '' : ' none'}" style="height:${(total / max) * 100}%">${segs}</div></div>`;
    }).join('');
    const yAxis = [max, max / 2, 0].map((v, i) => `<span style="top:${i * 50}%">${Math.round(v * 10) / 10}${L().times}</span>`).join('');
    const ax = [0, 6, 12, 18, 24].map((h, i) => `<span style="text-align:${i === 0 ? 'left' : i === 4 ? 'right' : 'center'}">${h}h</span>`).join('');
    return `<div class="panel">
      <div class="ph">${title}</div><div class="psub">${sub}</div>
      <div class="legend">${legend.map(g => `<span><i style="background:${g.bg}"></i>${esc(g.label)}</span>`).join('')}</div>
      <div class="dist"><div class="yaxis">${yAxis}</div>
        <div class="plot">${[0, 25, 50, 75, 100].map(v => `<span class="gl" style="top:${v}%"></span>`).join('')}<div class="hours">${hours}</div></div></div>
      <div class="xaxis"><span class="sp"></span><div class="ax">${ax}</div></div></div>`;
  };

  const eatHoursHtml = () => {
    const l = L(), from = windowStart3w();
    const items = state.archive.filter(e => e.type === 'eat' && !e.solid && (e.trueStartedAt || e.timestamp) >= from);
    if (!items.length) return '';
    const grid = Array.from({ length: 24 }, () => ({ bottle: 0, breast: 0 }));
    items.forEach(e => { grid[new Date(e.trueStartedAt || e.timestamp).getHours()][e.breast ? 'breast' : 'bottle']++; });
    const colors = EAT_COLORS;
    const counts = grid.map(c => c.bottle + c.breast);
    const g = grid.map(c => ({ segs: ['bottle', 'breast'].filter(k => c[k] > 0).map(k => ({ n: c[k], bg: colors[k] })) }));
    const days = new Set(items.map(e => new Date(e.timestamp).toDateString())).size || 1;
    const peak = counts.indexOf(Math.max(...counts));
    return distHtml(l.eatDistTitle, distSub(days, peak),
      [{ label: l.bottle, bg: colors.bottle }, { label: l.breastfeeding, bg: colors.breast }], counts, g);
  };

  const poopHoursHtml = () => {
    const l = L(), from = windowStart3w();
    const items = state.archive.filter(e => e.type === 'poop' && hasPoop(e) && e.timestamp >= from);
    const sizes = [['small', '#f7d3bb'], ['medium', '#f0a07a'], ['large', THEME.poop.c], ['xl', '#b8532a']];
    const grid = Array.from({ length: 24 }, () => ({ small: 0, medium: 0, large: 0, xl: 0, unknown: 0 }));
    items.forEach(e => { const c = grid[new Date(e.timestamp).getHours()]; c[e.size && c[e.size] !== undefined ? e.size : 'unknown']++; });
    const counts = grid.map(c => c.small + c.medium + c.large + c.xl + c.unknown);
    const g = grid.map(c => ({ segs: [...sizes.filter(([k]) => c[k] > 0).map(([k, bg]) => ({ n: c[k], bg })), ...(c.unknown ? [{ n: c.unknown, bg: 'rgba(231,137,92,.3)' }] : [])] }));
    const days = new Set(items.map(e => new Date(e.timestamp).toDateString())).size || 1;
    const peak = counts.indexOf(Math.max(...counts, 1));
    const sub = !items.length ? l.noData : distSub(days, peak);
    const legend = sizes.filter(([k]) => grid.some(c => c[k] > 0)).map(([k, bg]) => ({ label: l[k], bg }));
    return distHtml(l.poopDistTitle, sub, legend, counts, g);
  };

  // Sleep: how often a sleep starts in each hour of the day (last 3 weeks)
  const sleepHoursHtml = () => {
    const l = L(), from = windowStart3w();
    const items = state.archive.filter(e => e.type === 'sleep' && e.timestamp >= from);
    if (!items.length) return '';
    const counts = new Array(24).fill(0);
    items.forEach(e => { counts[new Date(e.timestamp).getHours()]++; });
    const g = counts.map(n => ({ segs: n ? [{ n, bg: THEME.sleep.c }] : [] }));
    const days = new Set(items.map(e => new Date(e.timestamp).toDateString())).size || 1;
    const peak = counts.indexOf(Math.max(...counts));
    return distHtml(l.sleepFreqTitle, `${l.sleepFreqSub(items.length)} · ${l.daysWithData(days)} · ${l.peakAt(peak)}`,
      [{ label: l.sleepsStarted, bg: THEME.sleep.c }], counts, g);
  };

  // One dot per entry: x = start time of day, y = duration (sleep) or volume (feed).
  // Dots are translucent, so piles of dots show how often that time slot is used.
  const scatterHtml = (title, sub, legend, pts, yMax, yFmt) => {
    const yAxis = [yMax, yMax / 2, 0].map((v, i) => `<span style="top:${i * 50}%">${esc(yFmt(v))}</span>`).join('');
    const dots = pts.map(p => `<span class="dot" title="${esc(p.tip)}" style="left:${(p.min / 1440) * 100}%;bottom:${Math.min(p.val / yMax, 1) * 100}%;background:${p.bg};opacity:${p.op}"></span>`).join('');
    const vlines = [0, 25, 50, 75].map(v => `<span class="gx" style="left:${v}%"></span>`).join('');
    const ax = [0, 6, 12, 18, 24].map((h, i) => `<span style="text-align:${i === 0 ? 'left' : i === 4 ? 'right' : 'center'}">${h}h</span>`).join('');
    return `<div class="panel">
      <div class="ph">${title}</div><div class="psub">${sub}</div>
      <div class="legend">${legend.map(g => `<span><i style="background:${g.bg}"></i>${esc(g.label)}</span>`).join('')}</div>
      <div class="dist"><div class="yaxis">${yAxis}</div>
        <div class="plot">${[0, 50].map(v => `<span class="gl" style="top:${v}%"></span>`).join('')}${vlines}${dots}</div></div>
      <div class="xaxis"><span class="sp"></span><div class="ax">${ax}</div></div></div>`;
  };

  const sleepScatterHtml = () => {
    const l = L(), from = windowStart3w(), weekAgo = Date.now() - 7 * DAY;
    const items = state.archive.filter(e => e.type === 'sleep' && e.timestamp >= from);
    if (!items.length) return '';
    const maxH = Math.max(...items.map(e => sleepSecs(e) / 3600));
    const yMax = Math.max(2, Math.ceil(maxH / 2) * 2);
    const pts = items.map(e => {
      const d = new Date(e.timestamp), recent = e.timestamp >= weekAgo;
      return { min: d.getHours() * 60 + d.getMinutes(), val: sleepSecs(e) / 3600, bg: THEME.sleep.c, op: recent ? .8 : .35, tip: `${timeOf(e.timestamp)} · ${durLabel(sleepSecs(e))}` };
    });
    return scatterHtml(l.durTitle, l.durDesc,
      [{ label: l.last7, bg: THEME.sleep.c }, { label: l.earlier, bg: 'rgba(139,147,255,.35)' }],
      pts, yMax, (v) => `${Math.round(v * 10) / 10}h`);
  };

  const eatScatterHtml = () => {
    const l = L(), from = windowStart3w();
    const items = state.archive.filter(e => e.type === 'eat' && (!e.breast || toMl(e.milk, e.unit) > 0) && (e.trueStartedAt || e.timestamp) >= from);   // a breastfeed counts once its volume was typed
    if (!items.length) return '';
    const maxMl = Math.max(...items.map(e => toMl(e.milk, e.unit)));
    const yMax = Math.max(100, Math.ceil(maxMl / 50) * 50);
    const pts = items.map(e => {
      const ts = e.trueStartedAt || e.timestamp, d = new Date(ts), ml = toMl(e.milk, e.unit);
      return { min: d.getHours() * 60 + d.getMinutes(), val: ml, bg: e.breast ? EAT_COLORS.breast : EAT_COLORS.bottle, op: .75, tip: `${timeOf(ts)} · ${Math.round(ml)} ml` };
    });
    return scatterHtml(l.volTitle, l.volDesc,
      [{ label: l.bottle, bg: EAT_COLORS.bottle }, ...(items.some(e => e.breast) ? [{ label: l.breastfeeding, bg: EAT_COLORS.breast }] : [])],
      pts, yMax, (v) => `${Math.round(v)} ml`);
  };

  const dayHtml = () => {
    const m = state.metric, l = L(), s = state.selectedDay;
    const items = sortDesc(state.archive.filter(e => e.type === m && !e.solid && e.timestamp >= s && e.timestamp < s + DAY));
    const pos = (ts) => ((ts - s) / DAY) * 100;
    let total, strip = '', events;
    if (m === 'sleep') {
      const sec = items.reduce((a, e) => a + sleepSecs(e), 0);
      total = l.daySleep((sec / 3600).toFixed(1), items.length);
      // only the lines asleep are drawn
      strip = items.flatMap(e => sleepSegs(e).filter(x => x.p === 'D')).map(x => { const left = pos(x.start); return `<div style="position:absolute;top:15px;bottom:15px;left:${left}%;width:${Math.max(Math.min(((x.end - x.start) / DAY) * 100, 100 - left), 1)}%;background:${THEME.sleep.c};border-radius:6px;min-width:3px"></div>`; }).join('');
      events = items.map(e => [timeOf(e.timestamp), durLabel(sleepSecs(e))]);
    } else if (m === 'eat') {
      const ml = items.reduce((a, e) => a + toMl(e.milk, e.unit), 0), maxMl = Math.max(...items.map(e => toMl(e.milk, e.unit)), 1);
      total = l.dayEat(Math.round(ml), items.length);
      strip = items.map(e => { const v = toMl(e.milk, e.unit); return `<div style="position:absolute;bottom:0;left:${pos(e.timestamp)}%;width:7px;height:${Math.max(v / maxMl * 100, v > 0 ? 14 : 7)}%;background:${THEME.eat.c};border-radius:3px 3px 0 0;transform:translateX(-3.5px)"></div>`; }).join('');
      events = items.map(e => [timeOf(e.timestamp), (e.milk ? `${e.milk} ${e.unit || 'ml'} · ` : '') + durLabel(e.duration)]);
    } else {
      total = `${l.peeN(items.filter(hasPee).length)} · ${l.pooN(items.filter(hasPoop).length)}`;
      const dot = (e) => (dKind(e) === 'pee' ? PEE_C : dKind(e) === 'both' ? `linear-gradient(90deg, ${PEE_C} 50%, ${THEME.poop.c} 50%)` : THEME.poop.c);
      strip = items.map(e => `<div style="position:absolute;top:50%;left:${pos(e.timestamp)}%;width:14px;height:14px;border-radius:50%;background:${dot(e)};transform:translate(-50%,-50%);border:2px solid #1b1726"></div>`).join('');
      events = items.map(e => [timeOf(e.timestamp), `${DIAPER_EMOJI[dKind(e)]} ${diaperDesc(e)}`]);
    }
    const label = new Date(s).toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric' });
    return `<div class="panel plain">
      <div class="zoom-head"><button class="back7" ${attr('closeDay')}>‹ ${l.d7}</button><div class="dl"><b>${esc(label)}</b><span>${esc(total)}</span></div></div>
      ${items.length === 0 ? `<div class="no-data s">${l.noDay}</div>` : `
        <div class="day-strip"><div class="gv" style="left:25%"></div><div class="gv mid" style="left:50%"></div><div class="gv" style="left:75%"></div>${strip}</div>
        <div class="day-axis">${l.ax.map(a => `<span>${a}</span>`).join('')}</div>
        <div class="events">${events.map(([t, v]) => `<div class="ev"><b>${esc(t)}</b><span>${esc(v)}</span></div>`).join('')}</div>`}
    </div>`;
  };

  const allEntriesHtml = () => {
    if (!state.archive.length) return '';
    const l = L();
    const flt = state.archiveFilter, asc = state.archiveSort === 'asc';
    const count = (t) => (t === 'all' ? state.archive.length : state.archive.filter(e => inGroup(e, t)).length);
    const chips = [['all', l.all], ['sleep', l.mSleep], ['eat', l.mEat], ['poop', l.mPoop], ['obs', l.obs]].map(([t, label]) => {
      const th = THEME[t];
      const on = flt === t;
      return `<button class="fchip${on ? ' on' : ''}" ${attr('archiveFilter', t)} style="${on ? `background:${th ? th.c : '#f4f1f8'};color:${th ? th.ink : '#0f0d14'};border-color:transparent` : ''}">${th ? th.emoji + ' ' : ''}${esc(label)} <i>${count(t)}</i></button>`;
    }).join('');
    const sortLabel = asc ? l.oldestFirst : l.newestFirst;
    const list = sortDesc(state.archive.filter(e => flt === 'all' || inGroup(e, flt)));
    if (asc) list.reverse();
    const rows = list.map(e => {
      const icon = e.type === 'sleep' ? '🌙' : e.type === 'fall' ? '😪' : e.type === 'eat' ? (e.breast ? '🤱' : e.solid ? '🥄' : '🍼') : e.type === 'obs' ? obsEmoji(e.obs) : DIAPER_EMOJI[dKind(e)];
      let detail;
      if (e.type === 'sleep') detail = durLabel(sleepSecs(e)) + (hasSeq(e) || phasedEntry(e) ? ` · ${seqShort(e)}` : e.mode ? ` · ${sleepModeLabel(e.mode)}` : '');
      else if (e.type === 'fall') detail = `${l.fallTitle} · ${durLabel(e.duration)}${seqOf(e).length ? ` · ${seqShort(e)}` : ''}`;
      else if (e.type === 'eat' && e.solid) detail = solidNames(e) + (firstsLabel(e) ? ` • ✨ ${l.algFirstRow(firstsLabel(e))}` : '') + (reactKeys(e).length ? ` • ⚠ ${l.reactRow(reactionLabel(e))}` : '');
      else if (e.type === 'eat') detail = e.breast ? [sideLabel(e.side), e.milk ? `${e.milk}${e.unit || 'ml'}` : ''].filter(Boolean).join(' · ') : (e.milk ? `${e.milk}${e.unit || 'ml'}` : durLabel(e.duration));
      else if (e.type === 'obs') detail = obsLine(e);
      else detail = diaperDesc(e) + (e.anomaly ? ` • ${l.anomLabel} : ${anomalyLabelFor(e)}` : '');
      return `<div class="all-row"><span class="ic">${icon}</span><span class="tm">${esc(timeOf(e.timestamp))}</span><span class="dt">${esc(dateOf(e.timestamp))}</span><span class="dd">${esc(detail)}</span><button aria-label="Delete" ${attr('removeArchive', e.id)}>×</button></div>`;
    }).join('');
    return `<div class="panel plain">
      <div class="all-head"><div class="all-title">${l.allEntries}</div><button class="sort-btn" ${attr('archiveSort')}>${sortLabel}</button></div>
      <div class="fchips">${chips}</div>
      ${rows || `<div class="no-data s">${l.noEntryType}</div>`}</div>`;
  };

  const graphsHtml = () => {
    const l = L(), m = state.metric, th = THEME[m], c = buildChart();
    const tab = (k, label) => `<button ${attr('metric', k)} style="${m === k ? `background:${THEME[k].c};color:${THEME[k].ink}` : ''}">${THEME[k].emoji} ${label}</button>`;
    const zoom = state.selectedDay != null;
    const chart = c.empty ? `<div class="no-data">${l.no7}</div>` : `
      <div class="bars">${c.bars.map(b => `<div class="bar-col${b.val > 0 ? ' tap' : ''}" ${b.val > 0 ? attr('selectDay', b.start) : ''}>${m === 'poop'
        ? `<div class="bar-pair"><div class="bp"><span class="bar-val">${b.pee || ''}</span><div class="bar-fill" style="height:${b.peePct}%;background:${b.peeBg}"></div></div><div class="bp"><span class="bar-val">${b.poo || ''}</span><div class="bar-fill" style="height:${b.pooPct}%;background:${b.bg}"></div></div></div>`
        : `<span class="bar-val">${b.disp}</span><div class="bar-fill" style="height:${b.pct}%;background:${b.bg}"></div>`}</div>`).join('')}</div>
      <div class="bar-labels">${c.bars.map(b => `<span class="${b.isToday ? 'today' : ''}">${esc(b.label)}</span>`).join('')}</div>
      ${m === 'poop' ? `<div class="legend bar-legend"><span><i style="background:${PEE_C}"></i>💧 ${esc(l.peesLbl)}</span><span><i style="background:${THEME.poop.c}"></i>💩 ${esc(l.poosLbl)}</span></div>` : ''}
      <div class="tap-hint">${l.tapDay}</div>`;
    return `<div class="full graphs"><div class="full-in">
      <div class="bar"><button class="back" ${attr('closeGraphs')}>‹ ${l.back}</button><div class="mid">${l.trends}${helpBtn('graphs')}</div><span style="width:54px"></span></div>
      <div class="tabs">${tab('sleep', l.mSleep)}${tab('eat', l.mEat)}${tab('poop', l.mPoop)}</div>
      ${zoom ? '' : `<button class="rules-link gr-link" ${attr('openGrowth')}>${l.grOpen}</button><button class="rules-link gr-link" ${attr('openSummary')}>${l.smOpen}</button><button class="rules-link gr-link" ${attr('openAllergy')}>${l.algOpen}</button>`}
      <div class="panel summary"><div class="ph">${c.heading}</div>
        <div class="big-row" style="--c:${th.c}"><span class="big">${c.big}</span><span class="big-unit">${c.unit}</span></div>
        <div class="big-sub">${c.sub}</div></div>
      ${zoom ? dayHtml() : `<div class="panel">${chart}</div>`}
      ${!zoom && m === 'sleep' ? sleepHoursHtml() + sleepScatterHtml() : ''}
      ${!zoom && m === 'eat' ? eatHoursHtml() + eatScatterHtml() : ''}
      ${!zoom && m === 'poop' ? poopHoursHtml() : ''}
    </div></div>`;
  };

  // right: an optional small button (the import icon on the settings page)
  const pageBar = (title, right, guide) => `<div class="bar"><button class="back" ${attr('closePage')}>‹ ${L().back}</button><div class="mid">${title}${guide ? helpBtn(guide) : ''}</div>${right || '<span style="width:54px"></span>'}</div>`;

  const archiveHtml = () => {
    const l = L();
    return `<div class="full graphs"><div class="full-in">
      ${pageBar(l.archive, '', 'archive')}
      <div style="margin-top:6px"></div>
      ${allEntriesHtml() || `<div class="panel plain"><div class="no-data s">${l.noEntry}</div></div>`}
    </div></div>`;
  };

  // settings page: settings sorted in categories that open with a tap, and a search field
  const SET_CATS = [['child', '👶'], ['general', '⚙️'], ['sleep', '🌙'], ['feed', '🍼'], ['poop', '🧷'], ['day', '🌆'], ['remind', '🔔'], ['data', '✎']];
  const normTxt = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const settingsHtml = () => {
    const l = L(), g = gt();
    const seg = (items, cur, act) => `<div class="set-seg">${items.map(([v, label]) => `<button class="${cur === v ? 'on' : ''}" ${attr(act, v)}>${label}</button>`).join('')}</div>`;
    // a setting card with an on/off switch and a help text
    const toggleCard = (id, title, key, act, help, extra = '') => `<div class="panel plain set-card" data-set="${id}">
        <div class="set-row"><div class="set-title">${title}</div>
          <button class="switch${state[key] ? ' on' : ''}" role="switch" aria-checked="${state[key]}" aria-label="${esc(title)}" ${attr(act)}><i></i></button></div>
        <div class="set-help">${help}</div>${extra}
      </div>`;
    const plainCard = (id, title, body) => `<div class="panel plain set-card" data-set="${id}"><div class="set-title">${title}</div>${body}</div>`;
    // a time-of-day field
    const timeRow = (key, label) => `<div class="set-num"><span>${label}</span>
          <div class="num-ctl"><input class="time-in" type="time" data-i="time_${key}" id="time_${key}" value="${pad(Math.floor(state[key] / 60))}:${pad(state[key] % 60)}" aria-label="${esc(label)}"></div></div>`;
    // a minutes field with - / + buttons
    const numRow = (key, label) => {
      const f = NUM_FIELDS[key];
      return `<div class="set-num"><span>${label}</span>
          <div class="num-ctl"><button aria-label="−${f.step} min" ${attr('numBump', `${key}:${-f.step}`)}>−</button><input type="number" inputmode="numeric" min="${f.min}" max="${f.max}" data-i="num_${key}" id="num_${key}" value="${state[key]}" aria-label="${esc(label)}"><button aria-label="+${f.step} min" ${attr('numBump', `${key}:${f.step}`)}>+</button></div><span>min</span></div>`;
    };
    // every setting: its category, the words the search looks in, and its card
    const kid = curKid(), bd = parseBirth(kid.birth);
    const items = [
      { id: 'profile', cat: 'child', words: [l.kidChip, l.profName, l.profBirth, l.profSex, l.sexF, l.sexM, kid.name, l.kidPerChild],
        html: () => plainCard('profile', l.kidChip, `<div class="kid-card"><span class="kid-av">${kid.sex === 'f' ? '👧' : kid.sex === 'm' ? '👦' : '👶'}</span><span class="kid-txt"><b>${esc(kidName(kid))}</b><small>${bd ? esc(`${bd.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })} · ${ageLabel(kid.birth)}`) : l.profBirth + ' : —'}${kid.sex ? ` · ${kid.sex === 'f' ? l.sexF : l.sexM}` : ''}</small></span></div>
          <div class="set-help">${l.kidPerChild}</div><button class="rules-link" ${attr('editChild')}>${esc(l.kidEdit(kidName(kid)))}</button>`) },
      { id: 'children', cat: 'child', words: [l.kidsTitle, l.kidAdd, ...state.children.map(c => c.name)],
        html: () => plainCard('children', l.kidsTitle, `<div class="kid-list">${state.children.map(c => `<button class="kid-row${c.id === state.child ? ' on' : ''}" ${attr('switchChild', c.id)}><span class="kid-av">${c.sex === 'f' ? '👧' : c.sex === 'm' ? '👦' : '👶'}</span><span class="kid-txt"><b>${esc(kidName(c))}</b><small>${esc(ageLabel(c.birth))}</small></span>${c.id === state.child ? '<span class="kid-check">✓</span>' : ''}</button>`).join('')}</div>
          <button class="rules-link" ${attr('addChild')}>${l.kidAdd}</button>`) },
      { id: 'lang', cat: 'general', words: [l.language, 'English', 'Français', 'langue language'],
        html: () => plainCard('lang', l.language, seg([['en', 'English'], ['fr', 'Français']], state.lang, 'setLang')) },
      { id: 'unit', cat: 'general', words: [l.volumeUnit, 'ml oz'],
        html: () => plainCard('unit', l.volumeUnit, seg([['ml', 'ml'], ['oz', 'oz']], state.unit, 'setUnit')) },
      { id: 'guides', cat: 'general', words: [g.setTitle, g.setHelp, g.rulesLink],
        html: () => toggleCard('guides', g.setTitle, 'guidesAgain', 'toggleGuides', g.setHelp, `<button class="rules-link" ${attr('openRules')}>${g.rulesLink}</button>`) },
      { id: 'countdown', cat: 'sleep', words: [l.cdTitle, l.cdHelp, l.cdLength],
        html: () => toggleCard('countdown', l.cdTitle, 'useCountdown', 'toggleCountdown', l.cdHelp, state.useCountdown ? numRow('cdMinutes', l.cdLength) : '') },
      { id: 'nap', cat: 'sleep', words: [l.napSetTitle, l.napHelp, l.napMin, l.napMax, l.napLimit, l.napMorning],
        html: () => toggleCard('nap', l.napSetTitle, 'useNap', 'toggleNap', l.napHelp, state.useNap ? numRow('napMin', l.napMin) + numRow('napMax', l.napMax) + numRow('napLimit', l.napLimit) + numRow('napMorning', l.napMorning) : '') },
      { id: 'feedDefault', cat: 'feed', words: [l.feedDefault, l.feedDefaultHelp, l.bottle, l.breastfeeding],
        html: () => plainCard('feedDefault', l.feedDefault, `${seg([['bottle', `🍼 ${l.bottle}`], ['breast', `🤱 ${l.breastfeeding}`]], state.feedDefault, 'setFeedDefault')}<div class="set-help">${l.feedDefaultHelp}</div>`) },
      { id: 'feedBar', cat: 'feed', words: [l.feedSetTitle, l.feedHelp, l.napMin, l.napMax, l.napLimit],
        html: () => toggleCard('feedBar', l.feedSetTitle, 'useFeedBar', 'toggleFeedBar', l.feedHelp, state.useFeedBar ? numRow('feedMin', l.napMin) + numRow('feedMax', l.napMax) + numRow('feedLimit', l.napLimit) : '') },
      { id: 'rgo', cat: 'feed', words: [l.rgoTitle, l.rgoHelp],
        html: () => toggleCard('rgo', l.rgoTitle, 'useRgo', 'toggleRgo', l.rgoHelp) },
      { id: 'cons', cat: 'poop', words: [l.consTitle, l.consHelp],
        html: () => toggleCard('cons', l.consTitle, 'useCons', 'toggleCons', l.consHelp) },
      { id: 'routine', cat: 'day', words: [l.routineSetTitle, l.routineHelp, l.routineAt, l.nightAt, l.feedCutoff],
        html: () => plainCard('routine', l.routineSetTitle, `<div class="set-help">${l.routineHelp}</div>${timeRow('routineAt', l.routineAt)}${timeRow('nightAt', l.nightAt)}${timeRow('feedCutoff', l.feedCutoff)}`) },
      { id: 'remVitD', cat: 'remind', words: [l.remTitle, l.remVitDTitle, l.remVitDHelp, l.remVitDAt],
        html: () => toggleCard('remVitD', l.remVitDTitle, 'remVitD', 'toggleRemVitD', l.remVitDHelp, state.remVitD ? timeRow('remVitDAt', l.remVitDAt) : '') },
      { id: 'remPara', cat: 'remind', words: [l.remTitle, l.remParaTitle, l.remParaHelp],
        html: () => toggleCard('remPara', l.remParaTitle, 'remPara', 'toggleRemPara', l.remParaHelp) },
      { id: 'remLate', cat: 'remind', words: [l.remTitle, l.remLateTitle, l.remLateHelp],
        html: () => toggleCard('remLate', l.remLateTitle, 'remLate', 'toggleRemLate', l.remLateHelp) },
      { id: 'durLink', cat: 'data', words: [l.durLink, l.durLinkHelp],
        html: () => toggleCard('durLink', l.durLink, 'durLink', 'toggleDurLink', l.durLinkHelp) },
      { id: 'backup', cat: 'data', words: [l.bkTitle, l.bkHelp, l.bkSave, l.bkLoad],
        html: () => plainCard('backup', l.bkTitle, `<div class="set-help">${l.bkHelp}</div><button class="rules-link bk-btn" ${attr('saveBackup')}>${l.bkSave}</button><button class="rules-link bk-btn" ${attr('pickBackup')}>${l.bkLoad}</button>`) },
      { id: 'import', cat: 'data', words: [l.importTitle, g.importHelp, l.importHelp],
        html: () => plainCard('import', l.importTitle, `<div class="set-help">${g.importHelp}</div><button class="rules-link" ${attr('openImport')}>${g.importGo}</button>`) }
    ];
    const q = normTxt(state.setQuery || '').trim();
    const shown = q ? items.filter(it => normTxt([g.setCats[it.cat], ...it.words].join(' ')).includes(q)) : items;
    const cats = SET_CATS.map(([k, em]) => {
      const list = shown.filter(it => it.cat === k);
      if (!list.length) return '';
      const open = !!q || !!state.setOpen[k];   // a search opens the categories it finds
      return `<div class="set-cat${open ? ' open' : ''}" data-cat="${k}">
        <button class="set-cat-head" aria-expanded="${open}" ${attr('setCat', k)}><span class="em">${em}</span><span class="set-cat-name">${esc(g.setCats[k])}</span><span class="set-cat-n">${list.length}</span><span class="chev">▾</span></button>
        ${open ? `<div class="set-cat-body">${list.map(it => it.html()).join('')}</div>` : ''}</div>`;
    }).join('');
    return `<div class="full graphs"><div class="full-in">
      ${pageBar(l.settings, `<button class="bar-icon" aria-label="${esc(l.importBtn)}" title="${esc(l.importBtn)}" ${attr('openImport')}>${ICON.import}</button>`, 'settings')}
      <div class="set-search"><span class="ico" aria-hidden="true">🔍</span><input type="search" id="setSearch" data-i="setSearch" value="${esc(state.setQuery || '')}" placeholder="${esc(g.setSearch)}" autocomplete="off" enterkeyhint="search" aria-label="${esc(g.setSearch)}">${state.setQuery ? `<button class="set-clear" aria-label="${esc(g.setClear)}" ${attr('clearSetSearch')}>×</button>` : ''}</div>
      ${cats || `<div class="panel plain"><div class="no-data s">${esc(g.setNone)}</div></div>`}
    </div></div>`;
  };

  // ---- vaccine book ----
  const addMonths = (d, m) => { const x = new Date(d.getFullYear(), d.getMonth() + m, d.getDate()); return x; };
  const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const shortDate = (d) => d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' });
  // every vaccine logged for the child shown (home screen and archive), oldest first
  const vaxEntries = () => {
    const seen = new Set();
    return [...state.logs, ...state.archive].filter(e => e && e.type === 'obs' && e.obs === 'vaccine' && e.vax && !seen.has(e.id) && seen.add(e.id)).sort((a, b) => a.timestamp - b.timestamp);
  };
  // each planned dose with its state: done (with the entry), gone, late, now, soon, later
  const vaxBook = () => {
    const birth = parseBirth(curKid().birth), today = dayStart(new Date()), entries = vaxEntries();
    const rows = [];
    VAX_PLAN.forEach(p => {
      const mine = entries.filter(e => e.vax === p.vax);
      let doses = p.doses;
      if (p.vax === 'rota' && mine.some(e => e.vaxBrand === 'RotaTeq')) doses = [...doses, ['3', 4]];
      const used = new Set(), got = {};
      // a dose logged with its number counts for that number; without one, for the first dose not done yet
      doses.forEach(([d]) => { const e = mine.find(x => !used.has(x.id) && x.dose === d); if (e) { used.add(e.id); got[d] = e; } });
      const codes = doses.map(([d]) => d);
      doses.forEach(([d]) => { if (got[d]) return; const e = mine.find(x => !used.has(x.id) && !codes.includes(x.dose)); if (e) { used.add(e.id); got[d] = e; } });
      doses.forEach(([d, from, to]) => {
        const row = { vax: p.vax, dose: d, from, to: to == null ? from : to, season: !!p.season, entry: got[d] || null };
        if (row.entry) row.st = 'done';
        else if (!birth) row.st = 'nobirth';
        else {
          row.date = addMonths(birth, from);
          const ageNow = ageParts(curKid().birth);
          if (p.limit != null && ageNow && ageNow.months >= p.limit) row.st = 'gone';
          else if (p.season) row.st = 'later';
          else {
            const end = addMonths(birth, row.to), lateAt = addMonths(end, 1), soonAt = new Date(row.date.getTime() - 30 * 864e5);
            row.st = today > lateAt ? 'late' : today >= row.date ? 'now' : today >= soonAt ? 'soon' : 'later';
          }
        }
        rows.push(row);
      });
    });
    rows.sort((a, b) => a.from - b.from);
    return { birth, rows, entries };
  };
  const vaxBookHtml = () => {
    const l = L(), kid = curKid(), { birth, rows, entries } = vaxBook();
    const ageTxt = (m) => (m === 0 ? l.atBirth : l.ageM(m));
    const rowHtml = (r) => {
      let sub;
      if (r.st === 'gone') sub = l.vbGoneTxt;
      else if (r.season) sub = l.vbSeason;
      else sub = r.to !== r.from ? l.vbDueRange(shortDate(r.date), r.from, ageTxt(r.to)) : l.vbDue(shortDate(r.date), ageTxt(r.from));
      return `<div class="vx-row st-${r.st}"><span class="vx-ic">💉</span><span class="vx-txt"><b>${esc(vaxName(r.vax))}</b><small>${esc(r.season ? l.vbSingle : l.doseName[r.dose])} · ${esc(sub)}</small></span></div>`;
    };
    const sec = (st, title) => {
      const list = rows.filter(r => r.st === st);
      return list.length ? `<div class="panel plain vx-sec sec-${st}"><div class="vx-head">${esc(title)} <span>${list.length}</span></div>${list.map(rowHtml).join('')}</div>` : '';
    };
    // done: every vaccine logged (planned or not), most recent first
    const planned = new Set(VAX_PLAN.map(p => p.vax));
    const doneRows = [...entries].reverse().map(e => {
      const bits = [e.dose ? l.doseName[e.dose] : '', l.vbDoneOn(shortDate(new Date(e.timestamp))), e.vaxBrand || '', planned.has(e.vax) ? '' : l.vbSituation].filter(Boolean).join(' · ');
      return `<div class="vx-row st-done"><span class="vx-ic">✓</span><span class="vx-txt"><b>${esc(vaxName(e.vax))}</b><small>${esc(bits)}</small></span></div>`;
    }).join('');
    const noBirth = !birth ? `<div class="panel plain vx-nobirth"><div class="set-help">${esc(l.vbNoBirth(kidName(kid)))}</div><button class="rules-link" ${attr('editChild')}>${l.vbAddBirth}</button></div>` : '';
    return `<div class="full graphs"><div class="full-in">
      ${pageBar(l.vbTitle, '', 'vax')}
      <div class="vx-kid">${kid.sex === 'f' ? '👧' : kid.sex === 'm' ? '👦' : '👶'} <b>${esc(kidName(kid))}</b>${kid.birth ? ` · ${esc(ageLabel(kid.birth))}` : ''}</div>
      ${noBirth}
      ${sec('late', l.vbLate)}${sec('now', l.vbNow)}${sec('soon', l.vbSoon)}${sec('later', l.vbLater)}
      <div class="panel plain vx-sec sec-done"><div class="vx-head">${esc(l.vbDone)} <span>${entries.length}</span></div>${doneRows || `<div class="no-data s">${esc(l.vbNone)}</div>`}</div>
      ${sec('gone', l.vbGone)}
      <div class="vx-note">${esc(l.vbNote)}</div>
    </div></div>`;
  };

  // ---- backup file: every "ict_" key of the app ----
  const BK_APP = 'little-tracker';
  const ictKeys = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ict_')) out.push(k); } } catch (e) {} return out; };
  const saveBackup = () => {
    const l = L();
    try {
      save();
      const data = {};
      ictKeys().forEach(k => { data[k] = localStorage.getItem(k); });
      const name = `little-tracker-${todayIso()}.json`;
      const blob = new Blob([JSON.stringify({ app: BK_APP, v: 1, at: Date.now(), data })], { type: 'application/json' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      showToast(l.bkSaved(name));
    } catch (e) { showToast(l.bkFail); }
  };
  // the contents of a backup file, or null when it is not one
  const readBackup = (text) => {
    try {
      const b = JSON.parse(text);
      if (!b || b.app !== BK_APP || !b.data || typeof b.data !== 'object') return null;
      const data = {};
      for (const [k, v] of Object.entries(b.data)) { if (/^ict_[A-Za-z0-9_]{1,60}$/.test(k) && typeof v === 'string') data[k] = v; }
      const kids = validKids(JSON.parse(data.ict_children || 'null'));
      if (!kids.length) return null;
      const count = (id) => { try { const a = JSON.parse(data[`ict_${id}_archive`] || '[]'); return Array.isArray(a) ? a.length : 0; } catch (e) { return 0; } };
      return { at: Number.isFinite(b.at) ? b.at : null, kids: kids.map(c => ({ name: kidName(c), n: count(c.id) })), data };
    } catch (e) { return null; }
  };
  const pickBackup = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => { const b = readBackup(String(r.result || '')); if (!b) showToast(L().bkBad); else upd({ restoreAsk: b }); };
      r.onerror = () => showToast(L().bkBad);
      r.readAsText(f);
    };
    inp.click();
  };
  // replace everything; if writing fails half way, put back what was there
  const doRestore = () => {
    const b = state.restoreAsk;
    if (!b) return;
    const before = {};
    ictKeys().forEach(k => { before[k] = localStorage.getItem(k); });
    try {
      Object.keys(before).forEach(k => localStorage.removeItem(k));
      Object.entries(b.data).forEach(([k, v]) => localStorage.setItem(k, v));
      localStorage.setItem('ict_view', 'settings');
    } catch (e) {
      try { ictKeys().forEach(k => localStorage.removeItem(k)); Object.entries(before).forEach(([k, v]) => localStorage.setItem(k, v)); } catch (e2) {}
      state.restoreAsk = null; showToast(L().bkErr); return;
    }
    try { sessionStorage.setItem('ict_restored', '1'); } catch (e) {}
    location.reload();
  };
  const restoreHtml = () => {
    const b = state.restoreAsk;
    if (!b) return '';
    const l = L(), when = b.at ? new Date(b.at).toLocaleString(locale(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    return modal(`<div class="warn">⚠️</div><div class="modal-title">${esc(l.bkAskTitle)}</div>
      <div class="modal-body">${when ? `<b>${esc(l.bkFrom(when))}</b><br>` : ''}${b.kids.map(k => esc(l.bkKid(k.name, k.n))).join('<br>')}<br><br>${esc(l.bkWarn)}</div>
      <div class="modal-btns"><button class="btn-line" ${attr('cancelRestore')}>${l.cancel}</button><button class="btn-solid danger" ${attr('confirmRestore')}>${esc(l.bkGo)}</button></div>`);
  };

  // ---- summary for the doctor: the last 7, 14 or 30 days ----
  const SUM_DAYS = [7, 14, 30];
  const colon = () => (fr() ? ' : ' : ': ');
  const numTxt = (x) => { const v = String(Math.round(x * 10) / 10); return fr() ? v.replace('.', ',') : v; };
  const summaryData = () => {
    const l = L(), n = SUM_DAYS.includes(state.sumDays) ? state.sumDays : 7;
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const from = t0.getTime() - (n - 1) * DAY, now = Date.now();
    const seen = new Set();
    const every = [...state.logs, ...state.archive].filter(e => e && !seen.has(e.id) && seen.add(e.id)).sort((a, b) => a.timestamp - b.timestamp);
    const inP = every.filter(e => e.timestamp >= from && e.timestamp <= now);
    // averages: over the days of the period since the first entry ever (a new baby has fewer days)
    const first = every.length ? new Date(every[0].timestamp).setHours(0, 0, 0, 0) : from;
    const days = Math.max(1, Math.min(n, Math.round((t0.getTime() - Math.max(from, first)) / DAY) + 1));
    const perDay = (x) => numTxt(x / days);
    const at = (e) => `${dateOf(e.timestamp)} ${timeOf(e.timestamp)}`;
    const secs = [];
    // sleep
    const sleeps = inP.filter(e => e.type === 'sleep');
    if (sleeps.length) {
      const tot = sleeps.reduce((t, e) => t + sleepSecs(e), 0), long = sleeps.reduce((a, e) => (sleepSecs(e) > sleepSecs(a) ? e : a), sleeps[0]);
      secs.push({ key: 'sleep', title: l.smSleep, rows: [[l.smSleepDay, durLabel(tot / days)], [l.smNaps, perDay(sleeps.length)], [l.smLongest, `${durLabel(sleepSecs(long))} (${dateOf(long.timestamp)})`]], items: [] });
    } else secs.push({ key: 'sleep', title: l.smSleep, rows: [], items: [] });
    // feeds
    const bottles = inP.filter(e => e.type === 'eat' && !e.breast && !e.solid), breasts = inP.filter(e => e.type === 'eat' && e.breast), solids = inP.filter(e => e.type === 'eat' && e.solid);
    const fRows = [];
    if (bottles.length) {
      const ml = bottles.reduce((t, e) => t + toMl(e.milk, e.unit), 0), withMl = bottles.filter(e => toMl(e.milk, e.unit) > 0).length;
      fRows.push([l.smBottles, perDay(bottles.length)], [l.smMilk, `${Math.round(ml / days)} ml`]);
      if (withMl) fRows.push([l.smPerBottle, `${Math.round(ml / withMl)} ml`]);
    }
    if (breasts.length) fRows.push([l.smBreasts, perDay(breasts.length)], [l.smBreastDur, durLabel(breasts.reduce((t, e) => t + (e.duration || 0), 0) / breasts.length)]);
    if (solids.length) fRows.push([l.smSolids, String(solids.length)]);
    // foods eaten for the first time in the period
    const firstSeen = new Map();
    every.filter(e => e.type === 'eat' && e.solid).forEach(e => (e.items || []).forEach(it => { const k = normTxt(it.name || '').trim(); if (k && !firstSeen.has(k)) firstSeen.set(k, { name: it.name.trim(), ts: e.timestamp }); }));
    const byDay = new Map();
    [...firstSeen.values()].filter(f => f.ts >= from && f.ts <= now).forEach(f => { const d = dateOf(f.ts); byDay.set(d, [...(byDay.get(d) || []), f.name]); });
    const foods = [...byDay.entries()].map(([d, names]) => `${d}${colon()}${names.join(', ')}`);
    // allergens given for the first time, reactions after a meal
    const algF = [...algData().firsts.entries()].filter(([, f]) => f.e.timestamp >= from && f.e.timestamp <= now).sort((a, b) => a[1].e.timestamp - b[1].e.timestamp)
      .map(([k, f]) => `${dateOf(f.e.timestamp)}${colon()}${algShort(k)} (${f.food})`);
    const reacts = solids.filter(e => reactKeys(e).length).map(e => `${at(e)}${colon()}${solidNames(e)} — ${reactionLabel(e)}`);
    secs.push({ key: 'feed', title: l.smFeed, rows: fRows, items: [...(foods.length ? [[l.smNewFoods, foods]] : []), ...(algF.length ? [[l.smAlgFirst, algF]] : []), ...(reacts.length ? [[l.smReacts, reacts]] : [])] });
    // diapers
    const diapers = inP.filter(e => e.type === 'poop'), anoms = diapers.filter(e => e.anomaly && hasPoop(e)).map(e => `${at(e)}${colon()}${anomalyLabelFor(e)}`);
    secs.push({ key: 'diaper', title: l.smDiaper, rows: diapers.length ? [[l.smPees, perDay(diapers.filter(hasPee).length)], [l.smPoos, perDay(diapers.filter(hasPoop).length)]] : [], items: anoms.length ? [[l.smAnoms, anoms]] : [] });
    // health (measurements belong to the growth page)
    const obs = inP.filter(e => e.type === 'obs' && e.obs !== 'measure');
    const hRows = [], spit = obs.filter(e => e.obs === 'spitup').length, cough = obs.filter(e => e.obs === 'cough').length;
    if (spit) hRows.push([l.smSpit, String(spit)]);
    if (cough) hRows.push([l.smCough, String(cough)]);
    const events = obs.filter(e => e.obs !== 'spitup' && e.obs !== 'cough').map(e => `${at(e)}${colon()}${obsLine(e)}`);
    secs.push({ key: 'health', title: l.smHealth, rows: hRows, items: events.length ? [[l.smEvents, events]] : [] });
    const kid = curKid();
    return { n, days, from, to: now, kid, empty: !inP.length, secs,
      head: l.smOf(kidName(kid), kid.birth ? ageLabel(kid.birth) : ''), range: l.smRange(dateOf(from), dateOf(now), n) };
  };
  const summaryText = () => {
    const l = L(), d = summaryData(), out = [d.head, d.range, ''];
    if (d.empty) out.push(l.smNone, '');
    else d.secs.forEach(s => {
      out.push(s.title);
      if (!s.rows.length && !s.items.length) out.push(`- ${l.smNoSec}`);
      s.rows.forEach(([a, b]) => out.push(`- ${a}${colon()}${b}`));
      s.items.forEach(([t, list]) => { out.push(`- ${t}${colon().trimEnd()}`); list.forEach(x => out.push(`   • ${x}`)); });
      out.push('');
    });
    if (!d.empty && d.days < d.n) out.push(l.smAvgOn(d.days));
    out.push(l.smFooter);
    return out.join('\n');
  };
  const summaryHtml = () => {
    const l = L(), d = summaryData();
    const chips = SUM_DAYS.map(k => `<button class="fchip${d.n === k ? ' on' : ''}" ${attr('sumDays', k)}>${esc(l.smDays(k))}</button>`).join('');
    const card = (s) => `<div class="panel plain sm-sec sm-${s.key}"><div class="vx-head">${esc(s.title)}</div>
      ${!s.rows.length && !s.items.length ? `<div class="no-data s">${esc(l.smNoSec)}</div>` : ''}
      ${s.rows.map(([a, b]) => `<div class="sm-row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}
      ${s.items.map(([t, list]) => `<div class="sm-sub">${esc(t)}</div>${list.map(x => `<div class="sm-item">${esc(x)}</div>`).join('')}`).join('')}</div>`;
    return `<div class="full graphs"><div class="full-in">
      <div class="bar"><button class="back" ${attr('closeGrowth')}>‹ ${l.back}</button><div class="mid">${l.smTitle}${helpBtn('summary')}</div><span style="width:54px"></span></div>
      <div class="vx-kid"><b>${esc(d.head)}</b><br>${esc(d.range)}</div>
      <div class="fchips sm-days">${chips}</div>
      <button class="btn-solid obs sm-copy" ${attr('copySummary')}>${l.smCopy}</button>
      ${d.empty ? `<div class="panel plain"><div class="no-data s">${esc(l.smNone)}</div></div>` : d.secs.map(card).join('')}
      ${!d.empty && d.days < d.n ? `<div class="vx-note">${esc(l.smAvgOn(d.days))}</div>` : ''}
    </div></div>`;
  };

  // ---- allergens page: the 14 allergens, first time given, reactions ----
  const allergyHtml = () => {
    const l = L(), { meals, firsts } = algData(), reacted = meals.filter(e => reactKeys(e).length);
    const rows = ALLERGENS.map(a => {
      const f = firsts.get(a.k), re = reacted.filter(e => mealAlgs(e).includes(a.k));
      return `<div class="alg-row${f ? ' done' : ''}"><span class="alg-em">${a.emoji}</span><span class="alg-txt"><b>${esc(fr() ? a.fr : a.en)}</b>
        <small>${esc(f ? l.algFirstOn(dateOf(f.e.timestamp), f.food) : l.algNotYet)}</small>
        ${re.length ? `<small class="alg-re">⚠ ${esc(l.algReacted(re.map(e => dateOf(e.timestamp)).join(', ')))}</small>` : ''}</span><span class="alg-ok">${f ? '✓' : ''}</span></div>`;
    }).join('');
    const reacts = [...reacted].reverse().map(e => `<div class="sm-item">${esc(`${dateOf(e.timestamp)} ${timeOf(e.timestamp)}${colon()}${solidNames(e)} — ${reactionLabel(e)}`)}</div>`).join('');
    return `<div class="full graphs"><div class="full-in">
      <div class="bar"><button class="back" ${attr('closeGrowth')}>‹ ${l.back}</button><div class="mid">${l.algTitle}${helpBtn('allergy')}</div><span style="width:54px"></span></div>
      <div class="vx-kid"><b>${esc(kidName(curKid()))}</b><br>${esc(l.algCount(firsts.size))}</div>
      <div class="panel plain alg-list">${rows}</div>
      <div class="panel plain alg-reacts"><div class="vx-head">${esc(l.algReactTitle)}</div>${reacts || `<div class="no-data s">${esc(l.algNoReact)}</div>`}<div class="alg-hint">${esc(l.algReactHint)}</div></div>
      <div class="vx-note">${esc(l.algNote)}</div>
    </div></div>`;
  };

  // ---- growth (WHO charts) ----
  const lmsAt = (key, m) => {
    const t = WHO_LMS[key];
    if (!t || !(m >= 0 && m <= 24)) return null;
    const i = Math.min(Math.floor(m), 23), f = m - i;
    return [0, 1, 2].map(j => t[i][j] + (t[i + 1][j] - t[i][j]) * f);
  };
  const lmsVal = ([L_, M, S], z) => (Math.abs(L_) < 1e-9 ? M * Math.exp(S * z) : M * Math.pow(1 + L_ * S * z, 1 / L_));
  const lmsZ = ([L_, M, S], x) => (Math.abs(L_) < 1e-9 ? Math.log(x / M) / S : (Math.pow(x / M, L_) - 1) / (L_ * S));
  const normCdf = (z) => {   // Abramowitz and Stegun 7.1.26
    const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
  };
  // percentile (0-100) of a value at an age in months, or null (no sex, outside 0-2 years)
  const grPercentile = (sex, k, m, x) => { const p = lmsAt(`${sex}_${k}`, m); return p && x > 0 ? normCdf(lmsZ(p, x)) * 100 : null; };
  const grPctText = (p) => { const l = L(); if (p == null) return ''; if (p < 1) return l.grLow; if (p > 99) return l.grHigh; return l.grPct(Math.round(p)); };
  const measureEntries = () => {
    const seen = new Set();
    return [...state.logs, ...state.archive].filter(e => e && e.type === 'obs' && e.obs === 'measure' && !seen.has(e.id) && seen.add(e.id)).sort((a, b) => a.timestamp - b.timestamp);
  };
  const grChart = (sex, g, pts) => {
    const key = `${sex}_${g.k}`, W = 340, H = 240, pl = 34, pr = 26, pt = 10, pb = 30;
    const curve = (z) => { const out = []; for (let m = 0; m <= 24; m += 0.5) out.push([m, lmsVal(lmsAt(key, m), z)]); return out; };
    const lines = GR_LINES.map(([p, z]) => ({ p, c: curve(z) }));
    const vals = [...lines[0].c.map(c => c[1]), ...lines[4].c.map(c => c[1]), ...pts.map(p => p.v)];
    const lo = Math.floor(Math.min(...vals) / g.step) * g.step, hi = Math.ceil(Math.max(...vals) / g.step) * g.step;
    const X = (m) => pl + (m / 24) * (W - pl - pr), Y = (v) => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
    const path = (c) => c.map(([m, v], i) => `${i ? 'L' : 'M'}${X(m).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const band = `${path(lines[4].c)}${lines[0].c.slice().reverse().map(([m, v]) => `L${X(m).toFixed(1)},${Y(v).toFixed(1)}`).join('')}Z`;
    let grid = '';
    for (let v = lo; v <= hi + 1e-9; v += g.step) grid += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="gr-grid"/><text x="${pl - 5}" y="${Y(v) + 3.5}" class="gr-yl">${v}</text>`;
    for (let m = 0; m <= 24; m += 3) grid += `<line x1="${X(m)}" x2="${X(m)}" y1="${pt}" y2="${H - pb}" class="gr-grid"/><text x="${X(m)}" y="${H - pb + 13}" class="gr-xl">${m}</text>`;
    const curves = lines.map(({ p, c }) => `<path d="${path(c)}" class="gr-line${p === 50 ? ' med' : p === 15 || p === 85 ? ' dash' : ''}"/><text x="${W - pr + 3}" y="${Y(c[c.length - 1][1]) + 3.5}" class="gr-pl">${p}</text>`).join('');
    const shown = pts.filter(p => p.m <= 24);
    const dots = (shown.length > 1 ? `<path d="${path(shown.map(p => [p.m, p.v]))}" class="gr-kid"/>` : '')
      + shown.map((p, i) => `<circle cx="${X(p.m).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${i === shown.length - 1 ? 5 : 3.5}" class="gr-dot"/>`).join('');
    return `<svg class="gr-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L()[MEAS.find(x => x[0] === g.f)[1]])}">
      <path d="${band}" class="gr-band"/>${grid}${curves}${dots}
      <text x="${(pl + W - pr) / 2}" y="${H - 3}" class="gr-xl">${esc(L().grAxis)}</text><text x="4" y="${pt + 2}" class="gr-unit">${g.unit}</text></svg>`;
  };
  const growthHtml = () => {
    const l = L(), kid = curKid(), birth = parseBirth(kid.birth), sex = kid.sex === 'f' || kid.sex === 'm' ? kid.sex : '';
    const all = measureEntries(), tab = GR_METRICS.some(g => g.k === state.growthTab) ? state.growthTab : 'w', g = GR_METRICS.find(x => x.k === tab);
    const ageM = (e) => (birth ? (e.timestamp - birth.getTime()) / MONTH_MS : null);
    const pts = birth ? all.filter(e => e[g.f] && ageM(e) >= 0).map(e => ({ e, m: ageM(e), v: +e[g.f] })) : [];
    const pct = (e, k, f) => (sex && birth && ageM(e) >= 0 ? grPercentile(sex, k, ageM(e), +e[f]) : null);
    const lastE = [...all].reverse().find(e => e[g.f]);
    const when = (e) => [shortDate(new Date(e.timestamp)), kid.birth && ageM(e) >= 0 ? ((ageParts(kid.birth, new Date(e.timestamp)) || {}).total === 0 ? l.grBirth : l.grAt(ageLabel(kid.birth, new Date(e.timestamp)))) : ''].filter(Boolean).join(' · ');
    const fix = !birth ? l.grNoBirth(kidName(kid)) : !sex ? l.grNoSex(kidName(kid)) : '';
    const tabs = GR_METRICS.map(x => `<button ${attr('growthTab', x.k)} class="${x.k === tab ? 'on' : ''}">${esc(l[MEAS.find(m => m[0] === x.f)[1]])}</button>`).join('');
    const last = lastE ? (() => {
      const p = grPctText(pct(lastE, g.k, g.f));
      return `<div class="big-row"><span class="big">${esc(tempText(lastE[g.f]))}</span><span class="big-unit">${g.unit}</span></div>
        <div class="big-sub">${esc(when(lastE))}${p ? `<br><b class="gr-pct">${esc(p)}</b>` : ''}</div>`;
    })() : `<div class="no-data s">${esc(all.length ? l.grNoneTab : l.grNone)}</div>`;
    const list = [...all].reverse().map(e => {
      const vals = MEAS.map(([k, , , u]) => {
        if (!e[k]) return '';
        const gm = GR_METRICS.find(x => x.f === k), p = grPctText(pct(e, gm.k, k));
        return `${esc(l[MEAS.find(x => x[0] === k)[1]])} <b>${esc(tempText(e[k]))} ${u}</b>${p ? ` <span class="gr-p">(${esc(p)})</span>` : ''}`;
      }).filter(Boolean).join('<br>');
      return `<div class="vx-row"><span class="vx-ic">📏</span><span class="vx-txt"><small>${esc(when(e))}</small><span class="gr-vals">${vals}</span></span></div>`;
    }).join('');
    const over = birth && all.some(e => ageM(e) > 24);
    return `<div class="full graphs"><div class="full-in">
      <div class="bar"><button class="back" ${attr('closeGrowth')}>‹ ${l.back}</button><div class="mid">${l.grTitle}${helpBtn('growth')}</div><span style="width:54px"></span></div>
      <div class="vx-kid">${kid.sex === 'f' ? '👧' : kid.sex === 'm' ? '👦' : '👶'} <b>${esc(kidName(kid))}</b>${kid.birth ? ` · ${esc(ageLabel(kid.birth))}` : ''}</div>
      ${fix ? `<div class="panel plain gr-fix"><div class="set-help">${esc(fix)}</div><button class="rules-link" ${attr('editChild')}>${l.grFix}</button></div>` : ''}
      <div class="tabs gr-tabs">${tabs}</div>
      <div class="panel summary gr-last"><div class="ph">${esc(l.grLast)} · ${esc(l[MEAS.find(m => m[0] === g.f)[1]])}</div>${last}</div>
      ${!fix ? `<div class="panel gr-chart">${grChart(sex, g, pts)}<div class="gr-legend">${esc(l.grLegend)}</div></div>` : ''}
      ${over ? `<div class="vx-note">${esc(l.grOver)}</div>` : ''}
      ${all.length ? `<div class="panel plain vx-sec gr-list"><div class="vx-head">${esc(l.grList)} <span>${all.length}</span></div>${list}</div>` : ''}
      <div class="vx-note">${esc(l.grNote)}</div>
    </div></div>`;
  };

  // list of children: switch, add, edit
  const childPickerHtml = () => {
    if (!state.childPicker) return '';
    const l = L();
    const rows = state.children.map(c => `<button class="kid-row${c.id === state.child ? ' on' : ''}" ${attr('switchChild', c.id)}>
        <span class="kid-av">${c.sex === 'f' ? '👧' : c.sex === 'm' ? '👦' : '👶'}</span>
        <span class="kid-txt"><b>${esc(kidName(c))}</b><small>${esc(ageLabel(c.birth))}${kidBusy(c.id) ? `${c.birth ? ' · ' : ''}<em>${l.kidBusy}</em>` : ''}</small></span>
        ${c.id === state.child ? '<span class="kid-check">✓</span>' : ''}</button>`).join('');
    return modal(`<div class="modal-title">${l.kidsTitle}</div>
      <div class="kid-list">${rows}</div>
      <div class="modal-btns stack"><button class="btn-line" ${attr('editChild')}>${esc(l.kidEdit(kidName(curKid())))}</button><button class="btn-line" ${attr('addChild')}>${l.kidAdd}</button></div>
      <button class="cancel-wide" ${attr('closeChildren')}>${gt().close}</button>`);
  };
  // profile window: first opening, new child, or edit
  const profileFormHtml = () => {
    const f = state.profileForm;
    if (!f || state.deleteChildAsk) return '';
    const l = L();
    const title = f.mode === 'first' ? l.profFirstTitle : f.mode === 'new' ? l.profNewTitle : l.profEditTitle(kidName(state.children.find(c => c.id === f.id)));
    const body = f.mode === 'first' ? l.profFirstBody : f.mode === 'new' ? l.profNewBody : '';
    return modal(`<div class="warn">👶</div><div class="modal-title">${esc(title)}</div>${body ? `<div class="modal-body">${body}</div>` : ''}
      <div class="fl">${l.profName}</div><input class="dt-in" type="text" id="prof_name" data-i="prof_name" value="${esc(f.name)}" placeholder="${esc(l.profNamePh)}" maxlength="40" autocomplete="off" enterkeyhint="next">
      <div class="fl">${l.profBirth}</div><input class="dt-in" type="date" id="prof_birth" data-i="prof_birth" value="${esc(f.birth)}" max="${todayIso()}">
      <div class="fl">${l.profSex}</div><div class="set-seg">${[['f', `👧 ${l.sexF}`], ['m', `👦 ${l.sexM}`]].map(([v, t]) => `<button class="${f.sex === v ? 'on' : ''}" aria-pressed="${f.sex === v}" ${attr('profSex', v)}>${t}</button>`).join('')}</div>
      <div class="set-help">${l.profSexHelp}</div>
      <div class="modal-btns"><button class="btn-line" ${attr(f.mode === 'first' ? 'profileLater' : 'cancelProfile')}>${f.mode === 'first' ? l.profLater : l.cancel}</button><button class="btn-solid" ${attr('saveProfile')}>${l.profSave}</button></div>
      ${f.mode === 'edit' && state.children.length > 1 ? `<button class="kid-del" ${attr('askDeleteChild')}>${l.profDel}</button>` : ''}`, 'profile-modal');
  };
  const deleteChildHtml = () => {
    const f = state.profileForm;
    if (!state.deleteChildAsk || !f) return '';
    const l = L(), n = kidName(state.children.find(c => c.id === f.id));
    return modal(`<div class="warn">⚠️</div><div class="modal-title">${esc(l.kidDelTitle(n))}</div><div class="modal-body">${l.kidDelBody}</div>
      <div class="modal-btns"><button class="btn-line" ${attr('cancelDeleteChild')}>${l.cancel}</button><button class="btn-solid danger" ${attr('confirmDeleteChild')}>${l.kidDelCta}</button></div>`);
  };

  const mismatchHtml = () => {
    const d = state.editDraft;
    if (!state.mismatchPrompt || !d) return '';
    const l = L();
    const exp = clockTime(new Date(d.dt).getTime() + Math.round(draftSecs(d)) * 1000);
    const rec = clockTime(new Date(d.endDt).getTime());
    return modal(`<div class="warn">⚠️</div>
      <div class="modal-title">${l.mismatchTitle}</div>
      <div class="modal-body">${esc(l.mismatchBody(exp, rec))}</div>
      <div class="modal-btns stack">
        <button class="btn-solid" ${attr('mismatchContinue')}>${l.mismatchContinue}</button>
        <button class="btn-line" ${attr('mismatchSave')}>${l.mismatchSave}</button>
      </div>`);
  };

  // ---------- Android back button ----------
  // Every page after the home screen, and every popup, gets a browser-history entry. The phone's back button
  // then goes back one step inside the app and only leaves the app from the home screen.
  let navStack = [];          // levels above the home screen: { view, overlay }
  let navPending = [];        // entries to push once a programmatic "back" has finished
  let navPopping = false;     // a programmatic "back" is under way
  const overlayOpen = () => !!(state.restoreAsk || state.poopPicker || state.obsPicker || state.obsForm || state.rulesOpen || state.childPicker || state.profileForm || state.switchPrompt != null || state.sidePrompt || state.deleteTarget != null || state.editDraft || state.shareChoice || state.importOpen || (state.posEdit && state.view === state.posEdit.type) || state.resumePrompt != null || !!state.fillPrompt);
  const closeOverlays = () => Object.assign(state, { restoreAsk: null, poopPicker: false, poopSel: emptyPoopSel(), anomalyOn: false, anomalyKind: null, anomalyNote: '', obsPicker: false, obsForm: null, rulesOpen: false, childPicker: false, profileForm: null, deleteChildAsk: false, switchPrompt: null, sidePrompt: null, deleteTarget: null, editDraft: null, mismatchPrompt: false, shareChoice: false, importOpen: false, importText: '', importInfo: null, posEdit: null, resumePrompt: null, fillPrompt: null, fillSide: null });
  const viewAvailable = (v) => ['home', 'graphs', 'archive', 'settings', 'plan', 'vax', 'growth', 'summary', 'allergy'].includes(v) || ((v === 'sleep' || v === 'eat') && !!state.timers[v]);
  const sameLevel = (a, b) => a.view === b.view && !!a.overlay === !!b.overlay && !!a.day === !!b.day && !!a.sub === !!b.sub && !!a.tour === !!b.tour;
  // the history the current screen needs: pages, then the one-day view of the trends, then a popup,
  // then the warning opened from the edit window (back closes only the warning)
  const navWanted = () => {
    const v = state.view, base = navStack.filter(l => !l.overlay && !l.day && !l.tour);
    const at = base.findIndex(l => l.view === v);   // a page already open underneath: back to it
    let pages = v === 'home' ? [] : at >= 0 ? base.slice(0, at + 1) : [...base, { view: v }];
    if (v === 'graphs' && state.selectedDay != null) pages = [...pages, { view: v, day: true }];
    if (overlayOpen()) pages = [...pages, { view: v, overlay: true }];
    if (state.mismatchPrompt && state.editDraft) pages = [...pages, { view: v, overlay: true, sub: true }];
    if (state.tour) pages = [...pages, { view: v, tour: true }];
    return pages;
  };
  const pushLevels = (levels) => levels.forEach(l => { navStack.push(l); try { history.pushState({ depth: navStack.length }, ''); } catch (e) {} });
  function syncHistory() {
    if (navPopping) return;
    const want = navWanted();
    let k = 0;
    while (k < navStack.length && k < want.length && sameLevel(navStack[k], want[k])) k++;
    const pops = navStack.length - k, pushes = want.slice(k);
    navStack = navStack.slice(0, k);
    if (pops > 0) { navPending = pushes; navPopping = true; try { history.go(-pops); } catch (e) { navPopping = false; } }
    else pushLevels(pushes);
  }
  window.addEventListener('popstate', (ev) => {
    if (navPopping) {                       // our own "back" finished: add what was waiting
      navPopping = false;
      pushLevels(navPending); navPending = [];
      return;
    }
    // the phone's back button: go up one level
    const n = ev.state && typeof ev.state.depth === 'number' ? ev.state.depth : 0;
    const prevTop = navStack[navStack.length - 1];
    navStack = navStack.slice(0, Math.min(n, navStack.length));
    const top = navStack[navStack.length - 1];
    if (prevTop && prevTop.tour && !(top && top.tour)) finishTour();   // back closes only the guide
    else if (prevTop && prevTop.overlay && !(top && top.overlay)) closeOverlays();
    else if (prevTop && prevTop.sub && !(top && top.sub)) state.mismatchPrompt = false;   // back to the edit window
    if (state.selectedDay != null && !navStack.some(l => l.day)) state.selectedDay = null;   // back to the 7 days
    const view = top ? top.view : 'home';
    if (view !== state.view) state.panel = null;
    state.view = viewAvailable(view) ? view : 'home';
    set({});
  });

  // ---------- render ----------
  const root = document.getElementById('app');
  // ---------- guides (animated tour of each module on its first opening) and rules ----------
  // Texts are [French, English]. Keep GUIDES and RULES up to date with every change of the app.
  const tx = (p) => (fr() ? p[0] : p[1]);
  const GT = {
    fr: { next: 'Suivant', prev: 'Précédent', skip: 'Passer', done: 'Terminer', remember: 'À retenir', help: 'Revoir le guide de cet écran',
      setTitle: 'Guides d’utilisation', setHelp: 'Activé : chaque guide se relance à la prochaine ouverture de son écran, une fois. L’interrupteur se désactive tout seul quand tous les guides ont été revus. Le bouton ? de chaque écran relance son guide à tout moment.',
      rulesLink: '📖 Toutes les règles de l’application', rulesTitle: 'Règles de l’application', rulesSub: 'Touchez une catégorie pour la déplier.', close: 'Fermer',
      setSearch: 'Rechercher un paramètre', setNone: 'Aucun paramètre trouvé.', setClear: 'Effacer la recherche',
      setCats: { child: 'Enfant', general: 'Général', sleep: 'Dodo', feed: 'Repas', poop: 'Couches', day: 'Journée', remind: 'Rappels', data: 'Saisie et données' },
      importHelp: 'Ajouter les entrées envoyées par un autre téléphone (« Copier les données » › « Un autre téléphone »). Aussi accessible par l’icône en haut à droite.', importGo: '📥 Importer' },
    en: { next: 'Next', prev: 'Back', skip: 'Skip', done: 'Done', remember: 'Good to know', help: 'Replay this screen’s guide',
      setTitle: 'User guides', setHelp: 'On: each guide plays again the next time its screen opens, once. The switch turns itself off when every guide has been seen again. The ? button of each screen replays its guide at any time.',
      rulesLink: '📖 All the rules of the app', rulesTitle: 'Rules of the app', rulesSub: 'Tap a category to open it.', close: 'Close',
      setSearch: 'Search settings', setNone: 'No setting found.', setClear: 'Clear the search',
      setCats: { child: 'Child', general: 'General', sleep: 'Sleep', feed: 'Feeds', poop: 'Diapers', day: 'Day', remind: 'Reminders', data: 'Entries and data' },
      importHelp: 'Add the entries sent from another phone (“Copy all data” › “Another phone”). Also available with the icon at the top right.', importGo: '📥 Import' }
  };
  const gt = () => GT[state.lang] || GT.en;

  // every rule of the app, by category (also shown at the end of the guides)
  const RULES = [
    { key: 'home', t: ['Accueil', 'Home'], r: [
      ['Quatre cartes : Dodo, Repas, Couche, Santé. Chaque carte montre sa dernière entrée ; « +N entrées » la déplie (avec Copier et Effacer).', 'Four cards: Sleep, Feed, Diaper, Health. Each card shows its last entry; “+N entries” opens it (with Copy and Clear).'],
      ['Les compteurs en haut donnent le nombre d’entrées de chaque carte sur l’accueil.', 'The counters at the top give the number of entries of each card on the home screen.'],
      ['Sur une entrée : ✎ pour la modifier, glisser vers la droite pour la retirer de l’accueil (elle reste dans les Archives).', 'On an entry: ✎ to edit it, swipe right to take it off the home screen (it stays in the Archive).'],
      ['Dodo et repas sont indépendants et peuvent tourner en même temps. Lancer l’un pendant que l’autre tourne propose : arrêter l’autre, garder les deux ou annuler.', 'Sleep and feed are independent and can run together. Starting one while the other runs offers: stop the other, keep both, or cancel.'],
      ['Un chrono continue quand on revient à l’accueil ; sa carte affiche le temps en cours et un toucher ramène au chrono.', 'A timer keeps running on the home screen; its card shows the running time and a tap brings the timer back.'],
      ['Enregistrer une entrée n’écrit rien dans le presse-papiers ; le message dit seulement « … enregistré ✓ ».', 'Saving an entry writes nothing to the clipboard; the message only says “… saved ✓”.']
    ] },
    { key: 'profile', t: ['Profils et enfants', 'Profiles and children'], r: [
      ['Chaque enfant a son profil (prénom, date de naissance, sexe) et ses propres entrées, archives, chronos et réglages ; seuls la langue et les guides sont communs.', 'Each child has a profile (first name, date of birth, sex) and their own entries, archive, timers and settings; only the language and the guides are shared.'],
      ['Toucher le prénom en haut de l’accueil ouvre la liste des enfants : changer d’enfant, modifier le profil, ajouter un enfant.', 'Tapping the name at the top of the home screen opens the list of children: switch child, edit the profile, add a child.'],
      ['Un chrono lancé pour un enfant continue pendant qu’on regarde un autre enfant (« ● chrono en cours » dans la liste).', 'A timer started for one child keeps running while another child is shown (“● timer running” in the list).'],
      ['Un nouvel enfant démarre sans entrée et avec les réglages par défaut. Le prénom est obligatoire ; la date de naissance (pas dans le futur) et le sexe sont facultatifs.', 'A new child starts with no entry and the default settings. The first name is required; the date of birth (not in the future) and the sex are optional.'],
      ['L’âge s’affiche en jours le 1er mois, puis en mois et jours jusqu’à 2 ans, puis en ans et mois.', 'The age shows in days the first month, then in months and days until 2 years, then in years and months.'],
      ['À la mise à jour, les données déjà saisies vont au premier enfant, et une fenêtre propose de remplir son profil (« Plus tard » possible).', 'On the update, the data already saved goes to the first child, and a window offers to fill in their profile (“Later” is possible).'],
      ['Supprimer un profil (dans sa fenêtre, s’il reste un autre enfant) efface définitivement ses entrées, archives, chronos et réglages, après confirmation.', 'Deleting a profile (in its window, when another child remains) erases their entries, archive, timers and settings for good, after confirmation.'],
      ['Copier les données, l’export Excel et le transfert concernent l’enfant affiché ; un import va dans l’enfant affiché.', 'Copying the data, the Excel export and the transfer concern the child shown; an import goes to the child shown.']
    ] },
    { key: 'timers', t: ['Chronos', 'Timers'], r: [
      ['Heure de départ : − la recule et allonge le temps mesuré ; + l’avance et le raccourcit. Elle ne dépasse jamais « maintenant » et le temps ne devient jamais négatif.', 'Start time: − moves it earlier and lengthens the time; + moves it later and shortens it. It never passes “now” and the time never goes below zero.'],
      ['Timer (biberon seulement) : change seulement le temps affiché, l’heure de départ ne bouge pas.', 'Timer (bottle only): changes only the time shown, the start time does not move.'],
      ['Allaitement et dodo : pas de Timer ; l’heure de départ suit le sein ou la ligne en cours.', 'Breastfeed and sleep: no Timer; the start time follows the current side or line.'],
      ['Correction de 10 s : un changement (type de dodo, état, sein) fait moins de 10 s après le précédent le remplace au lieu d’ajouter une ligne.', '10-second fix: a change (sleep type, state, side) made less than 10 s after the previous one replaces it instead of adding a line.'],
      ['Bouton ↩ : annule le dernier changement (un seul à la fois) ; la ligne d’avant revient et continue.', '↩ button: undoes the last change (one at a time); the line before comes back and keeps going.'],
      ['Aucune ligne ne descend sous 0 min : un décalage s’arrête là.', 'No line goes below 0 min: a move stops there.'],
      ['Abandonner jette le chrono sans rien enregistrer.', 'Discard throws the timer away without saving anything.']
    ] },
    { key: 'resume', t: ['Reprendre un chrono', 'Resuming a timer'], r: [
      ['Une entrée arrêtée depuis moins de 20 min peut être reprise (compté depuis la vraie heure d’arrêt).', 'An entry stopped less than 20 min ago can be resumed (counted from the real stop time).'],
      ['Repas : il repart directement avec son temps. Dodo : une fenêtre propose d’ajouter le temps écoulé depuis l’arrêt, de reprendre sans ce temps, ou d’annuler.', 'Feed: it restarts right away with its time. Sleep: a window offers to add the time since the stop, resume without it, or cancel.'],
      ['Le dodo repris continue avec ses lignes : la dernière redevient la ligne en cours (type et état).', 'A resumed sleep keeps its lines: the last one becomes the current line again (type and state).'],
      ['Si un autre dodo tourne, la fenêtre prévient qu’il sera abandonné sans être enregistré.', 'If another sleep is running, the window warns that it will be discarded without being saved.'],
      ['Reprendre un allaitement reprend seulement ce sein ; l’autre reste enregistré à part.', 'Resuming a breastfeed resumes only that side; the other stays saved on its own.'],
      ['Une diversification, une couche ou un événement de santé ne se reprennent pas.', 'Solid food, diapers and health events cannot be resumed.']
    ] },
    { key: 'screen', t: ['Écran', 'Screen'], r: [
      ['L’écran reste allumé pendant un chrono ou un compte à rebours, tant que l’appli est au premier plan.', 'The screen stays on during a timer or a countdown while the app is in front.'],
      ['Après 10 s sans toucher (chrono repas ou dodo, compte à rebours), tout s’assombrit sauf le temps. La vraie luminosité du téléphone ne change pas.', 'After 10 s without touch (feed or sleep timer, countdown), everything dims except the time. The phone’s real brightness does not change.'],
      ['Page Dodo : l’écran devient noir, seul le chrono reste visible, pâle, et le premier toucher rallume seulement (aucun bouton n’est appuyé).', 'Sleep page: the screen turns black, only a faint timer stays, and the first touch only wakes the screen (no button is pressed).'],
      ['Page Dodo en plein écran : la barre du haut (heure, batterie) et les boutons Android sont cachés. Le navigateur ne l’autorise qu’après un toucher ; si on en sort (bouton précédent), le toucher suivant le remet. Quitter la page Dodo rend les barres.', 'Sleep page in full screen: the top bar (time, battery) and the Android buttons are hidden. The browser only allows it after a touch; if it is left (back button), the next touch brings it back. Leaving the Sleep page gives the bars back.'],
      ['Repas : le toucher rallume et appuie aussi sur le bouton touché.', 'Feed: the touch wakes the screen and also presses the button touched.'],
      ['Page Dodo : couleurs ambre et rouge très sombre, pour une lumière douce dans la chambre.', 'Sleep page: amber and very dark red colours, for a soft light in the bedroom.']
    ] },
    { key: 'sleep', t: ['Dodo et endormissement', 'Sleep and falling asleep'], r: [
      ['Une seule page et une seule entrée : tout ce qui se passe entre Lancer et Stop.', 'One page and one entry: everything between Start and Stop.'],
      ['Chaque ligne a un état (💤 Dodo = bébé dort, 👀 Endormissement = bébé est réveillé), un type et une heure de départ.', 'Each line has a state (💤 Sleep = baby sleeps, 👀 Falling asleep = baby is awake), a type and a start time.'],
      ['Le type est obligatoire pour lancer. L’interrupteur est sur Endormissement à l’ouverture de la page.', 'A type is required to start. The switch is on Falling asleep when the page opens.'],
      ['Changer de type ou basculer l’interrupteur pendant le chrono crée une nouvelle ligne à ce moment-là.', 'Changing the type or the switch while the timer runs starts a new line at that moment.'],
      ['Hiérarchie : Au sein > Bras = Portage > Couché. Remonter (ex. Couché → Bras) passe en Endormissement. Descendre ou rester au même niveau ne change pas l’état : on peut poser bébé encore en Endormissement pour qu’il finisse de s’endormir seul, puis basculer l’interrupteur sur Dodo.', 'Hierarchy: At the breast > In arms = Carrier > In bed. Going up (e.g. In bed → In arms) switches to Falling asleep. Going down or staying at the same level keeps the state: baby can be put down still falling asleep to finish alone, then flip the switch to Sleep.'],
      ['La somme des lignes est toujours égale à la durée du chrono.', 'The lines always add up to the length of the timer.'],
      ['−5 / +5 et −1 / +1 autour de l’heure déplacent le début de la ligne en cours ; la ligne d’avant s’ajuste. Avec une seule ligne, c’est le début du chrono qui bouge.', '−5 / +5 and −1 / +1 around the time move the start of the current line; the line before adjusts. With a single line, the start of the timer moves.'],
      ['Fenêtre d’une ligne (toucher son heure) : type, état, heure de départ, durée (la ligne suivante s’ajuste), suppression (son temps va à la ligne d’avant, à la suivante, ou est retiré du total).', 'Window of a line (tap its time): type, state, start time, length (the next line adjusts), delete (its time goes to the line before, the next one, or is removed).'],
      ['La durée d’un dodo (accueil, archives, statistiques, Excel, frise) est le total des lignes Dodo seulement.', 'The length of a sleep (home, archive, statistics, Excel, day plan) is the total of its Sleep lines only.'],
      ['« Dodo total » : temps en Dodo du chrono en cours. « Série commencée depuis » : depuis le début du premier dodo consécutif (5 min d’écart au plus).', '“Total sleep”: time asleep in the running timer. “Series started”: since the start of the first sleep in a row (5 min apart at most).'],
      ['De 19h30 à 6h00, un nouveau dodo démarre sur « Couché ».', 'From 7:30 PM to 6:00 AM, a new sleep starts on “In bed”.'],
      ['Dans ✎, chaque ligne a son état, son type et ses minutes.', 'In ✎, each line has its state, type and minutes.']
    ] },
    { key: 'countdown', t: ['Compte à rebours', 'Countdown'], r: [
      ['Bouton « ⏳ Compte à rebours » avant le lancement (durée réglable dans les paramètres, 15 min par défaut, de 1 à 180).', '“⏳ Countdown” button before the start (length in the settings, 15 min by default, 1 to 180).'],
      ['À la fin, le dodo démarre avec l’heure de fin comme heure de départ : la durée est exacte.', 'At the end, the sleep starts with the end time as its start time: the length is exact.'],
      ['Téléphone verrouillé, rien ne sonne ni ne démarre ; le dodo est lancé à la réouverture, avec la bonne heure. Au premier plan, le téléphone vibre à la fin.', 'With the phone locked nothing rings or starts; the sleep is started on reopening, with the right time. In front, the phone vibrates at the end.'],
      ['« Lancer maintenant » démarre tout de suite ; « Annuler » arrête le compte à rebours.', '“Start now” starts right away; “Cancel” stops the countdown.']
    ] },
    { key: 'feed', t: ['Repas', 'Feeds'], r: [
      ['Trois modes : biberon, allaitement, diversification (ce dernier seulement avant le lancement).', 'Three modes: bottle, breastfeed, solid food (the last one only before the start).'],
      ['Le type de repas par défaut (biberon ou allaitement) se règle dans les paramètres.', 'The default feed type (bottle or breastfeed) is set in the settings.'],
      ['Changer de mode remet le volume à zéro. Avant le lancement, le volume de chaque mode est gardé en mémoire ; une fois lancé, il est oublié.', 'Changing mode resets the volume. Before the start, each mode keeps its volume; once started, it is forgotten.'],
      ['Biberon : volume tapé ou par boutons (en-cas 20 à 80 ml, biberons 100 à 200 ml, ajustements ±5 et ±10).', 'Bottle: volume typed or with buttons (snack 20 to 80 ml, bottles 100 to 200 ml, ±5 and ±10 adjustments).'],
      ['Changer l’unité (ml / oz) convertit le volume en cours (arrondi à 0,5 oz).', 'Changing the unit (ml / oz) converts the current volume (rounded to 0.5 oz).'],
      ['Bouton 🩺 Santé : noter un événement de santé sans quitter le chrono.', '🩺 Health button: log a health event without leaving the timer.']
    ] },
    { key: 'breast', t: ['Allaitement', 'Breastfeeding'], r: [
      ['Aucun sein n’est présélectionné. Arrêter sans sein choisi ouvre une fenêtre qui oblige à choisir.', 'No side is preselected. Stopping without a side opens a window that asks for one.'],
      ['Toucher l’autre sein pendant le chrono commence une nouvelle ligne ; une ligne par sein, jamais plus de deux.', 'Tapping the other side while the timer runs starts a new line; one line per side, never more than two.'],
      ['Revenir sur un sein déjà pris reprend sa ligne, qui passe en dernier. Ex. : Gauche 8 min → Droit 6 min → Gauche 5 min donne Droit 6 min puis Gauche 13 min.', 'Going back to a side already used resumes its line, which moves last. E.g. Left 8 min → Right 6 min → Left 5 min gives Right 6 min then Left 13 min.'],
      ['Gros chrono : tout le temps passé sur le sein en cours. Début : première prise de ce sein.', 'Big timer: all the time on the current side. Start: the first time on that side.'],
      ['Chaque ligne montre son volume ; « — ml » veut dire que l’écart n’est pas encore connu.', 'Each line shows its volume; “— ml” means the gap is not known yet.'],
      ['Fenêtre d’un sein (toucher son heure) : heure de départ, durée (jusqu’à 0 min pour le sein en cours), volume, suppression (vers l’autre sein ou retiré du total). On ne peut pas y changer le sein.', 'Window of a side (tap its time): start time, length (down to 0 min for the current side), volume, delete (to the other side or removed). The side itself cannot be changed there.'],
      ['À l’enregistrement, chaque sein devient un allaitement à part (deux repas dans les statistiques).', 'When saved, each side becomes a breastfeed of its own (two feeds in the statistics).'],
      ['Passer au biberon pendant le chrono efface les lignes et les volumes des seins.', 'Switching to bottle while the timer runs clears the sides and their volumes.']
    ] },
    { key: 'breastQty', t: ['Quantité par défaut de l’allaitement', 'Default breastfeed amount'], r: [
      ['Calculée si rien n’a été tapé pour ce sein ; une quantité tapée à la main est toujours gardée.', 'Computed when nothing was typed for that side; an amount typed by hand is always kept.'],
      ['Écart : de la fin du dernier allaitement au même sein jusqu’au début de la ligne. Seules les minutes entières comptent.', 'Gap: from the end of the last breastfeed on the same side to the start of the line. Only whole minutes count.'],
      ['5h30 ou plus : 3 min ou moins 40 ml ; 4-5 : 60 ; 6-7 : 80 ; 8-9 : 100 ; 10-11 : 120 ; 12-13 : 140 ; 14 et plus : 160 ml.', '5h30 or more: 3 min or less 40 ml; 4-5: 60; 6-7: 80; 8-9: 100; 10-11: 120; 12-13: 140; 14 and more: 160 ml.'],
      ['2h à 5h30 : 3 min ou moins 20 ml ; 4-5 : 40 ; 6-7 : 60 ; 8-9 : 80 ; 10-11 : 100 ; 12-13 : 120 ; 14 et plus : 140 ml ; 16 min et plus au sein droit : 160 ml.', '2h to 5h30: 3 min or less 20 ml; 4-5: 40; 6-7: 60; 8-9: 80; 10-11: 100; 12-13: 120; 14 and more: 140 ml; 16 min and more on the right side: 160 ml.'],
      ['Moins de 2h : 5 min ou moins 20 ml ; 6-7 : 40 ; 8-9 : 60 ; 10-11 : 80 ; 12 et plus : 100 ml.', 'Under 2h: 5 min or less 20 ml; 6-7: 40; 8-9: 60; 10-11: 80; 12 and more: 100 ml.'],
      ['Aucun allaitement avant sur ce sein : à l’arrêt, une fenêtre demande l’écart (moins de 2h, 2h à 5h30, 5h30 ou plus, ne rien remplir).', 'No earlier breastfeed on that side: on stop, a window asks for the gap (under 2h, 2h to 5h30, 5h30 or more, leave empty).'],
      ['Toujours enregistrée en ml. Dans ✎, elle se recalcule quand on change la durée, le début, la fin ou le sein, sauf si elle a été tapée à la main.', 'Always saved in ml. In ✎ it is computed again when the length, start, end or side changes, unless it was typed by hand.']
    ] },
    { key: 'solid', t: ['Diversification', 'Solid food'], r: [
      ['Pas de chrono : l’heure est celle du toucher sur « Valider le repas » (modifiable ensuite).', 'No timer: the time is when “Save meal” is tapped (it can be edited later).'],
      ['Une ligne par aliment (deux par défaut, « + Ajouter un aliment »), avec une quantité libre facultative.', 'One line per food (two by default, “+ Add a food”), with an optional free amount.'],
      ['En tapant, jusqu’à 6 propositions (environ 200 aliments, plus ceux déjà saisis) ; un aliment absent de la liste se tape librement.', 'While typing, up to 6 suggestions (about 200 foods, plus those already typed); a food not in the list can be typed freely.'],
      ['Les 3 derniers repas différents sont proposés en tête ; un toucher remplit les lignes.', 'The last 3 different meals are offered at the top; a tap fills the lines.'],
      ['Il faut au moins un aliment ; les lignes vides sont ignorées.', 'At least one food is needed; empty lines are ignored.'],
      ['Une diversification n’entre ni dans la barre des repas, ni dans la frise, ni dans les graphiques, et ne se reprend pas.', 'Solid food is not part of the feed bar, the day plan or the charts, and cannot be resumed.']
    ] },
    { key: 'poop', t: ['Couches', 'Diapers'], r: [
      ['Choisir d’abord Pipi, Caca ou Pipi + caca (obligatoire). Rien n’est choisi à l’ouverture.', 'First pick Pee, Poop or Pee + poop (required). Nothing is picked when the window opens.'],
      ['Avec Caca ou Pipi + caca : taille (petit, moyen, gros, très gros) et consistance (liquide, purée, solide), toutes deux facultatives, et anomalie. Avec Pipi : rien d’autre.', 'With Poop or Pee + poop: size (small, medium, large, XL) and consistency (liquid, mushy, solid), both optional, and anomaly. With Pee: nothing else.'],
      ['Une couche Pipi + caca compte à la fois comme un pipi et comme un caca. Les cacas notés avant cette version restent des cacas.', 'A Pee + poop diaper counts both as a pee and as a poop. Poops logged before this version stay poops.'],
      ['Le contenu se change dans la fenêtre de modification (✎).', 'The content can be changed in the edit window (✎).'],
      ['Toucher une seconde fois un choix le retire.', 'Tapping a choice again removes it.'],
      ['La consistance peut être désactivée dans les paramètres ; celles déjà saisies sont gardées.', 'Consistency can be turned off in the settings; those already saved are kept.'],
      ['Anomalie : couleur, sang ou autre (avec précision).', 'Anomaly: colour, blood or other (with details).'],
      ['Enregistré à l’heure du toucher sur Valider.', 'Saved at the time Confirm is tapped.']
    ] },
    { key: 'health', t: ['Santé', 'Health'], r: [
      ['Régurgitation (lait, bébé RGO) et Toux : un toucher enregistre à l’heure actuelle.', 'Spit-up (milk, reflux baby) and Cough: one tap logs it at the current time.'],
      ['Vaccin : choix dans le calendrier vaccinal français 2026 (obligatoires, puis recommandés ou selon la situation, puis l’ancien méningocoque C à part), chaque groupe trié par l’âge de la 1re dose. Sous chaque vaccin, en petit : un ou deux noms commerciaux et les âges des doses. Ensuite, nom commercial et dose facultatifs. Le vaccin est obligatoire pour enregistrer.', 'Vaccine: pick from the 2026 French schedule (mandatory, then recommended or depending on the situation, then the former meningococcal C on its own), each group sorted by the age of the first dose. Under each vaccine, small: one or two brands and the ages of the doses. Then optional brand and dose. The vaccine is required to save.'],
      ['Médicament : sous le bouton 💊 de la fenêtre Santé, la dernière prise (tous médicaments) ; dans la fenêtre, dès que le nom est choisi, la dernière prise de ce médicament (« il y a 3 h 20 »).', 'Medicine: under the 💊 button of the Health window, the last dose (any medicine); in the window, once the name is chosen, the last dose of that medicine (“3 h 20 ago”).'],
      ['Paracétamol (Doliprane, Dafalgan, Efferalgan, Paracétamol… comptés ensemble) : un cadre orange prévient si la dernière prise date de moins de 6 h (avec l’heure de la prochaine prise possible) ou s’il y a déjà 4 prises sur les dernières 24 h. Repères de la notice de Doliprane 2,4 % suspension buvable (base de données publique des médicaments). On peut quand même enregistrer (« Enregistrer quand même »). Ce n’est pas un avis médical.', 'Paracetamol (Doliprane, Dafalgan, Efferalgan, Paracetamol… counted together): an orange box warns if the last dose was less than 6 h ago (with the time of the next possible dose) or if there are already 4 doses in the last 24 h. Guide from the Doliprane 2.4% oral suspension leaflet (French public medicines database). You can still save (“Save anyway”). This is not medical advice.'],
      ['Médicament : propositions en tapant, ou n’importe quel nom ; quantité libre facultative ; les 3 derniers médicaments sont proposés en tête.', 'Medicine: suggestions while typing, or any name; optional free amount; the last 3 medicines are offered at the top.'],
      ['Fièvre : température en °C facultative, entre 34 et 43 °C.', 'Fever: optional temperature in °C, between 34 and 43 °C.'],
      ['Vomi (nourriture digérée, maladie…) : taille petit, moyen ou gros, facultative. À ne pas confondre avec la régurgitation.', 'Vomit (digested food, illness…): size small, medium or large, optional. Not the same as spit-up.'],
      ['Mesure : poids (kg, 0,5 à 30), taille (cm, 30 à 130) et tour de tête (cm, 20 à 60), chacun facultatif mais au moins un. Enregistrée à l’heure actuelle ; la date se change avec ✎ (par exemple pour une mesure prise chez le médecin).', 'Measurement: weight (kg, 0.5 to 30), length (cm, 30 to 130) and head circumference (cm, 20 to 60), each optional but at least one. Saved at the current time; change the date with ✎ (for example for a measurement taken at the doctor’s).'],
      ['Les anciennes remarques (pleurs, grimaces, hoquet, réveil en pleurs) restent affichées mais ne sont plus proposées.', 'Old notes (crying, grimacing, hiccups, woke up crying) are still shown but no longer offered.']
    ] },
    { key: 'summary', t: ['Résumé pour le médecin', 'Summary for the doctor'], r: [
      ['S’ouvre avec « 🩺 Résumé pour le médecin » dans les statistiques. Il concerne l’enfant affiché, sur les 7, 14 ou 30 derniers jours (aujourd’hui compris).', 'Opens with “🩺 Summary for the doctor” in the statistics. It covers the child shown, over the last 7, 14 or 30 days (today included).'],
      ['Sommeil : heures de dodo par jour, dodos par jour, plus long dodo. Repas : biberons et lait par jour, tétées par jour et leur durée moyenne, repas de diversification, aliments mangés pour la première fois, allergènes donnés pour la 1re fois et réactions après un repas. Couches : pipis et cacas par jour, anomalies avec leur date. Santé : nombre de régurgitations et de toux, puis fièvres, vomis, médicaments et vaccins avec leur date.', 'Sleep: hours asleep per day, sleeps per day, longest sleep. Feeds: bottles and milk per day, breastfeeds per day and their average length, solid food meals, foods eaten for the first time, allergens given for the first time and reactions after a meal. Diapers: pees and poops per day, anomalies with their date. Health: number of spit-ups and coughs, then fevers, vomits, medicines and vaccines with their date.'],
      ['Les moyennes par jour sont calculées sur les jours de la période depuis la toute première entrée (un nouveau-né a moins de jours) ; la page le précise alors.', 'Daily averages are worked out over the days of the period since the very first entry (a newborn has fewer days); the page then says so.'],
      ['« Copier le résumé » copie le même contenu en texte simple, à coller dans un message.', '“Copy the summary” copies the same content as plain text, to paste into a message.']
    ] },
    { key: 'remind', t: ['Rappels', 'Reminders'], r: [
      ['Les rappels s’affichent en bandeau en haut de l’accueil, seulement quand l’appli est ouverte (pas de sonnerie ni de notification appli fermée). Tous sont désactivés par défaut : Réglages › 🔔 Rappels. Ils sont propres à chaque enfant.', 'Reminders show as banners at the top of the home screen, only while the app is open (no sound or notification when it is closed). All are off by default: Settings › 🔔 Reminders. They belong to each child.'],
      ['Vitamine D : à partir de l’heure choisie (10:00 par défaut), tant qu’aucun médicament « vitamine D » (Vitamine D, ZymaD, Adrigyl, Uvestérol D, Stérogyl) n’est noté ce jour-là. « Noter » ouvre la fenêtre Médicament remplie avec la dernière vitamine D donnée (nom et quantité).', 'Vitamin D: from the chosen time (10:00 by default), as long as no “vitamin D” medicine (Vitamin D, ZymaD, Adrigyl, Uvestérol D, Stérogyl) is logged that day. “Log” opens the Medicine window filled in with the last vitamin D given (name and amount).'],
      ['Paracétamol : après une prise, « prochaine prise possible à 21:55 » jusqu’à cette heure (6 h après la dernière prise, et pas avant que la plus ancienne de 4 prises en 24 h sorte des 24 h).', 'Paracetamol: after a dose, “next dose possible at 9:55 PM” until that time (6 h after the last dose, and not before the oldest of 4 doses in 24 h leaves the 24 h).'],
      ['Repas ou dodo en retard : quand la barre « moment idéal » correspondante passe la limite (zone rouge), même si la barre est masquée. Rien pendant un chrono dodo ou repas.', 'Late feed or sleep: when the matching “best time” bar goes past the limit (red zone), even if the bar is hidden. Nothing while a sleep or feed timer runs.'],
      ['× ferme un rappel jusqu’à ce qu’il change : vitamine D jusqu’au lendemain, paracétamol jusqu’à la prise suivante, retard jusqu’au prochain dodo ou repas.', '× closes a reminder until it changes: vitamin D until the next day, paracetamol until the next dose, late until the next sleep or feed.']
    ] },
    { key: 'allergy', t: ['Allergènes', 'Allergens'], r: [
      ['Les 14 allergènes à déclarer en Europe (gluten, crustacés, œuf, poisson, arachide, soja, lait, fruits à coque, céleri, moutarde, sésame, sulfites, lupin, mollusques) sont reconnus d’après le nom de chaque aliment d’un repas de diversification (ex. « yaourt » = lait, « flocons d’avoine » = gluten, « houmous » = sésame). Un plat préparé peut en contenir sans être reconnu.', 'The 14 allergens that must be declared in Europe (gluten, crustaceans, egg, fish, peanut, soy, milk, tree nuts, celery, mustard, sesame, sulphites, lupin, molluscs) are recognised from the name of each food of a solid-food meal (e.g. “yogurt” = milk, “oats” = gluten, “hummus” = sesame). A ready-made dish may contain some without being recognised.'],
      ['En tapant un aliment, la ligne en dessous indique l’allergène (« 🥚 Œuf · allergène »), avec « 1re fois » s’il n’a jamais été donné. Le repas enregistré porte le badge « ✨ 1re fois : œuf » (accueil et archives).', 'While typing a food, the line below shows the allergen (“🥚 Egg · allergen”), with “first time” if it was never given. The saved meal carries the badge “✨ First time: egg” (home screen and archive).'],
      ['Réaction : après le repas, ✎ sur le repas puis « Réaction » : rougeurs, boutons, vomi, diarrhée, gonflement, autre (avec un petit texte) ; plusieurs choix possibles. Elle s’affiche en rouge sur la ligne du repas.', 'Reaction: after the meal, ✎ on the meal then “Reaction”: redness, spots, vomiting, diarrhoea, swelling, other (with a short text); several choices possible. It shows in red on the meal’s line.'],
      ['La page « 🥚 Allergènes » (dans les statistiques) liste les 14 allergènes : date de la 1re fois et aliment, ou « Pas encore donné », et les réactions notées après un repas qui en contenait. Le résumé pour le médecin reprend les allergènes donnés pour la 1re fois et les réactions de la période.', 'The “🥚 Allergens” page (in the statistics) lists the 14 allergens: date of the first time and food, or “Not given yet”, and the reactions noted after a meal that contained it. The summary for the doctor shows the allergens given for the first time and the reactions in the period.'],
      ['Ce n’est pas un avis médical : en cas de réaction, demandez conseil au médecin.', 'This is not medical advice: after a reaction, ask the doctor.']
    ] },
    { key: 'growth', t: ['Croissance', 'Growth'], r: [
      ['S’ouvre avec « 📏 Croissance » dans les statistiques. Elle utilise les mesures notées dans Santé (accueil et archives) de l’enfant affiché.', 'Opens with “📏 Growth” in the statistics. It uses the measurements logged in Health (home screen and archive) of the child shown.'],
      ['Courbes OMS de 0 à 2 ans, différentes pour les filles et les garçons : sans date de naissance ou sans sexe dans le profil, les mesures sont listées sans courbe ni percentile.', 'WHO charts from 0 to 2 years, different for girls and boys: without a date of birth or sex in the profile, measurements are listed without a chart or percentile.'],
      ['Trois onglets : Poids, Taille, Tour de tête. Dernière mesure avec son percentile, puis la courbe : zone du 3e au 97e percentile, médiane (50e) en ligne pleine, 15e et 85e en pointillés, et les points de l’enfant.', 'Three tabs: Weight, Length, Head circumference. Last measurement with its percentile, then the chart: 3rd to 97th percentile area, median (50th) as a solid line, 15th and 85th dotted, and the child’s dots.'],
      ['Percentile : part des enfants du même âge et du même sexe qui ont une mesure plus petite. En dessous de 1 ou au-dessus de 99, il est affiché ainsi.', 'Percentile: share of children of the same age and sex with a smaller measurement. Below 1 or above 99, it is shown that way.'],
      ['Les percentiles peuvent un peu différer de ceux du carnet de santé français (courbes 2018). Repère, pas un avis médical.', 'Percentiles may differ a little from those of the French health record (2018 charts). A guide, not medical advice.']
    ] },
    { key: 'vaxbook', t: ['Carnet de vaccins', 'Vaccine book'], r: [
      ['S’ouvre avec « 📒 Carnet de vaccins » en bas de la fenêtre Santé. Il est calculé d’après la date de naissance de l’enfant affiché et les vaccins notés dans Santé (accueil et archives).', 'Opens with “📒 Vaccine book” at the bottom of the Health window. It is worked out from the date of birth of the child shown and the vaccines logged in Health (home screen and archive).'],
      ['Doses planifiées (calendrier 2026) : VRS avant le 1er hiver ; hexavalent et pneumocoque à 2, 4 et 11 mois ; rotavirus à 2 et 3 mois (et 4 mois avec RotaTeq) ; méningocoque B à 3, 5 et 12 mois ; méningocoques ACWY à 6 et 12 mois ; ROR à 12 mois et 16-18 mois ; rappel DTCaP à 6 ans.', 'Planned doses (2026 schedule): RSV before the first winter; hexavalent and pneumococcal at 2, 4 and 11 months; rotavirus at 2 and 3 months (and 4 months with RotaTeq); meningococcal B at 3, 5 and 12 months; meningococcal ACWY at 6 and 12 months; MMR at 12 months and 16-18 months; DTaP-IPV booster at 6 years.'],
      ['Bientôt : dans les 30 jours avant l’âge prévu. À faire : de l’âge prévu à 1 mois après (après la fin de la période pour le ROR 16-18 mois). En retard : au-delà.', 'Soon: within 30 days before the planned age. Due now: from the planned age to 1 month after (after the end of the period for MMR 16-18 months). Overdue: later.'],
      ['Une dose notée avec son numéro compte pour ce numéro ; sans numéro, elle compte pour la première dose pas encore faite.', 'A dose logged with its number counts for that number; without one, it counts as the first dose not done yet.'],
      ['Rotavirus après 6 mois et VRS après 1 an, s’ils ne sont pas faits : « Plus à faire » (voir avec le médecin).', 'Rotavirus after 6 months and RSV after 1 year, if not done: “No longer due” (ask the doctor).'],
      ['Les vaccins selon la situation (BCG, hépatite B seule, grippe, Covid, hépatite A, varicelle, méningocoque C) apparaissent seulement dans « Fait » quand ils sont notés.', 'Vaccines depending on the situation (BCG, hepatitis B alone, flu, Covid, hepatitis A, chickenpox, meningococcal C) only show in “Done” once logged.'],
      ['Sans date de naissance, seules les doses faites sont listées.', 'Without a date of birth, only the doses done are listed.'],
      ['Repère, pas un avis médical : le médecin peut adapter les dates. Enfant né avant 2025 : calendrier différent (méningocoque C), vérifier avec le carnet de santé.', 'A guide, not medical advice: the doctor may change the dates. Child born before 2025: different schedule (meningococcal C), check the health record.']
    ] },
    { key: 'edit', t: ['Modifier une entrée', 'Editing an entry'], r: [
      ['✎ ouvre la fenêtre de modification : date, heure, durée (boutons ±1 et ±5 min) et les détails de l’entrée.', '✎ opens the edit window: date, time, length (±1 and ±5 min buttons) and the details of the entry.'],
      ['« La durée modifie l’heure de fin » (réglage, actif par défaut). Désactivé : si début + durée ne correspondent plus à la fin, une fenêtre propose de continuer ou d’enregistrer tel quel.', '“Length changes the end time” (setting, on by default). Off: if start + length no longer match the end, a window offers to keep editing or save as is.'],
      ['Changer le type d’un événement de santé ne garde que les détails du nouveau type.', 'Changing the type of a health event keeps only the details of the new type.'],
      ['Dans les paramètres, un nombre hors limites est ignoré et reprend la dernière valeur valide.', 'In the settings, a number out of range is ignored and goes back to the last valid value.']
    ] },
    { key: 'archive', t: ['Archiver, supprimer', 'Archiving, deleting'], r: [
      ['« Tout archiver », « Effacer » (par carte) et glisser une entrée vers la droite retirent les entrées de l’accueil seulement.', '“Archive all”, “Clear” (per card) and swiping an entry right only take entries off the home screen.'],
      ['Elles restent dans les Archives, qui alimentent les statistiques et la frise.', 'They stay in the Archive, which feeds the statistics and the day plan.'],
      ['La suppression définitive se fait dans les Archives (bouton ×), entrée par entrée.', 'Deleting for good is done in the Archive (× button), one entry at a time.'],
      ['Archives : filtres par type et tri (récentes ou anciennes d’abord).', 'Archive: filters by type and sort order (newest or oldest first).']
    ] },
    { key: 'gauges', t: ['Barres « moment idéal »', '“Best time” bars'], r: [
      ['Barre dodo : temps depuis la fin de la dernière ligne Dodo. Barre repas : temps depuis la fin du dernier repas.', 'Sleep bar: time since the end of the last Sleep line. Feed bar: time since the end of the last feed.'],
      ['Zones : grise (trop tôt), verte (c’est le moment), orange (il est temps), rouge (limite dépassée).', 'Zones: grey (too early), green (right time), orange (about time), red (past the limit).'],
      ['Sieste courte : si le temps de dodo de la dernière série est de 35 min ou moins, chaque jalon est raccourci de 15 min.', 'Short nap: if the sleep time of the last series is 35 min or less, each milestone is 15 min shorter.'],
      ['Allongement du matin (réglage) : après le dodo de nuit (série commencée après l’heure « Dodo de nuit » ou avant 6h, finie avant midi), chaque jalon est allongé d’autant.', 'Morning extra (setting): after the night sleep (series started after the “night sleep” time or before 6 AM, ended before noon), each milestone is longer by that much.'],
      ['Pendant un chrono, la barre indique « Bébé dort » ou « Bébé mange ».', 'While a timer runs, the bar says “Baby is sleeping” or “Baby is eating”.'],
      ['Jalon RGO (réglage) : repère à 50 min après le repas, « Tenir bébé droit » puis « TummyTime OK ».', 'Reflux milestone (setting): mark 50 min after the feed, “Keep baby upright” then “Tummy time OK”.'],
      ['Chaque barre se désactive dans les paramètres ; sans barre, le cadre disparaît.', 'Each bar can be turned off in the settings; with none, the frame disappears.']
    ] },
    { key: 'plan', t: ['Scénario de la journée', 'Day plan'], r: [
      ['S’ouvre en touchant le cadre des barres. Colonne Dodo et colonne Repas ; la ligne rouge marque maintenant.', 'Opens by tapping the bars frame. Sleep column and Feed column; the red line marks now.'],
      ['Réel en couleurs pleines (endormissement en gris) ; prévu en gris et pointillés.', 'Real in full colours (falling asleep in grey); planned in grey with dotted lines.'],
      ['Début : fin du dodo de nuit ; fin : une heure après l’heure du dodo de nuit.', 'Start: end of the night sleep; end: one hour after the night sleep time.'],
      ['Prévision : au milieu de la zone verte après la fin du précédent, avec la durée moyenne des 14 derniers jours à ± 1 h.', 'Forecast: in the middle of the green zone after the previous one ends, with the average length of the last 14 days at ± 1 h.'],
      ['Rien de prévu qui chevauche la routine du soir ou le dodo de nuit ; aucun repas prévu après « Dernier repas hors routine ».', 'Nothing planned over the evening routine or the night sleep; no feed planned after “Last feed outside routine”.'],
      ['Un repas prévu pendant un dodo est décalé juste après.', 'A feed planned during a sleep moves right after it.']
    ] },
    { key: 'stats', t: ['Statistiques', 'Statistics'], r: [
      ['Barres des 7 derniers jours (sommeil, lait, couches) ; toucher un jour affiche le détail sur 24 h.', 'Bars of the last 7 days (sleep, milk, diapers); tap a day for its 24-hour detail.'],
      ['Couches : pour chaque jour, une barre jaune des pipis et une barre orange des cacas, côte à côte ; moyenne des pipis et des cacas par jour. La répartition sur la journée ne compte que les cacas.', 'Diapers: for each day, a yellow bar for pees and an orange bar for poops, side by side; average pees and poops per day. The distribution over the day only counts poops.'],
      ['Répartition par heure et durée / volume selon l’heure, sur 3 semaines.', 'Spread by hour and length / volume by time of day, over 3 weeks.'],
      ['Sommeil : temps de dodo seulement. Allaitements : comptés en ml seulement s’ils ont un volume.', 'Sleep: time asleep only. Breastfeeds: counted in ml only when they have a volume.'],
      ['La diversification n’apparaît pas dans les graphiques de repas. Les onces sont converties en ml.', 'Solid food is not in the feed charts. Ounces are converted to ml.']
    ] },
    { key: 'copy', t: ['Copies et export Excel', 'Copies and Excel export'], r: [
      ['« Copier les données » : Les lire (texte lisible), Un autre téléphone (texte codé) ou Pour un tableur (Excel). Seules les entrées de l’accueil sont copiées.', '“Copy all data”: To read (plain text), Another phone (coded text) or For a spreadsheet (Excel). Only home-screen entries are copied.'],
      ['« Copier les dodos », « Copier les repas », « Copier les couches », « Copier la santé » (en bas d’une carte ouverte) : toutes les entrées de ce type, celles de l’accueil et celles des archives, en texte lisible.', '“Copy sleep data”, “Copy feed data”, “Copy diaper data”, “Copy health data” (at the bottom of an open card): every entry of that type, on the home screen and in the archive, as plain text.'],
      ['Ordre : dodos, endormissements, repas, diversifications, couches, santé ; du plus ancien au plus récent.', 'Order: sleeps, falling asleep, feeds, solid food, poops, health; oldest first.'],
      ['Excel : une ligne par entrée, cases séparées par « ; », sans unités ; les cases vides sont gardées.', 'Excel: one line per entry, cells separated by “;”, no units; empty cells are kept.'],
      ['Dodo : « Dodo 44min;31/12;10:00;11:00;EB10:00;DB10:06;… » (E / D = état, C / P / S / B = type, puis l’heure de départ).', 'Sleep: “Sleep 44min;31/12;10:00;11:00;EB10:00;DB10:06;…” (E / D = state, C / P / S / B = type, then the start time).']
    ] },
    { key: 'transfer', t: ['Transfert entre téléphones', 'Transfer between phones'], r: [
      ['Téléphone A : Copier les données › Un autre téléphone, puis envoyer le message.', 'Phone A: Copy all data › Another phone, then send the message.'],
      ['Téléphone B : Paramètres › icône d’import en haut à droite, coller tout le message, puis Importer.', 'Phone B: Settings › import icon at the top right, paste the whole message, then Import.'],
      ['Seules les entrées de l’accueil sont envoyées (ni archives ni chronos en cours).', 'Only home-screen entries are sent (no archive, no running timer).'],
      ['Réimporter ne crée pas de doublon ; une entrée modifiée sur l’autre téléphone remplace l’ancienne. Les suppressions ne sont pas transmises.', 'Importing again adds no duplicate; an entry edited on the other phone replaces the old one. Deletions are not sent.']
    ] },
    { key: 'settings', t: ['Réglages', 'Settings'], r: [
      ['Les paramètres sont classés en 8 catégories qui se déplient d’un toucher : Enfant, Général, Dodo, Repas, Couches, Journée, Rappels, Saisie et données. Tous sont propres à l’enfant affiché, sauf la langue et les guides. Le nombre à côté d’une catégorie est son nombre de paramètres.', 'Settings are sorted in 8 categories that open with a tap: Child, General, Sleep, Feeds, Diapers, Day, Reminders, Entries and data. All belong to the child shown, except the language and the guides. The number next to a category is its number of settings.'],
      ['La recherche n’affiche que les paramètres dont le titre, l’explication, un champ ou la catégorie contient le texte tapé (accents et majuscules ignorés) ; leurs catégories s’ouvrent toutes seules. × efface la recherche, qui est aussi vidée à chaque ouverture des réglages.', 'The search shows only the settings whose title, explanation, a field or the category contains the text typed (accents and capitals ignored); their categories open by themselves. × clears the search, which is also emptied each time the settings open.'],
      ['Langue, unité (ml / oz) et type de repas par défaut.', 'Language, unit (ml / oz) and default feed type.'],
      ['Barres « moment idéal » : min, max et limite réglables ; les valeurs par défaut sont arbitraires, à adapter à bébé.', '“Best time” bars: min, max and limit can be set; the default values are arbitrary, adjust them to your baby.'],
      ['Routine du soir, dodo de nuit et dernier repas hors routine : utilisés par la frise et l’allongement du matin.', 'Evening routine, night sleep and last feed outside routine: used by the day plan and the morning extra.'],
      ['Guides : l’interrupteur relance chaque guide à la prochaine ouverture de son écran, puis se désactive seul ; le bouton ? relance le guide de l’écran.', 'Guides: the switch replays each guide the next time its screen opens, then turns itself off; the ? button replays the screen’s guide.']
    ] },
    { key: 'back', t: ['Bouton précédent', 'Back button'], r: [
      ['Précédent ferme d’abord la fenêtre ouverte, puis revient à la page d’avant ; il ne quitte l’appli que depuis l’accueil.', 'Back first closes the open window, then goes back to the previous page; it only leaves the app from the home screen.'],
      ['Pendant un guide, précédent ferme le guide.', 'During a guide, back closes the guide.'],
      ['Vue d’un jour (statistiques) : précédent revient aux 7 jours.', 'One-day view (statistics): back returns to the 7 days.'],
      ['Fenêtres d’une ligne (dodo, sein) et « Dernier allaitement… » : précédent les ferme, le chrono continue.', 'Windows of a line (sleep, side) and “Last breastfeed…”: back closes them, the timer keeps going.']
    ] },
    { key: 'data', t: ['Données', 'Data'], r: [
      ['Les données restent sur le téléphone ; rien n’est envoyé sur Internet.', 'The data stays on the phone; nothing is sent over the Internet.'],
      ['Chaque enfant a ses données à part sur le téléphone.', 'Each child’s data is kept apart on the phone.'],
      ['Pas de sauvegarde ni de synchronisation automatique : enregistrez vous-même une sauvegarde (Réglages › Saisie et données › Sauvegarde), ou utilisez le transfert.', 'No automatic backup or sync: save a backup yourself (Settings › Entries and data › Backup), or use the transfer.'],
      ['Sauvegarde : un fichier little-tracker-AAAA-MM-JJ.json dans Téléchargements, avec tous les enfants, leurs entrées, archives, chronos et réglages, et la langue.', 'Backup: a file little-tracker-YYYY-MM-DD.json in Downloads, with every child, their entries, archive, timers and settings, and the language.'],
      ['Restaurer : choisir le fichier ; une fenêtre montre sa date et les enfants qu’il contient ; « Tout remplacer » remplace TOUT le contenu de l’appli par la sauvegarde, puis l’appli se recharge. Si l’écriture échoue, rien n’est changé.', 'Restore: pick the file; a window shows its date and the children it holds; “Replace everything” replaces ALL the app’s content with the backup, then the app reloads. If writing fails, nothing is changed.'],
      ['Effacer les données de l’appli (ou la désinstaller) supprime tout.', 'Clearing the app’s data (or uninstalling it) deletes everything.']
    ] }
  ];
  const ruleCat = (k) => RULES.find(c => c.key === k);

  // one guide per screen: steps ({ s: selector of the element shown, or none for a centred bubble; keep: show it
  // centred when the element is missing }) then the rule categories reminded at the end
  const GUIDES = {
    home: { steps: [
      { t: ['Bienvenue dans Little Tracker ! Ce guide présente l’écran d’accueil. « Suivant » pour continuer, « Passer » pour le fermer.', 'Welcome to Little Tracker! This guide shows the home screen. “Next” to go on, “Skip” to close it.'] },
      { s: '.child-chip', t: ['Le profil de l’enfant : prénom et âge. Un toucher ouvre la liste des enfants : changer d’enfant, modifier le profil, ajouter un enfant.', 'The child’s profile: name and age. A tap opens the list of children: switch child, edit the profile, add a child.'] },
      { s: '.counts', t: ['Les compteurs : le nombre d’entrées de chaque carte sur l’accueil.', 'The counters: the number of entries of each card on the home screen.'] },
      { s: '.reminds', t: ['Les rappels (à activer dans les réglages) : vitamine D, paracétamol, repas ou dodo en retard. × ferme un rappel jusqu’à ce qu’il change.', 'Reminders (turned on in the settings): vitamin D, paracetamol, late feed or sleep. × closes a reminder until it changes.'] },
      { s: '.gauges', t: ['Le cadre « moment idéal » : le temps depuis le dernier dodo et le dernier repas. Zone verte = c’est le moment. Un toucher ouvre le scénario de la journée.', 'The “best time” frame: time since the last sleep and the last feed. Green zone = right time. A tap opens the day plan.'] },
      { s: '.card [data-a="openSleep"]', t: ['Carte Dodo : ouvre la page du dodo et de l’endormissement.', 'Sleep card: opens the sleep and falling-asleep page.'] },
      { s: '.card [data-a="openEat"]', t: ['Carte Repas : biberon, allaitement ou diversification.', 'Feed card: bottle, breastfeed or solid food.'] },
      { s: '.card [data-a="logPoop"]', t: ['Carte Couche : un toucher ouvre la fenêtre (pipi, caca ou les deux).', 'Diaper card: a tap opens the window (pee, poop or both).'] },
      { s: '.card [data-a="logObs"]', t: ['Carte Santé : régurgitation, toux, vaccin, médicament, fièvre, vomi.', 'Health card: spit-up, cough, vaccine, medicine, fever, vomit.'] },
      { s: '.card .row', t: ['Une entrée : ✎ pour la modifier, glisser vers la droite pour la retirer de l’accueil, « Reprendre » pour relancer un chrono arrêté depuis moins de 20 min.', 'An entry: ✎ to edit it, swipe right to take it off the home screen, “Resume” to restart a timer stopped less than 20 min ago.'] },
      { s: '.card-foot', t: ['Déplie la carte : toutes ses entrées, Copier et Effacer.', 'Opens the card: all its entries, Copy and Clear.'] },
      { s: '.stats-btn', t: ['Les statistiques.', 'The statistics.'] },
      { s: '.head-tools [data-a="openArchive"]', t: ['Les archives : toutes les entrées, même retirées de l’accueil.', 'The archive: every entry, even those taken off the home screen.'] },
      { s: '.head-tools [data-a="openSettings"]', t: ['Les paramètres, avec les guides et toutes les règles de l’appli.', 'The settings, with the guides and all the rules of the app.'] },
      { s: '.head-tools .help-btn', t: ['Le bouton ? relance le guide de l’écran où vous êtes, à tout moment.', 'The ? button replays the guide of the screen you are on, at any time.'] },
      { s: '[data-a="copyAll"]', t: ['Copier les données : pour les lire, pour un autre téléphone ou pour Excel.', 'Copy all data: to read, for another phone or for Excel.'] },
      { s: '[data-a="askDeleteAll"]', t: ['Tout archiver : vide l’accueil ; les entrées restent dans les Archives.', 'Archive all: clears the home screen; entries stay in the Archive.'] }
    ], rules: ['home', 'profile', 'gauges', 'resume', 'edit', 'archive', 'copy'] },
    sleep: { steps: [
      { t: ['Le dodo et l’endormissement se suivent sur cette seule page. Tout ce qui se passe entre Lancer et Stop donne une seule entrée.', 'Sleep and falling asleep follow each other on this single page. Everything between Start and Stop makes one entry.'] },
      { s: '.sleepn .clock', t: ['Le gros chrono : la durée de la ligne en cours.', 'The big timer: the length of the current line.'] },
      { s: '.sl-modes', t: ['Le type de dodo, obligatoire pour lancer. Pendant le chrono, toucher un autre type crée une nouvelle ligne.', 'The sleep type, required to start. While the timer runs, tapping another type starts a new line.'] },
      { s: '.sl-toggle', t: ['L’interrupteur : 💤 Dodo (bébé dort) ou 👀 Endormissement (bébé est réveillé). Pendant le chrono, le basculer crée une nouvelle ligne.', 'The switch: 💤 Sleep (baby sleeps) or 👀 Falling asleep (baby is awake). While the timer runs, flipping it starts a new line.'] },
      { t: ['Hiérarchie des types : Au sein > Bras = Portage > Couché. Remonter (ex. Couché → Bras) passe en Endormissement. Descendre garde l’état : bébé posé encore en Endormissement reste en Endormissement ; basculez l’interrupteur quand il dort.', 'Type hierarchy: At the breast > In arms = Carrier > In bed. Going up (e.g. In bed → In arms) switches to Falling asleep. Going down keeps the state: baby put down still falling asleep stays so; flip the switch once asleep.'] },
      { s: '.sl-start', keep: true, t: ['Pendant le chrono : −5 / +5 et −1 / +1 autour de l’heure de départ déplacent le début de la ligne en cours. Dessous : « Dodo total » et « Série commencée depuis ».', 'While the timer runs: −5 / +5 and −1 / +1 around the start time move the start of the current line. Below: “Total sleep” and “Series started”.'] },
      { s: '.sl-seq', keep: true, t: ['Pendant le chrono, les lignes : état, type, heure, durée. Toucher l’heure soulignée ouvre la fenêtre de la ligne. ↩ annule le dernier changement.', 'While the timer runs, the lines: state, type, time, length. Tap the underlined time to open the line’s window. ↩ undoes the last change.'] },
      { s: '.sleepn .ctas .cta', t: ['Lancer le chrono, puis Stop pour enregistrer.', 'Start the timer, then Stop to save.'] },
      { s: '[data-a="startCountdown"]', t: ['Compte à rebours : le dodo se lance tout seul à la fin.', 'Countdown: the sleep starts by itself at the end.'] },
      { s: '.sleepn .bar .discard', t: ['Abandonner : jette le chrono sans rien enregistrer.', 'Discard: throws the timer away without saving.'] },
      { t: ['Lumière douce : après 10 s sans toucher pendant le chrono, l’écran devient noir sauf le chrono. Le premier toucher rallume seulement, sans appuyer sur un bouton.', 'Soft light: after 10 s without touch while the timer runs, the screen turns black except the timer. The first touch only wakes it, without pressing a button.'] }
    ], rules: ['sleep', 'countdown', 'timers', 'screen'] },
    bottle: { steps: [
      { t: ['Le chrono repas, en mode biberon.', 'The feed timer, in bottle mode.'] },
      { s: '.modes', t: ['Le mode : biberon, allaitement, ou diversification (avant le lancement seulement).', 'The mode: bottle, breastfeed, or solid food (before the start only).'] },
      { s: '.milk-main', t: ['Le volume du biberon, à taper…', 'The bottle volume, to type…'] },
      { s: '.presets.snack', t: ['…ou en un toucher : un en-cas…', '…or in one tap: a snack…'] },
      { s: '.presets.bottle', t: ['…ou un biberon complet.', '…or a full bottle.'] },
      { s: '.mbumps', t: ['Les ajustements fins.', 'Fine adjustments.'] },
      { s: '.obs-quick', t: ['Noter un événement de santé (régurgitation…) sans quitter le chrono.', 'Log a health event (spit-up…) without leaving the timer.'] },
      { s: '.ctas .cta', t: ['Lancer le chrono. Ensuite : Stop, Pause, et les panneaux Timer (change le temps affiché) et Heure de départ.', 'Start the timer. Then: Stop, Pause, and the Timer panel (changes the time shown) and Start time panel.'] },
      { s: '.bar .discard', t: ['Abandonner : jette le chrono sans rien enregistrer.', 'Discard: throws the timer away without saving.'] },
      { t: ['Après 10 s sans toucher pendant le chrono, tout s’assombrit sauf le temps ; un toucher rallume.', 'After 10 s without touch while the timer runs, everything dims except the time; a touch brings it back.'] }
    ], rules: ['feed', 'timers', 'screen'] },
    breast: { steps: [
      { t: ['Le mode allaitement.', 'Breastfeed mode.'] },
      { s: '.sides', t: ['Choisissez le sein. Pendant le chrono, toucher l’autre sein crée une nouvelle ligne sans arrêter le chrono.', 'Pick the side. While the timer runs, tapping the other side starts a new line without stopping the timer.'] },
      { s: '.bseq', keep: true, t: ['Une ligne par sein (jamais plus de deux) : heure de début, durée et volume. Toucher l’heure ouvre la fenêtre du sein (heure, durée, volume, suppression).', 'One line per side (never more than two): start time, length and volume. Tap the time to open the side’s window (time, length, volume, delete).'] },
      { s: '.milk-main', t: ['Volume du sein en cours : calculé selon l’écart avec le dernier allaitement au même sein et la durée. Le taper le fige ; vider le champ revient au calcul.', 'Volume of the current side: computed from the gap since the last breastfeed on that side and the length. Typing it fixes it; clearing the field goes back to the computed one.'] },
      { s: '.mbumps', t: ['Ajustement de 20 ml.', '20 ml adjustment.'] },
      { s: '.ctas .cta', t: ['Lancer, puis Stop : chaque sein devient un allaitement à part.', 'Start, then Stop: each side becomes a breastfeed of its own.'] }
    ], rules: ['breast', 'breastQty'] },
    solid: { steps: [
      { t: ['La diversification : pas de chrono, l’heure est celle de la validation.', 'Solid food: no timer, the time is when you save.'] },
      { s: '.recent', t: ['Les 3 derniers repas différents : un toucher remplit les lignes.', 'The last 3 different meals: a tap fills the lines.'] },
      { s: '.ing-list', t: ['Une ligne par aliment, avec une quantité facultative. Des propositions s’affichent en tapant ; un aliment absent se tape librement.', 'One line per food, with an optional amount. Suggestions show while typing; a food not in the list can be typed freely.'] },
      { s: '.ing-list', t: ['Sous un aliment, l’allergène reconnu s’affiche (« 🥚 Œuf · allergène »), avec « 1re fois » s’il n’a jamais été donné. Une réaction se note ensuite sur le repas avec ✎.', 'Under a food, the allergen recognised shows (“🥚 Egg · allergen”), with “first time” if it was never given. A reaction is noted afterwards on the meal with ✎.'] },
      { s: '.ing-add', t: ['Ajouter une ligne.', 'Add a line.'] },
      { s: '.solid-save', t: ['Valider le repas (au moins un aliment).', 'Save the meal (at least one food).'] }
    ], rules: ['solid', 'allergy'] },
    poop: { steps: [
      { s: '.modal .dk-row', t: ['D’abord : Pipi, Caca ou Pipi + caca (obligatoire). Avec un caca, la taille, la consistance et l’anomalie apparaissent.', 'First: Pee, Poop or Pee + poop (required). With a poop, size, consistency and anomaly show up.'] },
      { s: '.modal .sizes', t: ['La taille du caca (facultative ; un second toucher la retire).', 'The size (optional; a second tap removes it).'] },
      { s: '.modal .cons-row', t: ['La consistance (si le réglage est actif).', 'The consistency (when the setting is on).'] },
      { s: '.modal .anom-row', t: ['Signaler une anomalie : couleur, sang ou autre.', 'Report an anomaly: colour, blood or other.'] },
      { s: '[data-a="confirmPoop"]', t: ['Valider : enregistré à l’heure actuelle.', 'Confirm: saved at the current time.'] }
    ], rules: ['poop'] },
    obs: { steps: [
      { s: '[data-a="obsKind"][data-v="spitup"]', t: ['Régurgitation (lait, bébé RGO) : un toucher enregistre tout de suite.', 'Spit-up (milk, reflux baby): one tap logs it right away.'] },
      { s: '[data-a="obsKind"][data-v="cough"]', t: ['Toux : un toucher enregistre tout de suite.', 'Cough: one tap logs it right away.'] },
      { s: '[data-a="obsKind"][data-v="vaccine"]', t: ['Vaccin : ouvre une fenêtre. Les vaccins sont triés par âge de la 1re dose, avec en petit un ou deux noms commerciaux et les âges des doses ; ensuite, nom commercial et dose facultatifs.', 'Vaccine: opens a window. Vaccines are sorted by the age of the first dose, with one or two brands and the ages of the doses in small; then optional brand and dose.'] },
      { s: '[data-a="obsKind"][data-v="med"]', t: ['Médicament : nom (propositions ou texte libre) et quantité facultative. La dernière prise s’affiche ; pour le paracétamol, un cadre prévient si la prise est trop proche (moins de 6 h) ou s’il y en a déjà 4 en 24 h.', 'Medicine: name (suggestions or free text) and optional amount. The last dose shows; for paracetamol, a box warns if the dose is too close (less than 6 h) or if there are already 4 in 24 h.'] },
      { s: '[data-a="obsKind"][data-v="fever"]', t: ['Fièvre : température facultative.', 'Fever: optional temperature.'] },
      { s: '[data-a="obsKind"][data-v="vomit"]', t: ['Vomi : taille facultative (différent de la régurgitation).', 'Vomit: optional size (not the same as spit-up).'] },
      { s: '[data-a="obsKind"][data-v="measure"]', t: ['Mesure : poids, taille et tour de tête, pour les courbes de croissance.', 'Measurement: weight, length and head circumference, for the growth charts.'] },
      { s: '[data-a="openVaxBook"]', t: ['Le carnet de vaccins : doses faites, à faire, en retard et à venir, d’après la date de naissance.', 'The vaccine book: doses done, due, overdue and to come, from the date of birth.'] }
    ], rules: ['health'] },
    allergy: { steps: [
      { t: ['Les 14 allergènes majeurs pour l’enfant affiché, d’après les repas de diversification (accueil et archives).', 'The 14 major allergens for the child shown, from the solid-food meals (home screen and archive).'] },
      { s: '.alg-list', t: ['Pour chacun : la date de la 1re fois et l’aliment, ou « Pas encore donné ». ✓ = déjà donné.', 'For each: the date of the first time and the food, or “Not given yet”. ✓ = already given.'] },
      { s: '.alg-reacts', t: ['Les réactions notées sur les repas (✎ sur le repas, puis « Réaction »).', 'The reactions noted on meals (✎ on the meal, then “Reaction”).'] }
    ], rules: ['allergy'] },
    summary: { steps: [
      { t: ['Le résumé de l’enfant affiché, à montrer ou envoyer au médecin.', 'The summary of the child shown, to show or send to the doctor.'] },
      { s: '.sm-days', t: ['Choisissez la période : 7, 14 ou 30 derniers jours.', 'Pick the period: last 7, 14 or 30 days.'] },
      { s: '.sm-copy', t: ['Copie le résumé en texte simple, à coller dans un message.', 'Copies the summary as plain text, to paste into a message.'] },
      { s: '.sm-sec', t: ['Une carte par thème : sommeil, repas, couches, santé.', 'One card per topic: sleep, feeds, diapers, health.'] }
    ], rules: ['summary'] },
    growth: { steps: [
      { t: ['La croissance de l’enfant affiché, d’après les mesures notées avec 📏 Mesure dans Santé.', 'The growth of the child shown, from the measurements logged with 📏 Measurement in Health.'] },
      { s: '.gr-fix', t: ['Il manque la date de naissance ou le sexe : complétez le profil pour voir les courbes.', 'The date of birth or sex is missing: complete the profile to see the charts.'] },
      { s: '.gr-tabs', t: ['Choisissez : poids, taille ou tour de tête.', 'Pick: weight, length or head circumference.'] },
      { s: '.gr-last', t: ['La dernière mesure, sa date, l’âge et son percentile.', 'The last measurement, its date, the age and its percentile.'] },
      { s: '.gr-chart', t: ['La courbe OMS de 0 à 2 ans avec les points de l’enfant.', 'The WHO chart from 0 to 2 years with the child’s dots.'] },
      { s: '.gr-list', t: ['Toutes les mesures, avec leurs percentiles. Pour en modifier une : ✎ dans la carte Santé ou les archives.', 'All measurements, with their percentiles. To change one: ✎ in the Health card or the archive.'] }
    ], rules: ['growth'] },
    vax: { steps: [
      { t: ['Le carnet de vaccins de l’enfant affiché, calculé d’après sa date de naissance et les vaccins notés dans Santé.', 'The vaccine book of the child shown, worked out from their date of birth and the vaccines logged in Health.'] },
      { s: '.vx-nobirth', t: ['Sans date de naissance, les dates prévues ne peuvent pas être calculées : ajoutez-la ici.', 'Without a date of birth, the due dates cannot be worked out: add it here.'] },
      { s: '.vx-sec', t: ['Les doses sont rangées : en retard, à faire, bientôt, à venir, puis faites.', 'Doses are sorted: overdue, due now, soon, later, then done.'] },
      { s: '.vx-row', t: ['Chaque ligne : le vaccin, la dose et la date prévue avec l’âge ; une fois faite, la date et le nom du vaccin.', 'Each line: the vaccine, the dose and the due date with the age; once done, the date and the vaccine name.'] },
      { s: '.vx-note', t: ['Un repère, pas un avis médical : le médecin peut adapter les dates.', 'A guide, not medical advice: the doctor may change the dates.'] }
    ], rules: ['vaxbook'] },
    graphs: { steps: [
      { s: '.graphs .tabs', t: ['Choisissez : sommeil, repas ou couches (pipis et cacas).', 'Pick: sleep, feeds or diapers (pees and poops).'] },
      { s: '[data-a="openSummary"]', t: ['Le résumé pour le médecin : sommeil, repas, couches et santé sur 7, 14 ou 30 jours, à copier.', 'The summary for the doctor: sleep, feeds, diapers and health over 7, 14 or 30 days, to copy.'] },
      { s: '[data-a="openAllergy"]', t: ['Les allergènes : les 14 allergènes majeurs, déjà donnés ou pas, et les réactions notées.', 'Allergens: the 14 major allergens, already given or not, and the reactions noted.'] },
      { s: '[data-a="openGrowth"]', t: ['La page Croissance : poids, taille et tour de tête sur les courbes OMS.', 'The Growth page: weight, length and head circumference on the WHO charts.'] },
      { s: '.graphs .summary', t: ['Le résumé des 7 derniers jours.', 'The summary of the last 7 days.'] },
      { s: '.graphs .bars', t: ['Un jour par barre : toucher une barre affiche le détail de ce jour sur 24 h.', 'One day per bar: tap a bar to see that day over 24 hours.'] },
      { t: ['Plus bas : la répartition par heure et la durée ou le volume selon l’heure, sur 3 semaines.', 'Further down: the spread by hour and the length or volume by time of day, over 3 weeks.'] }
    ], rules: ['stats'] },
    archive: { steps: [
      { t: ['Les archives : toutes les entrées, même celles retirées de l’accueil.', 'The archive: every entry, even those taken off the home screen.'] },
      { s: '.fchip', t: ['Filtrer par type.', 'Filter by type.'] },
      { s: '.sort-btn', t: ['Trier : récentes ou anciennes d’abord.', 'Sort: newest or oldest first.'] },
      { s: '.all-row button', t: ['× supprime l’entrée définitivement.', '× deletes the entry for good.'] }
    ], rules: ['archive'] },
    plan: { steps: [
      { t: ['Le scénario de la journée : ce qui s’est passé et ce qui est prévu.', 'The day plan: what happened and what is planned.'] },
      { s: '.plan-legend', t: ['Couleurs pleines = réel ; grisé = prévu.', 'Full colours = real; greyed = planned.'] },
      { s: '.plan-now', t: ['La ligne rouge marque maintenant.', 'The red line marks now.'] },
      { s: '.plan-blk.pred', t: ['Un dodo ou un repas prévu, au milieu de la zone verte de la barre.', 'A planned sleep or feed, in the middle of the bar’s green zone.'] },
      { s: '.plan-span.routine', t: ['La routine du soir puis le dodo de nuit (heures dans les paramètres).', 'The evening routine then the night sleep (times in the settings).'] }
    ], rules: ['plan'] },
    settings: { steps: [
      { t: ['Les paramètres, classés par catégorie. Ce guide passe en revue chaque paramètre, avec sa valeur par défaut.', 'The settings, sorted by category. This guide goes through every setting, with its default value.'] },
      { s: '.set-search', t: ['Tapez un mot pour n’afficher que les paramètres qui le contiennent (titre, explication, champ ou catégorie). × efface la recherche.', 'Type a word to show only the settings that contain it (title, explanation, field or category). × clears the search.'] },
      { s: '.set-cat-head', t: ['Une catégorie : un toucher la déplie ou la replie. Le nombre indique combien de paramètres elle contient.', 'A category: a tap opens or closes it. The number tells how many settings it holds.'] },
      { s: '.graphs .bar-icon', t: ['Raccourci pour importer les entrées envoyées par un autre téléphone.', 'Shortcut to import the entries sent from another phone.'] },
      { s: '[data-set="profile"]', open: 'child', t: ['👶 Enfant › Profil de l’enfant : prénom, date de naissance et sexe de l’enfant affiché. Les entrées et tous les réglages ci-dessous (sauf la langue) sont propres à cet enfant.', '👶 Child › Child profile: first name, date of birth and sex of the child shown. Entries and every setting below (except the language) belong to this child.'] },
      { s: '[data-set="children"]', open: 'child', t: ['Enfants : toucher un prénom pour l’afficher ; « + Ajouter un enfant » crée un profil avec les réglages par défaut.', 'Children: tap a name to show that child; “+ Add a child” creates a profile with the default settings.'] },
      { s: '[data-set="lang"]', open: 'general', t: ['⚙️ Général › Langue : français ou anglais. Par défaut : anglais.', '⚙️ General › Language: French or English. Default: English.'] },
      { s: '[data-set="unit"]', open: 'general', t: ['Unité de volume : ml ou oz. Changer d’unité convertit le volume en cours (arrondi à 0,5 oz). Par défaut : ml.', 'Volume unit: ml or oz. Changing the unit converts the current volume (rounded to 0.5 oz). Default: ml.'] },
      { s: '[data-set="guides"]', open: 'general', t: ['Guides d’utilisation : activé, chaque guide se relance une fois à la prochaine ouverture de son écran, puis l’interrupteur se désactive seul. Dessous, le lien vers toutes les règles de l’appli. Par défaut : désactivé.', 'User guides: on, each guide plays once more the next time its screen opens, then the switch turns itself off. Below, the link to all the rules of the app. Default: off.'] },
      { s: '[data-set="countdown"]', open: 'sleep', t: ['🌙 Dodo › Compte à rebours avant le dodo : ajoute le bouton ⏳ sur la page Dodo ; à la fin, le dodo se lance tout seul. Durée de 1 à 180 min. Par défaut : activé, 15 min.', '🌙 Sleep › Countdown before sleep: adds the ⏳ button on the Sleep page; at the end, the sleep starts by itself. Length 1 to 180 min. Default: on, 15 min.'] },
      { s: '[data-set="nap"]', open: 'sleep', t: ['Temps optimal avant la sieste : la barre du dodo sur l’accueil. Durée optimale min et max (zone verte) et limite max (zone rouge), de 1 à 600 min ; allongement du matin (0 à 240 min) ajouté après le dodo de nuit. Par défaut : activé, 90 / 120 / 150 min, allongement 0 min.', 'Best time before a nap: the sleep bar on the home screen. Best time from and to (green zone) and maximum limit (red zone), 1 to 600 min; morning extra (0 to 240 min) added after the night sleep. Default: on, 90 / 120 / 150 min, extra 0 min.'] },
      { s: '[data-set="feedDefault"]', open: 'feed', t: ['🍼 Repas › Type de repas par défaut : biberon ou allaitement, présélectionné à l’ouverture d’un repas. Par défaut : biberon.', '🍼 Feeds › Default feed type: bottle or breastfeed, preselected when a feed opens. Default: bottle.'] },
      { s: '[data-set="feedBar"]', open: 'feed', t: ['Temps optimal avant le repas : la barre des repas sur l’accueil, mêmes champs (1 à 600 min). Par défaut : activé, 120 / 180 / 210 min.', 'Best time before a feed: the feed bar on the home screen, same fields (1 to 600 min). Default: on, 120 / 180 / 210 min.'] },
      { s: '[data-set="rgo"]', open: 'feed', t: ['RGO (reflux) : ajoute un repère 50 min après le repas sur la barre des repas (« Tenir bébé droit » puis « TummyTime OK »). Par défaut : désactivé.', 'Reflux: adds a mark 50 min after the feed on the feed bar (“Keep baby upright” then “Tummy time OK”). Default: off.'] },
      { s: '[data-set="cons"]', open: 'poop', t: ['🧷 Couches › Consistance des cacas : propose liquide, purée ou solide dans la fenêtre Couche (avec un caca). Désactivée, celles déjà saisies sont gardées. Par défaut : activé.', '🧷 Diapers › Poop consistency: offers liquid, mushy or solid in the Diaper window (with a poop). When off, those already saved are kept. Default: on.'] },
      { s: '[data-set="routine"]', open: 'day', t: ['🌆 Journée › Routine du soir et dodo de nuit : début de la routine, heure du dodo de nuit et dernier repas hors routine. Utilisés par la frise et l’allongement du matin. Par défaut : 18:00 / 19:00 / 17:00.', '🌆 Day › Evening routine and night sleep: routine start, night sleep time and last feed outside the routine. Used by the day plan and the morning extra. Default: 6:00 PM / 7:00 PM / 5:00 PM.'] },
      { s: '[data-set="remVitD"]', open: 'remind', t: ['🔔 Rappels › Rappel vitamine D : un bandeau sur l’accueil à partir de l’heure choisie si aucune vitamine D n’est notée ce jour-là ; « Noter » ouvre la fenêtre Médicament remplie. Par défaut : désactivé, 10:00.', '🔔 Reminders › Vitamin D reminder: a banner on the home screen from the chosen time if no vitamin D is logged that day; “Log” opens the Medicine window filled in. Default: off, 10:00.'] },
      { s: '[data-set="remPara"]', open: 'remind', t: ['Rappel paracétamol : après une prise, l’heure de la prochaine prise possible, jusqu’à cette heure. Par défaut : désactivé.', 'Paracetamol reminder: after a dose, the time of the next possible dose, until that time. Default: off.'] },
      { s: '[data-set="remLate"]', open: 'remind', t: ['Rappel repas ou dodo en retard : quand une barre « moment idéal » passe en zone rouge. Par défaut : désactivé.', 'Late feed or sleep reminder: when a “best time” bar goes into the red zone. Default: off.'] },
      { s: '[data-set="durLink"]', open: 'data', t: ['✎ Saisie et données › La durée modifie l’heure de fin : activé, changer la durée dans ✎ déplace l’heure de fin ; désactivé, seule la durée change et une alerte prévient si les heures ne correspondent plus. Par défaut : activé.', '✎ Entries and data › Length changes the end time: on, changing the length in ✎ moves the end time; off, only the length changes and a warning shows if the times no longer match. Default: on.'] },
      { s: '[data-set="backup"]', open: 'data', t: ['Sauvegarde : enregistrer tout le contenu de l’appli dans un fichier (Téléchargements), ou restaurer un fichier, ce qui remplace tout après confirmation. Aucun rappel automatique.', 'Backup: save everything in the app to a file (Downloads), or restore a file, which replaces everything after confirmation. No automatic reminder.'] },
      { s: '[data-set="import"]', open: 'data', t: ['Importer des données : coller le message envoyé par un autre téléphone (« Copier les données » › « Un autre téléphone »). Réimporter ne crée pas de doublon.', 'Import data: paste the message sent from another phone (“Copy all data” › “Another phone”). Importing again adds no duplicate.'] }
    ], rules: ['settings', 'profile', 'transfer', 'back', 'data'] }
  };
  const GUIDE_KEYS = Object.keys(GUIDES);
  const helpBtn = (key, cls = '') => `<button class="help-btn${cls ? ' ' + cls : ''}" aria-label="${esc(gt().help)}" title="${esc(gt().help)}" ${attr('guide', key)}>?</button>`;

  // the guide of the screen shown (none while another window is open)
  const guideKey = () => {
    if (state.editDraft || state.switchPrompt != null || state.sidePrompt || state.deleteTarget != null || state.shareChoice || state.importOpen
      || state.posEdit || state.resumePrompt != null || state.fillPrompt || state.obsForm || state.rulesOpen || state.mismatchPrompt || state.childPicker || state.profileForm || state.restoreAsk) return null;
    if (state.poopPicker) return 'poop';
    if (state.obsPicker) return 'obs';
    const v = state.view;
    if (v === 'eat') { const t = state.timers.eat; return t ? (t.solid ? 'solid' : t.breast ? 'breast' : 'bottle') : null; }
    return GUIDES[v] ? v : null;
  };
  const maybeStartTour = () => {
    if (state.tour) return;
    const k = guideKey();
    if (state.tourHold && k && k !== state.tourHold) state.tourHold = null;
    if (k && k !== state.tourHold && !state.guidesSeen.includes(k)) state.tour = { key: k, i: 0, dir: 1 };
  };
  const tourSteps = (key) => [...GUIDES[key].steps, ...GUIDES[key].rules.map(r => ({ rules: r }))];
  const tourTarget = (sel) => {
    const el = sel ? root.querySelector(sel) : null;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? el : null;
  };
  const stepOk = (s) => !s.s || !!s.keep || !!s.open || !!tourTarget(s.s);
  const finishTour = () => {
    const k = state.tour && state.tour.key;
    state.tour = null;
    if (k && !state.guidesSeen.includes(k)) state.guidesSeen = [...state.guidesSeen, k];
    if (state.guidesAgain && GUIDE_KEYS.every(x => state.guidesSeen.includes(x))) state.guidesAgain = false;
  };
  const endTour = () => { finishTour(); set({}); };
  const tourGo = (d) => {
    const t = state.tour;
    if (!t) return;
    const steps = tourSteps(t.key);
    let i = t.i + d;
    while (i >= 0 && i < steps.length && !stepOk(steps[i])) i += d;
    if (i >= steps.length) return endTour();
    if (i < 0) return;
    state.tour = { ...t, i, dir: d };
    drawTour();
  };

  // the guide layer sits outside the app (the app is drawn again on each change): a dark veil with a hole
  // around the element explained, a pulsing ring, and a bubble with the text
  const tourEl = document.createElement('div');
  tourEl.id = 'tour';
  tourEl.innerHTML = '<div class="tour-hole"></div><div class="tour-bubble" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(tourEl);
  const tourHole = tourEl.firstChild, tourBubble = tourEl.lastChild;
  let tourShown = '';
  function drawTour() {
    const t = state.tour;
    if (!t) { tourEl.classList.remove('on'); tourShown = ''; return; }
    const steps = tourSteps(t.key);
    let i = t.i;
    while (i < steps.length && !stepOk(steps[i])) i++;
    if (i >= steps.length) { endTour(); return; }
    if (i !== t.i) state.tour = { ...t, i };
    // a settings step opens its category (and empties the search) before showing the setting
    if (steps[i].open && (state.setQuery || !state.setOpen[steps[i].open])) { state.setQuery = ''; state.setOpen = { ...state.setOpen, [steps[i].open]: true }; upd(); return; }
    const s = steps[i], g = gt(), id = `${t.key}:${i}:${state.lang}`;
    const shownSteps = steps.filter(stepOk), pos = shownSteps.indexOf(s), last = pos === shownSteps.length - 1;
    if (tourShown !== id) {
      tourShown = id;
      let body;
      if (s.rules) {
        const c = ruleCat(s.rules);
        body = `<div class="tour-kicker">📌 ${esc(g.remember)}</div><div class="tour-title">${esc(tx(c.t))}</div><ul class="tour-rules">${c.r.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul>`;
      } else body = `<div class="tour-text">${esc(tx(s.t))}</div>`;
      tourBubble.innerHTML = `${body}
        <div class="tour-dots">${shownSteps.map((x, k) => `<i class="${k === pos ? 'on' : ''}"></i>`).join('')}</div>
        <div class="tour-btns"><button class="tour-skip" data-t="skip">${esc(g.skip)}</button><span></span>
          ${pos > 0 ? `<button class="tour-prev" data-t="prev">${esc(g.prev)}</button>` : ''}
          <button class="tour-next" data-t="next">${esc(last ? g.done : g.next)}</button></div>`;
      tourBubble.classList.remove('pop', 'back'); void tourBubble.offsetWidth;
      tourBubble.classList.add('pop'); if (t.dir < 0) tourBubble.classList.add('back');
      tourBubble.scrollTop = 0;
    }
    tourEl.classList.add('on');
    const el = s.rules ? null : tourTarget(s.s);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 60) el.scrollIntoView({ block: 'center' });
    }
    requestAnimationFrame(() => placeTour(el));
  }
  function placeTour(el) {
    if (!state.tour) return;
    const W = window.innerWidth, H = window.innerHeight, pad = 6;
    const bw = Math.min(360, W - 24);
    tourBubble.style.width = `${bw}px`;
    tourBubble.style.left = `${(W - bw) / 2}px`;
    const bh = tourBubble.offsetHeight;
    if (!el) {
      Object.assign(tourHole.style, { left: `${W / 2}px`, top: `${H / 2}px`, width: '0px', height: '0px' });
      tourHole.classList.add('none');
      tourBubble.style.top = `${Math.max(12, (H - bh) / 2)}px`;
      return;
    }
    const r = el.getBoundingClientRect();
    const top = Math.max(4, r.top - pad), bottom = Math.min(H - 4, r.bottom + pad);
    Object.assign(tourHole.style, { left: `${Math.max(4, r.left - pad)}px`, top: `${top}px`, width: `${Math.min(W - 8, r.width + pad * 2)}px`, height: `${Math.max(0, bottom - top)}px` });
    tourHole.classList.remove('none');
    let by;
    if (H - bottom >= bh + 24) by = bottom + 14;
    else if (top >= bh + 24) by = top - 14 - bh;
    else by = Math.max(12, H - bh - 12);
    tourBubble.style.top = `${by}px`;
  }
  tourEl.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-t]');
    if (!b) return;
    const k = b.dataset.t;
    if (k === 'next') tourGo(1); else if (k === 'prev') tourGo(-1); else endTour();
  });
  let tourRaf = 0;
  const tourReplace = () => { if (!state.tour || tourRaf) return; tourRaf = requestAnimationFrame(() => { tourRaf = 0; const t = state.tour; if (!t) return; const s = tourSteps(t.key)[t.i]; placeTour(s && !s.rules ? tourTarget(s.s) : null); }); };
  window.addEventListener('resize', tourReplace);
  window.addEventListener('scroll', tourReplace, true);

  // the "All the rules" window (opened from the settings)
  const rulesHtml = () => {
    if (!state.rulesOpen) return '';
    const g = gt();
    return modal(`<div class="modal-title">${esc(g.rulesTitle)}</div><div class="modal-body">${esc(g.rulesSub)}</div>
      <div class="rules-list">${RULES.map(c => `<details class="rule-cat"><summary>${esc(tx(c.t))}</summary><ul>${c.r.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul></details>`).join('')}</div>
      <button class="cancel-wide" ${attr('closeRules')}>${esc(g.close)}</button>`, 'rules-modal');
  };

  function render() {
    const ae = document.activeElement;
    const focus = ae && ae.id && root.contains(ae) ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
    const scrolls = [...root.querySelectorAll('.full, .modal, .sheet')].map(el => el.scrollTop);
    const winY = window.scrollY;
    maybeStartTour();
    const v = state.view;
    document.body.classList.toggle('sleepmode', v === 'sleep');   // soft colours, windows included
    root.innerHTML = homeHtml()
      + (v === 'sleep' || v === 'eat' ? timerHtml() : '')
      + (v === 'graphs' ? graphsHtml() : '')
      + (v === 'archive' ? archiveHtml() : '')
      + (v === 'settings' ? settingsHtml() : '')
      + (v === 'plan' ? planHtml() : '')
      + (v === 'vax' ? vaxBookHtml() : '')
      + (v === 'growth' ? growthHtml() : '')
      + (v === 'summary' ? summaryHtml() : '')
      + (v === 'allergy' ? allergyHtml() : '')
      + switchHtml() + resumeHtml() + sideHtml() + fillHtml() + posEditHtml() + shareHtml() + importHtml() + poopHtml() + obsHtml() + obsFormHtml() + deleteHtml() + editHtml() + mismatchHtml() + rulesHtml() + childPickerHtml() + profileFormHtml() + deleteChildHtml() + restoreHtml()
      + (state.toast ? `<div class="toast">${esc(state.toast)}</div>` : '');
    window.scrollTo(0, winY);
    [...root.querySelectorAll('.full, .modal, .sheet')].forEach((el, i) => { if (scrolls[i]) el.scrollTop = scrolls[i]; });
    if (planScroll && v === 'plan') {
      const f = root.querySelector('.full'), n = root.querySelector('.plan-now');
      if (f && n) f.scrollTop = Math.max(0, n.getBoundingClientRect().top - f.getBoundingClientRect().top + f.scrollTop - f.clientHeight / 3);
      planScroll = false;
    }
    if (focus) {
      const el = document.getElementById(focus.id);
      if (el) { el.focus(); try { el.setSelectionRange(focus.s, focus.e); } catch (e) {} }
    }
    syncWakeLock();
    syncFullscreen();
    syncIdle();
    syncHistory();
    drawTour();
  }

  // Dim everything except the running clock after 10 s without touch while a feed timer runs
  // and during the sleep countdown.
  // (A web page cannot lower the phone's real brightness, so the elements are darkened instead.)
  const IDLE_MS = 10000, IDLE_CD_MS = 10000;
  let idleTimer = null;
  const inCountdown = () => state.view === 'sleep' && countdownLeft() != null;
  const dimWanted = () => !state.tour && ((state.view === 'eat' && !!(state.timers.eat && state.timers.eat.running)) || (state.view === 'sleep' && isStarted('sleep')) || inCountdown());
  function wakeUi() {
    document.body.classList.remove('dimmed');
    clearTimeout(idleTimer);
    idleTimer = dimWanted() ? setTimeout(() => { if (dimWanted()) document.body.classList.add('dimmed'); }, inCountdown() ? IDLE_CD_MS : IDLE_MS) : null;
  }
  function syncIdle() {
    if (!dimWanted()) { document.body.classList.remove('dimmed'); clearTimeout(idleTimer); idleTimer = null; }
    else if (idleTimer === null) wakeUi();
  }
  // sleep page: while it is dark, the first touch only brings the screen back (no button is pressed by mistake).
  // (window capture runs before the listener below that removes the dark state)
  let swallowClick = false, swallowTimer = null;
  window.addEventListener('pointerdown', (ev) => {
    if (state.view !== 'sleep' || !document.body.classList.contains('dimmed')) return;
    ev.preventDefault(); ev.stopPropagation();
    wakeUi();
    swallowClick = true; clearTimeout(swallowTimer); swallowTimer = setTimeout(() => { swallowClick = false; }, 1000);
  }, { capture: true });
  window.addEventListener('click', (ev) => { if (swallowClick) { swallowClick = false; ev.preventDefault(); ev.stopPropagation(); } }, { capture: true });
  // a touch or button press anywhere brings everything back (the press still goes through, except on the sleep page)
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => document.addEventListener(ev, wakeUi, { capture: true, passive: true }));

  // Sleep page in full screen: the status bar (time, battery) and the Android buttons are hidden.
  // The browser only allows it right after a touch, so it is asked for on the touch that opens the page,
  // and again on the next touch if it was left (e.g. with the back button). Leaving the page ends it.
  let fsOurs = false;
  function syncFullscreen() {
    const d = document, el = d.documentElement;
    if (!el.requestFullscreen) return;
    if (state.view === 'sleep') {
      if (d.fullscreenElement || (navigator.userActivation && !navigator.userActivation.isActive)) return;
      try { el.requestFullscreen({ navigationUI: 'hide' }).then(() => { fsOurs = true; }, () => {}); } catch (e) {}
    } else if (fsOurs && d.fullscreenElement) {
      fsOurs = false;
      try { d.exitFullscreen().catch(() => {}); } catch (e) {}
    }
  }
  document.addEventListener('pointerup', () => { if (state.view === 'sleep' && !document.fullscreenElement) syncFullscreen(); }, { capture: true });

  // Keep the screen on while a feed or sleep timer is running (Screen Wake Lock API).
  // The browser drops the lock when the app is hidden, so it is asked for again on return.
  let wakeLock = null, wakeBusy = false;
  async function syncWakeLock() {
    if (!('wakeLock' in navigator) || wakeBusy) return;
    const running = (t) => !!(t && t.running);
    const want = (running(state.timers.eat) || running(state.timers.sleep) || running(state.timers.fall) || countdownLeft() != null) && document.visibilityState === 'visible';
    wakeBusy = true;
    try {
      if (want && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!want && wakeLock) {
        const w = wakeLock; wakeLock = null;
        await w.release();
      }
    } catch (e) { wakeLock = null; }
    wakeBusy = false;
  }
  document.addEventListener('visibilitychange', () => { checkCountdown(); syncWakeLock(); });
  window.addEventListener('pageshow', checkCountdown);
  window.addEventListener('focus', checkCountdown);

  // live-updating bits without a full re-render (keeps inputs and pickers intact)
  setInterval(() => {
    const live = (k, v) => root.querySelectorAll(`[data-live="${k}"]`).forEach(el => { if (el.textContent !== v) el.textContent = v; });
    checkCountdown();
    updateGauges();
    updateReminds();
    const cdl = countdownLeft();
    if (cdl != null) {
      live('sleep', cdSub(state.timers.sleep));
      if (state.view === 'sleep') live('clock', clockLabel(cdl));
    }
    const f = state.timers.fall;
    if (f && f.startedAt) {
      live('sleep', fallSub());
      if (state.view === 'fall') { live('clock', clockLabel(curPosMs(f))); live('since', sinceStartLabel(f)); live('series', seriesLabel(f)); live('seqcur', seqCurLabel(f)); }
    }
    ['sleep', 'eat'].forEach(type => {
      const a = state.timers[type];
      if (!a || !a.running) return;
      live(type, runningSub(a));
      if (state.view === type) {
        live('clock', clockLabel(type === 'sleep' ? curPosMs(a) : sideTimer(a) ? curLineMs(a) : elapsedMs(a)));
        live('since', sinceStartLabel(a));
        if (type === 'sleep') { live('seqcur', seqCurLabel(a)); live('series', seriesLabel(a)); live('dtotal', dTotalLabel(a)); }
        if (sideTimer(a)) {
          const ln = lineOf(a, a.side);
          live('bmin', `${Math.floor(ln.s / 60)} min`); live('bvol', lineVolText(a, ln));
          // the volume fields follow the rule while nothing is typed (not while the field is being typed in)
          const fields = [['milk', a.side], ['linevol', state.posEdit && state.posEdit.side]];
          fields.forEach(([id, k]) => {
            const el = document.getElementById(id), l2 = k && lineOf(a, k);
            if (el && l2 && document.activeElement !== el && !handVol(a, k)) { const v = lineVolValue(a, l2); if (el.value !== v) el.value = v; }
          });
          const lbl = root.querySelector('.tpanel.volume .tp-lbl');
          if (lbl) { const h = volumeTitle(a); if (lbl.innerHTML !== h) lbl.innerHTML = h; }
        }
      } else if (state.view === otherType(type)) {
        live('chip', clockLabel(elapsedMs(a)));
      }
    });
  }, 1000);

  // ---------- events ----------
  root.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a]');
    if (!el || !root.contains(el)) return;
    if (el.dataset.self && ev.target !== el) return;
    const fn = A[el.dataset.a];
    if (fn) fn(el.dataset.v);
  });
  // role="button" elements (the bars card) answer to Enter and Space like a button
  root.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.ing-sugg')) ev.preventDefault(); });
  root.addEventListener('focusout', (ev) => {
    if (ev.target.dataset && ev.target.dataset.i === 'ing_name') { const box = ev.target.parentElement.querySelector('.ing-sugg'); setTimeout(() => { if (box) box.hidden = true; }, 150); }
  });
  root.addEventListener('keydown', (ev) => {
    const i = ev.target.dataset && ev.target.dataset.i;
    if (ev.key === 'Enter' && (i === 'ing_name' || i === 'ing_qty')) {
      ev.preventDefault();
      const { scope, idx } = ev.target.dataset;
      const next = document.getElementById(i === 'ing_name' ? `ingq_${scope}_${idx}` : `ingn_${scope}_${+idx + 1}`);
      if (next) next.focus(); else ev.target.blur();
      return;
    }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role="button"][data-a]')) { ev.preventDefault(); ev.target.click(); }
  });
  root.addEventListener('change', (ev) => {
    const k = ev.target.dataset && ev.target.dataset.i;
    if (k && k.startsWith('num_')) ev.target.value = state[k.slice(4)];
  });
  root.addEventListener('input', (ev) => {
    const k = ev.target.dataset && ev.target.dataset.i;
    if (k && INPUTS[k]) INPUTS[k](ev.target.value, root, ev.target);
    if (k === 'milk') save();
  });

  // swipe right on a row to delete it
  let drag = null;
  root.addEventListener('pointerdown', (ev) => {
    const row = ev.target.closest('[data-swipe]');
    if (!row || ev.target.closest('button')) return;
    drag = { id: row.dataset.swipe, x0: ev.clientX, body: row.querySelector('.row-body'), dx: 0 };
    drag.body.style.transition = 'none';
  });
  window.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    drag.dx = Math.max(0, Math.min(120, ev.clientX - drag.x0));
    drag.body.style.transform = `translateX(${drag.dx}px)`;
  });
  const endDrag = () => {
    if (!drag) return;
    const d = drag; drag = null;
    d.body.style.transition = '';
    if (d.dx > 80) set({ logs: state.logs.filter(l => l.id !== d.id) });
    else d.body.style.transform = '';
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  checkCountdown();
  render();
  try { if (sessionStorage.getItem('ict_restored')) { sessionStorage.removeItem('ict_restored'); showToast(L().bkDone); } } catch (e) {}

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    // a new version took over: reload once so its files are used right away (not on the very first install)
    const hadWorker = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadWorker || reloaded) return;
      reloaded = true;
      location.reload();
    });
  }
})();
