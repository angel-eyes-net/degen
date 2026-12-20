/* Degen: catalogs, effects on the body, rites, achievements. Plain data, no logic. */
window.D = (() => {

/* Body regions drawn on the anatomy figure */
const REG = {
  brain:   'Brain',
  eyes:    'Eyes',
  mouth:   'Mouth & nose',
  lungs:   'Lungs',
  heart:   'Heart',
  liver:   'Liver',
  stomach: 'Stomach',
  gut:     'Gut',
  kidneys: 'Kidneys & bladder',
  muscles: 'Muscles',
  skin:    'Skin & temperature',
  bones:   'Bones'
};

/* Effects: [region, sign, text]. sign 1 = upside, -1 = cost, 0 = neutral sign.
   General harm-reduction level information, not medical advice. */
const FX = {
  alcohol: { n: 'Alcohol', fx: [
    ['brain', 1, 'Relaxation, social ease and euphoria at lower doses'],
    ['brain', -1, 'Slower reactions, poorer judgement, memory gaps at high doses'],
    ['brain', -1, 'Lower mood and anxiety the day after'],
    ['liver', -1, 'Does almost all the work of breaking alcohol down; heavy use builds fat in the liver'],
    ['stomach', -1, 'Irritates the stomach lining, nausea and vomiting at high doses'],
    ['kidneys', -1, 'Diuretic: you lose more water than you drink'],
    ['heart', -1, 'Raises heart rate and, with regular heavy use, blood pressure'],
    ['skin', 0, 'Flushing and a warm feeling while the body actually loses heat'],
    ['muscles', -1, 'Slows muscle recovery after training'],
  ]},
  weed: { n: 'Weed (smoked)', fx: [
    ['brain', 1, 'Euphoria, relaxation, laughter, music and food feel richer'],
    ['brain', -1, 'Short-term memory and focus dip; anxiety or paranoia at high THC'],
    ['eyes', 0, 'Red eyes as blood vessels widen'],
    ['mouth', -1, 'Dry mouth'],
    ['stomach', 1, 'Appetite comes back (the munchies), can ease nausea'],
    ['heart', -1, 'Heart rate rises for an hour or two'],
    ['lungs', -1, 'Smoke irritates the airways; cough and phlegm with regular use'],
    ['muscles', 1, 'Body feels loose and heavy'],
  ]},
  edible: { n: 'Weed (edible)', fx: [
    ['brain', 1, 'Long, body-heavy high'],
    ['brain', -1, 'Takes 30 to 120 minutes to hit; easy to take too much while waiting'],
    ['liver', 0, 'THC turns into a stronger form in the liver, which is why edibles hit harder'],
    ['stomach', 1, 'Big appetite'],
    ['heart', -1, 'Raised heart rate, sometimes a racing feeling'],
    ['mouth', -1, 'Dry mouth'],
  ]},
  nicotine: { n: 'Nicotine', fx: [
    ['brain', 1, 'Quick hit of calm and focus'],
    ['brain', -1, 'Strongly habit-forming; irritable and restless between doses'],
    ['heart', -1, 'Raises heart rate and blood pressure, narrows blood vessels'],
    ['lungs', -1, 'Smoke damages the airways and lungs over time (less so with pouches or vapes)'],
    ['mouth', -1, 'Gums, teeth and sense of taste suffer'],
    ['skin', -1, 'Less blood flow to the skin, ages it faster'],
  ]},
  mdma: { n: 'MDMA', fx: [
    ['brain', 1, 'Euphoria, closeness, empathy, music feels huge'],
    ['brain', -1, 'Serotonin drain: low mood two to four days later'],
    ['heart', -1, 'Raises heart rate and blood pressure'],
    ['skin', -1, 'Body temperature climbs, risk of overheating when dancing'],
    ['mouth', -1, 'Jaw clenching and teeth grinding'],
    ['eyes', 0, 'Big pupils, eye wobble'],
    ['kidneys', -1, 'Body holds on to water: drinking far too much is dangerous too (about 250 ml an hour when dancing)'],
    ['muscles', -1, 'Tension, aches the next day'],
  ]},
  cocaine: { n: 'Cocaine', fx: [
    ['brain', 1, 'Confidence, energy, talkative'],
    ['brain', -1, 'Short high, strong urge to redose, anxiety and paranoia'],
    ['heart', -1, 'Raises heart rate and blood pressure, strain on the heart; worse with alcohol'],
    ['mouth', -1, 'Damages the inside of the nose when snorted'],
    ['eyes', 0, 'Big pupils'],
    ['stomach', -1, 'Kills appetite'],
    ['skin', -1, 'Raises body temperature'],
  ]},
  speed: { n: 'Speed', fx: [
    ['brain', 1, 'Energy, focus, staying up for hours'],
    ['brain', -1, 'Anxiety, irritability, no sleep, crash afterwards'],
    ['heart', -1, 'Raises heart rate and blood pressure for many hours'],
    ['stomach', -1, 'No appetite'],
    ['mouth', -1, 'Dry mouth, jaw clenching'],
    ['muscles', -1, 'Restless, tense muscles'],
  ]},
  ketamine: { n: 'Ketamine', fx: [
    ['brain', 1, 'Floaty, dreamy, detached calm'],
    ['brain', -1, 'Confusion and dissociation; at high doses you cannot move or speak'],
    ['muscles', -1, 'Numbness and poor coordination: falls are a real risk'],
    ['kidneys', -1, 'Regular use can seriously damage the bladder'],
    ['stomach', -1, 'Nausea, worse when mixed with alcohol'],
    ['mouth', -1, 'Irritates the nose when snorted'],
  ]},
  lsd: { n: 'LSD', fx: [
    ['brain', 1, 'Visuals, awe, new ways of seeing things, introspection'],
    ['brain', -1, 'Anxiety or a hard trip; lasts 8 to 12 hours'],
    ['eyes', 0, 'Big pupils, patterns and colour shifts'],
    ['heart', -1, 'Mildly raised heart rate'],
  ]},
  shrooms: { n: 'Mushrooms', fx: [
    ['brain', 1, 'Visuals, laughter, connection with nature and people'],
    ['brain', -1, 'Anxiety or a hard trip, especially in the wrong setting'],
    ['stomach', -1, 'Nausea in the first hour'],
    ['eyes', 0, 'Big pupils, visuals'],
  ]},
  '2cb': { n: '2C-B', fx: [
    ['brain', 1, 'Visuals with a social, upbeat mood'],
    ['brain', -1, 'Strong dose differences between pills'],
    ['stomach', -1, 'Nausea at the start'],
    ['eyes', 0, 'Visuals and colour shifts'],
  ]},
  ghb: { n: 'GHB', fx: [
    ['brain', 1, 'Euphoria, disinhibition, like being drunk'],
    ['brain', -1, 'Tiny dose margin: drowsiness to passing out'],
    ['lungs', -1, 'Slows breathing, dangerously so with alcohol or other downers'],
    ['stomach', -1, 'Nausea and vomiting'],
  ]},
  nitrous: { n: 'Nitrous', fx: [
    ['brain', 1, 'Brief rush of giggles and dreaminess'],
    ['brain', -1, 'Dizziness; fainting if you stand'],
    ['lungs', -1, 'Lack of oxygen if you do not breathe air between balloons'],
    ['muscles', -1, 'Heavy use drains vitamin B12: tingling and numb hands and feet'],
  ]},
  benzos: { n: 'Benzos', fx: [
    ['brain', 1, 'Calm, less anxiety'],
    ['brain', -1, 'Memory loss, sedation; quickly habit-forming'],
    ['lungs', -1, 'Slowed breathing, dangerous with alcohol, GHB or opioids'],
    ['muscles', -1, 'Weak, poor coordination'],
  ]},
  caffeine: { n: 'Caffeine', fx: [
    ['brain', 1, 'Alert, sharper focus'],
    ['brain', -1, 'Jitters and anxiety at high doses, poorer sleep if late'],
    ['heart', -1, 'Slightly raised heart rate'],
    ['stomach', -1, 'More stomach acid'],
    ['muscles', 1, 'A small boost to training performance'],
  ]},
  sugar: { n: 'Sugary drink', fx: [
    ['brain', 1, 'Quick energy'],
    ['brain', -1, 'Energy crash an hour later'],
    ['mouth', -1, 'Hard on the teeth'],
    ['liver', -1, 'Lots of fructose to process'],
  ]},
  water: { n: 'Water', fx: [
    ['kidneys', 1, 'Keeps the kidneys flushing waste'],
    ['brain', 1, 'Fewer headaches, clearer thinking'],
    ['skin', 1, 'Helps the body control temperature'],
    ['muscles', 1, 'Better performance and fewer cramps'],
  ]},
  strength: { n: 'Strength training', fx: [
    ['muscles', 1, 'Muscles grow and get stronger'],
    ['bones', 1, 'Denser, stronger bones'],
    ['brain', 1, 'Better mood, less anxiety, deeper sleep'],
    ['heart', 1, 'Healthier blood pressure over time'],
    ['muscles', 0, 'Soreness one to two days later is normal'],
  ]},
  cardio: { n: 'Cardio', fx: [
    ['heart', 1, 'Stronger heart, lower resting heart rate'],
    ['lungs', 1, 'Better lung capacity and breathing'],
    ['brain', 1, 'Endorphins, sharper mood and focus'],
    ['muscles', 1, 'Endurance'],
    ['gut', 1, 'Helps digestion'],
  ]},
  food_clean: { n: 'Good meal', fx: [
    ['stomach', 1, 'Steady fuel, full for longer'],
    ['brain', 1, 'Steady energy and mood'],
    ['muscles', 1, 'Protein for repair and growth'],
    ['gut', 1, 'Fibre feeds the gut'],
  ]},
  food_junk: { n: 'Junk food', fx: [
    ['brain', 1, 'Comfort, it tastes great'],
    ['brain', -1, 'Sluggish afterwards'],
    ['stomach', 0, 'Heavy, fast to digest, hungry again soon'],
    ['heart', -1, 'Lots of salt and saturated fat'],
    ['gut', -1, 'Little fibre'],
  ]},
  sleep: { n: 'Sleep', fx: [
    ['brain', 1, 'Memory, mood and focus reset'],
    ['muscles', 1, 'Most muscle repair happens asleep'],
    ['heart', 1, 'Heart rate and blood pressure drop and recover'],
    ['skin', 1, 'Skin repairs itself'],
  ]},
  sex: { n: 'Sex', fx: [
    ['brain', 1, 'Oxytocin and endorphins: closeness, less stress, better sleep after'],
    ['heart', 1, 'Light cardio: heart rate climbs for a while'],
    ['muscles', 1, 'Tension released, body relaxes'],
    ['kidneys', 0, 'Peeing afterwards lowers the chance of a urinary tract infection'],
    ['skin', 0, 'Without a condom there is a risk of STIs: test regularly with new partners'],
  ]},
  solo: { n: 'Solo', fx: [
    ['brain', 1, 'Stress relief and a mood lift, helps you fall asleep'],
    ['muscles', 1, 'Tension released'],
    ['heart', 0, 'Short rise in heart rate'],
  ]},
  gamble: { n: 'Gambling', fx: [
    ['brain', 1, 'Thrill and anticipation'],
    ['brain', -1, 'The urge to chase losses; near misses feel like almost-wins'],
    ['heart', -1, 'Racing pulse and stress when stakes are high'],
    ['stomach', -1, 'Knot in the stomach after a loss'],
  ]},
};

/* Category definitions for the log */
const CAT = {
  alc:   { n: 'Alcohol',    col: '#b3261e', fx: 'alcohol', vice: 1 },
  weed:  { n: 'Weed',       col: '#6f8a3c', fx: 'weed', vice: 1 },
  drug:  { n: 'Substances', col: '#8a5a9c', vice: 1 },
  nic:   { n: 'Nicotine',   col: '#8a7a5c', fx: 'nicotine', vice: 1 },
  bet:   { n: 'Gambling',   col: '#c49a3a', fx: 'gamble', vice: 1 },
  gym:   { n: 'Training',   col: '#c9bfa6' },
  food:  { n: 'Food',       col: '#a8743c' },
  bev:   { n: 'Drinks',     col: '#5f8fa3' },
  sleep: { n: 'Sleep',      col: '#6a6f9c', fx: 'sleep' },
  love:  { n: 'Intimacy',   col: '#a8566a' },
  mind:  { n: 'Mind',       col: '#d8ccb0' },
};
const ORDER = ['alc','weed','drug','nic','bet','gym','food','bev','sleep','love','mind'];

/* Hand-drawn glyphs (stroke paths, 24x24) */
const ICON = {
  alc:   'M8 3h8M9 3v5c-3 1-4 3-4 6v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6c0-3-1-5-4-6V3M5 13h14',
  weed:  'M12 21v-6M12 15c-1-4-1-8 0-12 1 4 1 8 0 12zM12 15c-3-2-6-3-9-3 2 3 5 4 9 3zM12 15c3-2 6-3 9-3-2 3-5 4-9 3zM12 15c-2-3-5-6-8-7 1 4 4 6 8 7zM12 15c2-3 5-6 8-7-1 4-4 6-8 7z',
  drug:  'M7.5 16.5l9-9a3.5 3.5 0 0 0-5-5l-9 9a3.5 3.5 0 0 0 5 5zM7 7l5 5',
  nic:   'M2 15h15v3H2zM17 15h3v3h-3M19 12c0-2-2-2-2-4s2-2 2-4M22 12c0-2-1.5-2-1.5-4',
  bet:   'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM12 9.5v5M10 12h4',
  gym:   'M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8',
  food:  'M4 11h16a8 8 0 0 1-16 0zM8 8c0-2 1-2 1-4M12 8c0-2 1-2 1-4M16 8c0-2 1-2 1-4',
  bev:   'M6 4h12l-1.5 16h-9zM6.5 9h11',
  sleep: 'M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z',
  mind:  'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  love:  'M9 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM15 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  plus:  'M12 4v16M4 12h16',
  body:  'M12 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 10h12M12 10v6M9 22l3-6 3 6M6 10l-2 6M18 10l2 6',
  book:  'M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z',
  coin:  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9 9.5c0-1.5 1.5-2 3-2s3 .5 3 2-1.5 2-3 2.5-3 1-3 2.5 1.5 2 3 2 3-.5 3-2',
  flame: 'M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z',
  eye:   'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
};

/* Presets for each category */
const PRE = {
  alc: [
    { n: 'Beer', std: 1, u: 'glass', d: '250–330 ml' },
    { n: 'Strong beer', std: 1.5, u: 'glass', d: '8%+' },
    { n: 'Wine', std: 1, u: 'glass', d: '100 ml' },
    { n: 'Shot', std: 1, u: 'shot', d: '35 ml' },
    { n: 'Mixed drink', std: 1, u: 'glass', d: 'spirit + mixer' },
    { n: 'Cocktail', std: 2, u: 'glass', d: '≈2 std' },
    { n: 'Cider', std: 1, u: 'bottle', d: '330 ml' },
    { n: 'Bottle of wine', std: 7, u: 'bottle', d: '750 ml' },
  ],
  weed: [
    { n: 'Hit', std: 1, u: 'hit', d: 'one pull' },
    { n: 'Joint', std: 4, u: 'joint', d: '≈4 hits' },
    { n: 'Spliff', std: 3, u: 'spliff', d: 'with tobacco' },
    { n: 'Bong', std: 2, u: 'bowl', d: '≈2 hits' },
    { n: 'Vape pull', std: 0.5, u: 'pull', d: 'dry herb / pen' },
    { n: 'Edible', std: 0, u: 'mg THC', d: 'enter mg', ask: 'mg THC', def: 10 },
  ],
  nic: [
    { n: 'Cigarette', std: 1, u: 'cig', d: 'factory' },
    { n: 'Rolled cig', std: 1, u: 'cig', d: 'rolling tobacco' },
    { n: 'Vape session', std: 1, u: 'session', d: '≈10 pulls' },
    { n: 'Pouch', std: 1, u: 'pouch', d: 'snus / zyn' },
    { n: 'Cigar', std: 2, u: 'cigar', d: '' },
  ],
  bev: [
    { n: 'Water', ml: 250, fx: 'water', d: 'glass' },
    { n: 'Water bottle', ml: 500, fx: 'water', d: '500 ml' },
    { n: 'Coffee', ml: 200, caf: 90, fx: 'caffeine', d: '≈90 mg' },
    { n: 'Espresso', ml: 40, caf: 65, fx: 'caffeine', d: '≈65 mg' },
    { n: 'Tea', ml: 250, caf: 40, fx: 'caffeine', d: '≈40 mg' },
    { n: 'Energy drink', ml: 250, caf: 80, fx: 'caffeine', sugar: 1, d: '≈80 mg' },
    { n: 'Soda', ml: 330, fx: 'sugar', sugar: 1, d: 'can' },
    { n: 'Juice', ml: 250, fx: 'sugar', sugar: 1, d: 'glass' },
    { n: 'Protein shake', ml: 300, d: 'post-gym' },
    { n: 'Milk', ml: 250, d: 'glass' },
    { n: 'Electrolytes', ml: 500, fx: 'water', d: 'rehydrate' },
  ],
};

/* Substances in the "Substances" list: key, name, usual unit */
const DRUGS = [
  ['mdma', 'MDMA', 'mg'], ['cocaine', 'Cocaine', 'line'], ['speed', 'Speed', 'line'], ['ketamine', 'Ketamine', 'bump'],
  ['lsd', 'LSD', 'µg'], ['shrooms', 'Mushrooms', 'g'], ['2cb', '2C-B', 'mg'], ['ghb', 'GHB', 'ml'],
  ['nitrous', 'Nitrous', 'balloon'], ['benzos', 'Benzos', 'pill'],
];
const UNITS = ['mg', 'g', 'µg', 'pill', 'line', 'bump', 'tab', 'balloon', 'ml', 'dose'];

const GYM = {
  kinds: [['strength', 'Strength'], ['cardio', 'Cardio'], ['sport', 'Sport'], ['walk', 'Walk'], ['mobility', 'Stretch / yoga']],
  lifts: ['Bench press', 'Squat', 'Deadlift', 'Overhead press', 'Pull-ups', 'Barbell row', 'Lat pulldown', 'Dips', 'Bicep curl', 'Tricep pushdown', 'Leg press', 'Lunges', 'Romanian deadlift', 'Lateral raise', 'Push-ups', 'Plank'],
  cardio: ['Run', 'Bike', 'Rowing', 'Stairs', 'Swim', 'Elliptical'],
  sports: ['Football', 'Boxing', 'Climbing', 'Basketball', 'Tennis', 'Padel', 'Martial arts'],
};

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Late-night munchies'];
const FOODS = ['Oats with fruit', 'Eggs on toast', 'Chicken and rice', 'Pasta', 'Salad', 'Sandwich', 'Soup', 'Stir-fry', 'Pizza', 'Burger and fries', 'Kebab', 'Döner', 'Kapsalon', 'Frikandel', 'Chips', 'Instant noodles', 'Yoghurt', 'Fruit', 'Sushi', 'Curry'];

const GAMES = ['Sports bet', 'Slots', 'Roulette', 'Blackjack', 'Poker', 'Crypto trade', 'Scratch card', 'Lottery', 'Bet with friends', 'Coin flip'];

const TAGS = ['Euphoric', 'Calm', 'Social', 'Giggly', 'Focused', 'Grateful', 'Horny', 'Anxious', 'Paranoid', 'Low', 'Foggy', 'Nauseous', 'Tired', 'Restless', 'Lonely', 'Angry'];

/* Level titles */
const TITLES = ['Husk', 'Wretch', 'Drifter', 'Scavenger', 'Survivor', 'Pilgrim', 'Lamplighter', 'Warden', 'Seer', 'Ascendant', 'Undying', 'Old One'];

/* XP per kind of entry: reward honest logging and looking after the body, never the amount taken */
const XP = { alc: 4, weed: 4, drug: 4, nic: 2, bet: 4, gym: 35, food: 8, bev: 2, sleep: 12, mind: 15, love: 8 };

const LOVE = {
  kinds: [['sex', 'Sex'], ['solo', 'Solo']],
  who: ['Partner', 'Someone new', 'Casual / regular', 'Ex'],
  prot: ['Condom', 'Other protection', 'None', 'Not relevant'],
};

/* Daily rites: id, name, test(dayEntries) */
const RITES = [
  { id: 'mind',  n: 'Look inward', d: 'Check in on your mind', t: es => es.some(e => e.c === 'mind') },
  { id: 'fed',   n: 'Feed the vessel', d: 'Log 3 meals', t: es => es.filter(e => e.c === 'food').length >= 3 },
  { id: 'water', n: 'Drink from the well', d: '2 litres of water', t: es => es.filter(e => e.c === 'bev' && e.fx === 'water').reduce((a, e) => a + (e.ml || 0), 0) >= 2000 },
  { id: 'move',  n: 'Move the flesh', d: 'Train, play or walk', t: es => es.some(e => e.c === 'gym') },
];
const RITE_XP = 20, ALL_RITES_XP = 40;

/* Achievements: id, name, description, test(ctx) where ctx has entries and helpers */
const ACH = [
  { id: 'first', n: 'First mark', d: 'Log anything', t: c => c.n >= 1 },
  { id: 'scribe', n: 'Scribe', d: 'Log 100 entries', t: c => c.n >= 100 },
  { id: 'chronicler', n: 'Chronicler', d: 'Log 500 entries', t: c => c.n >= 500 },
  { id: 'streak3', n: 'Three nights', d: 'Log something 3 days in a row', t: c => c.bestStreak >= 3 },
  { id: 'streak7', n: 'A week remembered', d: 'Log something 7 days in a row', t: c => c.bestStreak >= 7 },
  { id: 'streak30', n: 'The long vigil', d: 'Log something 30 days in a row', t: c => c.bestStreak >= 30 },
  { id: 'gym1', n: 'Iron in the blood', d: 'Log a training', t: c => c.count('gym') >= 1 },
  { id: 'gym10', n: 'Flesh hardened', d: '10 trainings', t: c => c.count('gym') >= 10 },
  { id: 'gym50', n: 'Unbreakable', d: '50 trainings', t: c => c.count('gym') >= 50 },
  { id: 'rites', n: 'Devout', d: 'Complete all four rites in a day', t: c => c.fullRiteDays >= 1 },
  { id: 'rites7', n: 'Zealot', d: 'Complete all rites on 7 days', t: c => c.fullRiteDays >= 7 },
  { id: 'well', n: 'Well-keeper', d: 'Drink 2 litres of water on 5 days', t: c => c.waterDays >= 5 },
  { id: 'mind10', n: 'Know thyself', d: '10 mind check-ins', t: c => c.count('mind') >= 10 },
  { id: 'session', n: 'The descent', d: 'Finish a session', t: c => c.runsDone >= 1 },
  { id: 'after', n: 'Morning light', d: 'Do a morning-after check-in', t: c => c.afters >= 1 },
  { id: 'plan', n: 'Word kept', d: 'Stick to your plan for a session', t: c => c.kept >= 1 },
  { id: 'clean7', n: 'Clean hands', d: '7 days without gambling after having gambled', t: c => c.count('bet') > 0 && c.daysSince('bet') >= 7 },
  { id: 'dry7', n: 'Dry spell', d: '7 days without alcohol after having drunk', t: c => c.count('alc') > 0 && c.daysSince('alc') >= 7 },
  { id: 'green', n: 'Fortune favours', d: 'Be up money on gambling overall', t: c => c.count('bet') >= 5 && c.betNet > 0 },
  { id: 'sleep', n: 'Dreamless', d: 'Log 8+ hours of sleep', t: c => c.entries.some(e => e.c === 'sleep' && e.h >= 8) },
  { id: 'chef', n: 'Hearth', d: 'Log 10 good meals', t: c => c.entries.filter(e => e.c === 'food' && e.q === 'clean').length >= 10 },
  { id: 'combo', n: 'All at once', d: 'Log 4 different kinds of things together', t: c => c.maxCombo >= 4 },
  { id: 'lvl5', n: 'Pilgrim', d: 'Reach level 6', t: c => c.level >= 6 },
];

return { REG, FX, CAT, ORDER, ICON, PRE, DRUGS, UNITS, GYM, MEALS, FOODS, GAMES, TAGS, LOVE, TITLES, XP, RITES, RITE_XP, ALL_RITES_XP, ACH };
})();
