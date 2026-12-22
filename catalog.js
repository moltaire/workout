/* Exercise catalogue. Data only: planning and progression rules belong in the engine.
   After editing, run: node tools/build-catalogue-doc.js  (checks this file and rebuilds docs/catalogue.md)

   Ladder:   ordered easy -> hard. `load: true` means its exercises take turns and progress by resistance.
             `main` ladders get two of three sessions; `stopgap` is used only when nothing else fits.
   Exercise: needs   equipment ids that must all be available (a floor and a wall are assumed)
             mode    'reps' or 'hold' (seconds)
             range   overrides the default 6-12 reps / 15-40 s
             sides   true if done once per side; reps and seconds are per side
             work    estimated seconds of work per set, both sides included
             basis   'guide'      = technique matches a source listed in src
                     'convention' = common coaching practice, no direct source found
             image   optional { file, author, licence, url }; none are used at present */

const EQUIPMENT = {
  counter:   'Kitchen counter or solid table (hands only)',
  chair:     'Sturdy chair or bench',
  dumbbell:  'Dumbbell',
  band:      'Long band',
  bandDoor:  'Door anchor that holds a band',
  ringsDoor: 'Rings on a door anchor (leaning only)',
  ringsFree: 'Freely hanging rings',
  bar:       'Pull-up bar',
};

const SETUPS = {
  home:   { name: 'Home',   has: ['counter', 'chair', 'dumbbell', 'band', 'ringsDoor'] },
  travel: { name: 'Travel', has: [] },
};

const ACE = 'https://www.acefitness.org/resources/everyone/exercise-library/';
const FEDB = 'https://github.com/yuhonas/free-exercise-db/blob/main/exercises/';
const SOURCES = {
  acePushup:   ['ACE: Perfecting the push-up', 'https://www.acefitness.org/resources/pros/expert-articles/7265/perfecting-the-push-up-for-all-levels/'],
  aceDiamond:  ['ACE: Diamond push-up', ACE + '56/diamond-push-up/'],
  aceRow:      ['ACE: Single-arm row', ACE + '126/single-arm-row/'],
  aceTrxRow:   ['ACE: TRX back row', ACE + '84/trx-reg-back-row/'],
  aceHighRow:  ['ACE: High row', ACE + '336/high-row/'],
  aceChin:     ['ACE: Chin-ups', ACE + '190/chin-ups/'],
  aceSquat:    ['ACE: Bodyweight squat', ACE + '135/bodyweight-squat/'],
  aceBulgarian:['ACE: Bulgarian split squat', ACE + '366/bulgarian-split-squat/'],
  aceStepUp:   ['ACE: Step-up', ACE + '28/step-up/'],
  aceBridge:   ['ACE: Glute bridge', ACE + '57/glute-bridge/'],
  acePlank:    ['ACE: Front plank', ACE + '32/front-plank/'],
  aceSidePlank:['ACE: Side plank, modified', ACE + '100/side-plank-modified/'],
  aceArms:     ['ACE: Arm circles', 'https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/217/arm-circles/'],
  ebben:       ['Ebben et al. 2011: push-up loads', 'https://ojs.ub.uni-konstanz.de/cpa/article/view/4457'],
};
const db = id => ['free-exercise-db: ' + id.replace(/_/g, ' '), FEDB + id + '.json'];

const LADDERS = {
  pushup:    { slot: 'push',  name: 'Push-up',            main: true },
  overhead:  { slot: 'push',  name: 'Pike to handstand push-up' },
  dbPress:   { slot: 'push',  name: 'Dumbbell press',     load: true },
  ringRow:   { slot: 'pull',  name: 'Ring row',           main: true },
  pullup:    { slot: 'pull',  name: 'Pull-up',            main: true },
  dbRow:     { slot: 'pull',  name: 'Dumbbell row',       load: true },
  bandPull:  { slot: 'pull',  name: 'Band pulling',       load: true },
  floorPull: { slot: 'pull',  name: 'Floor pulling (stopgap)', stopgap: true },
  squat:     { slot: 'legs',  pattern: 'squat', name: 'Squat to single leg', main: true },
  dbSquat:   { slot: 'legs',  pattern: 'squat', name: 'Loaded squat', load: true },
  hinge:     { slot: 'legs',  pattern: 'hinge', name: 'Bridge to leg curl', main: true },
  dbHinge:   { slot: 'legs',  pattern: 'hinge', name: 'Loaded hinge', load: true },
  front:     { slot: 'core',  name: 'Front of core',      main: true },
  side:      { slot: 'core',  name: 'Side of core',       main: true },
  legRaise:  { slot: 'core',  name: 'Leg raise' },
};

/* Strength exercises. Order within each ladder is the rung order. */
const STRENGTH = {
  pushup: [
    { id: 'wall-pushup', name: 'Wall push-up', work: 35, basis: 'convention', src: ['acePushup'],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Hands on the wall at chest height', 'Body in one straight line', 'Step further back to make it harder'] },
    { id: 'counter-pushup', name: 'Counter push-up', needs: ['counter'], work: 35, basis: 'guide', src: ['ebben', db('Incline_Push-Up')],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Check that the surface cannot slide or tip', 'Lower your chest to the edge', 'Keep hips and shoulders in line'] },
    { id: 'knee-pushup', name: 'Knee push-up', work: 35, basis: 'guide', src: ['acePushup', 'ebben'],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Straight line from knees to head', 'Lower your chest between your hands', 'Keep your hips from dropping'] },
    { id: 'chair-pushup', name: 'Chair push-up', needs: ['chair'], work: 35, basis: 'guide', src: ['ebben', db('Incline_Push-Up')],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Push the chair against a wall', 'Hands on the seat, feet back', 'Lower your chest to the seat'] },
    { id: 'pushup', name: 'Push-up', work: 35, basis: 'guide', src: ['acePushup', 'ebben', db('Pushups')],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Hands slightly wider than your shoulders', 'Squeeze your glutes, ribs down', 'Chest close to the floor, then press it away'] },
    { id: 'diamond-pushup', name: 'Diamond push-up', work: 35, basis: 'guide', src: ['aceDiamond', db('Push-Ups_-_Close_Triceps_Position')],
      muscles: ['triceps', 'chest', 'front shoulder'], cues: ['Hands together under your chest', 'Elbows slide back along your ribs', 'Move your hands apart if your wrists complain'] },
    { id: 'decline-pushup', name: 'Feet-raised push-up', needs: ['chair'], work: 35, basis: 'guide', src: ['ebben', db('Push-Ups_With_Feet_Elevated')],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Push the chair against a wall', 'Feet on the seat, hands on the floor', 'Do not let your lower back sag'] },
    { id: 'archer-pushup', name: 'Archer push-up', sides: true, range: [4, 8], work: 50, basis: 'convention', src: [],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Hands very wide', 'Lower towards one hand, the other arm straightens', 'Keep your hips level'] },
    { id: 'one-arm-pushup', name: 'One-arm push-up', sides: true, range: [3, 8], work: 50, basis: 'guide', src: [db('Single-Arm_Push-Up')],
      muscles: ['chest', 'triceps', 'front shoulder', 'abs'], cues: ['Feet wide for balance', 'Hand under your shoulder', 'Resist twisting on the way down'] },
  ],
  overhead: [
    { id: 'pike-pushup', name: 'Pike push-up', work: 35, basis: 'convention', src: [],
      muscles: ['shoulders', 'triceps'], cues: ['Hips high, body in an upside-down V', 'Lower your head in front of your hands', 'Press back up and away'] },
    { id: 'raised-pike-pushup', name: 'Feet-raised pike push-up', needs: ['chair'], range: [5, 10], work: 35, basis: 'convention', src: [],
      muscles: ['shoulders', 'triceps'], cues: ['Push the chair against a wall', 'Feet on the seat, hips above your shoulders', 'Lower slowly, head forward of your hands'] },
    { id: 'wall-handstand', name: 'Wall handstand hold', mode: 'hold', work: 35, basis: 'convention', src: [],
      muscles: ['shoulders', 'triceps', 'abs'], cues: ['Face the wall and walk your feet up', 'Push tall through your shoulders', 'Stop early enough to walk back down'] },
    { id: 'handstand-pushup', name: 'Wall handstand push-up', range: [3, 8], work: 30, basis: 'guide', src: [db('Handstand_Push-Ups')],
      muscles: ['shoulders', 'triceps'], cues: ['Soft surface under your head', 'Lower under control, never drop', 'Stop at least one rep before failure'] },
  ],
  dbPress: [
    { id: 'db-floor-press', name: 'One-arm floor press', needs: ['dumbbell'], sides: true, work: 60, basis: 'guide', src: [db('Dumbbell_Floor_Press')],
      muscles: ['chest', 'triceps'], cues: ['Lie down with your knees bent', 'Lower until your upper arm touches the floor', 'Resist rolling to one side'] },
    { id: 'db-shoulder-press', name: 'One-arm shoulder press', needs: ['dumbbell'], sides: true, work: 60, basis: 'guide', src: [db('Dumbbell_One-Arm_Shoulder_Press')],
      muscles: ['shoulders', 'triceps'], cues: ['Stand tall, glutes tight', 'Press overhead without leaning back', 'Lower to shoulder height'] },
  ],
  ringRow: [
    { id: 'ring-row-high', name: 'Ring row, nearly upright', needs: ['ringsDoor'], work: 35, basis: 'guide', src: ['aceTrxRow', db('Inverted_Row_with_Straps')],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['Door fully shut and latched', 'Lean back slightly, body straight', 'Pull the rings to your ribs'] },
    { id: 'ring-row-mid', name: 'Ring row, 45° lean', needs: ['ringsDoor'], work: 35, basis: 'guide', src: ['aceTrxRow', db('Inverted_Row_with_Straps')],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['Door fully shut and latched', 'Walk your feet forward until you lean halfway', 'Shoulder blades together, hips up'] },
    { id: 'ring-row-low', name: 'Ring row, deep lean', needs: ['ringsDoor'], work: 35, basis: 'guide', src: ['aceTrxRow', db('Inverted_Row_with_Straps')],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['Door fully shut and latched', 'Lean as far as the door setup allows', 'Pause for a second at the top'] },
    { id: 'ring-row-archer', name: 'Archer ring row', needs: ['ringsDoor'], sides: true, range: [4, 8], work: 50, basis: 'convention', src: [],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['Door fully shut and latched', 'Pull with one arm, straighten the other', 'Start at a more upright angle'] },
  ],
  pullup: [
    { id: 'scap-pullup', name: 'Scapular pull-up', needs: ['bar'], work: 30, basis: 'guide', src: [db('Scapular_Pull-Up')],
      muscles: ['lats', 'lower traps'], cues: ['Hang with straight arms', 'Pull only your shoulders down', 'Hold briefly, then release slowly'] },
    { id: 'negative-pullup', name: 'Slow lowering pull-up', needs: ['bar', 'chair'], range: [3, 6], work: 40, basis: 'convention', src: [],
      muscles: ['lats', 'biceps', 'upper back'], cues: ['Step up so your chin is over the bar', 'Lower for 3 to 5 seconds', 'Step up again, do not jump'] },
    { id: 'band-pullup', name: 'Band-assisted pull-up', needs: ['bar', 'band'], work: 35, basis: 'guide', src: [db('Band_Assisted_Pull-Up')],
      muscles: ['lats', 'biceps', 'upper back'], cues: ['Loop the band securely over the bar', 'Foot or knee in the band', 'Use a lighter band as you get stronger'] },
    { id: 'chinup', name: 'Chin-up', needs: ['bar'], range: [3, 10], work: 35, basis: 'guide', src: ['aceChin', db('Chin-Up')],
      muscles: ['lats', 'biceps', 'upper back'], cues: ['Palms facing you, shoulder width', 'Start by pulling your shoulders down', 'Full hang at the bottom'] },
    { id: 'pullup', name: 'Pull-up', needs: ['bar'], range: [3, 10], work: 35, basis: 'guide', src: [db('Pullups')],
      muscles: ['lats', 'upper back', 'biceps'], cues: ['Palms facing away', 'Pull your elbows towards your ribs', 'No swinging'] },
  ],
  dbRow: [
    { id: 'db-row', name: 'One-arm dumbbell row', needs: ['dumbbell'], sides: true, range: [8, 15], work: 60, basis: 'guide', src: ['aceRow', db('One-Arm_Dumbbell_Row')],
      muscles: ['lats', 'upper back', 'biceps'], cues: ['Support yourself with your free hand', 'Pull your elbow towards your hip', 'Keep your back flat and still'] },
  ],
  bandPull: [
    { id: 'band-row', name: 'Seated band row', needs: ['band'], range: [10, 20], work: 40, basis: 'convention', src: [],
      muscles: ['upper back', 'lats', 'biceps'], cues: ['Loop the band around your feet, check it cannot slip', 'Sit tall, knees slightly bent', 'Pull to your ribs, return slowly'] },
    { id: 'band-pull-apart', name: 'Band pull-apart', needs: ['band'], range: [10, 20], work: 35, basis: 'guide', src: [db('Band_Pull_Apart')],
      muscles: ['rear shoulder', 'upper back'], cues: ['Arms straight at chest height', 'Pull the band apart to your chest', 'Keep your shoulders away from your ears'] },
    { id: 'band-pulldown', name: 'Kneeling band pulldown', needs: ['band', 'bandDoor'], range: [10, 20], work: 40, basis: 'convention', src: [],
      muscles: ['lats', 'biceps'], cues: ['Anchor at the top of a shut, latched door', 'Kneel and pull your elbows to your ribs', 'Let your arms go fully long at the top'] },
  ],
  floorPull: [
    { id: 'superman', name: 'Superman', range: [8, 15], work: 35, basis: 'guide', src: [db('Superman')],
      muscles: ['lower back', 'glutes', 'upper back'], cues: ['Lie face down, arms forward', 'Lift arms and legs slightly', 'Look at the floor, not ahead'] },
    { id: 'ytw', name: 'Y-T-W raise', range: [4, 10], work: 45, basis: 'convention', src: [],
      muscles: ['rear shoulder', 'lower traps', 'upper back'], cues: ['Lie face down, forehead on the floor', 'Raise your arms as a Y, a T, then a W', 'One round of all three is one rep'] },
    { id: 'snow-angel', name: 'Reverse snow angel', range: [6, 15], work: 45, basis: 'convention', src: [],
      muscles: ['upper back', 'rear shoulder', 'lats'], cues: ['Lie face down, arms hovering', 'Sweep from overhead to your hips', 'Never let your hands touch the floor'] },
  ],
  squat: [
    { id: 'chair-squat', name: 'Squat to chair', needs: ['chair'], range: [8, 15], work: 40, basis: 'convention', src: ['aceSquat'],
      muscles: ['quads', 'glutes'], cues: ['Reach your hips back to the seat', 'Touch it lightly, do not drop', 'Stand up through your whole foot'] },
    { id: 'squat', name: 'Squat', range: [10, 20], work: 45, basis: 'guide', src: ['aceSquat', db('Bodyweight_Squat')],
      muscles: ['quads', 'glutes'], cues: ['Feet about shoulder width', 'Knees follow your toes', 'As deep as you can with heels down'] },
    { id: 'split-squat', name: 'Split squat', sides: true, range: [8, 15], work: 65, basis: 'convention', src: ['aceBulgarian'],
      muscles: ['quads', 'glutes'], cues: ['Long stance, feet stay put', 'Drop your back knee straight down', 'Push through your front foot'] },
    { id: 'bulgarian-split-squat', name: 'Bulgarian split squat', needs: ['chair'], sides: true, work: 60, basis: 'guide', src: ['aceBulgarian'],
      muscles: ['quads', 'glutes'], cues: ['Back foot on the chair', 'Lower straight down under control', 'Hold the dumbbell to add weight'] },
    { id: 'shrimp-squat', name: 'Shrimp squat', sides: true, range: [3, 8], work: 55, basis: 'convention', src: [],
      muscles: ['quads', 'glutes'], cues: ['Hold one foot behind you', 'Lower that knee softly to the floor', 'Use a wall for balance if needed'] },
    { id: 'pistol-squat', name: 'Pistol squat', sides: true, range: [3, 8], work: 55, basis: 'convention', src: [],
      muscles: ['quads', 'glutes'], cues: ['One leg straight out in front', 'Sit down slowly, heel stays down', 'Use a wall for balance if needed'] },
  ],
  dbSquat: [
    { id: 'goblet-squat', name: 'Goblet squat', needs: ['dumbbell'], range: [8, 15], work: 45, basis: 'convention', src: ['aceSquat'],
      muscles: ['quads', 'glutes', 'upper back'], cues: ['Hold the dumbbell against your chest', 'Elbows inside your knees at the bottom', 'Stay tall as you stand up'] },
    { id: 'step-up', name: 'Dumbbell step-up', needs: ['dumbbell', 'chair'], sides: true, range: [8, 12], work: 65, basis: 'guide', src: ['aceStepUp', db('Dumbbell_Step_Ups')],
      muscles: ['quads', 'glutes'], cues: ['Whole foot on the seat, chair against a wall', 'Push with the top leg only', 'Step down slowly'] },
  ],
  hinge: [
    { id: 'glute-bridge', name: 'Glute bridge', range: [10, 20], work: 45, basis: 'guide', src: ['aceBridge', db('Butt_Lift_Bridge')],
      muscles: ['glutes', 'hamstrings'], cues: ['Heels close to your hips', 'Squeeze your glutes to lift', 'Stop before your lower back arches'] },
    { id: 'single-leg-bridge', name: 'Single-leg glute bridge', sides: true, range: [8, 15], work: 65, basis: 'guide', src: [db('Single_Leg_Glute_Bridge')],
      muscles: ['glutes', 'hamstrings'], cues: ['One foot down, the other leg up', 'Keep your hips level', 'Pause at the top'] },
    { id: 'sliding-leg-curl', name: 'Sliding leg curl', range: [5, 12], work: 45, basis: 'convention', src: [],
      muscles: ['hamstrings', 'glutes'], cues: ['Heels on a towel or socks on a smooth floor', 'Bridge up, slide your legs out slowly', 'Pull back in with your hips high'] },
    { id: 'single-sliding-leg-curl', name: 'Single-leg sliding curl', sides: true, range: [3, 8], work: 60, basis: 'convention', src: [],
      muscles: ['hamstrings', 'glutes'], cues: ['As the two-leg version, one leg lifted', 'Start with only sliding out', 'Stop if your hamstring cramps'] },
  ],
  dbHinge: [
    { id: 'db-rdl', name: 'Dumbbell Romanian deadlift', needs: ['dumbbell'], range: [8, 15], work: 45, basis: 'convention', src: [],
      muscles: ['hamstrings', 'glutes', 'lower back'], cues: ['Hold the dumbbell with both hands', 'Push your hips back, back flat', 'Go down until your hamstrings feel tight'] },
    { id: 'db-single-rdl', name: 'Single-leg Romanian deadlift', needs: ['dumbbell'], sides: true, work: 65, basis: 'convention', src: [],
      muscles: ['hamstrings', 'glutes', 'lower back'], cues: ['Back leg and torso move as one', 'Keep your hips square to the floor', 'Touch a wall lightly for balance'] },
  ],
  front: [
    { id: 'dead-bug', name: 'Dead bug', sides: true, range: [6, 12], work: 50, basis: 'guide', src: [db('Dead_Bug')],
      muscles: ['abs', 'hip flexors'], cues: ['Press your lower back into the floor', 'Lower opposite arm and leg', 'Only as far as your back stays down'] },
    { id: 'plank', name: 'Plank', mode: 'hold', range: [20, 45], work: 45, basis: 'guide', src: ['acePlank', db('Plank')],
      muscles: ['abs', 'glutes'], cues: ['Elbows under your shoulders', 'Squeeze your glutes, ribs down', 'Stop when your hips sag'] },
    { id: 'long-plank', name: 'Long-lever plank', mode: 'hold', work: 35, basis: 'convention', src: ['acePlank'],
      muscles: ['abs', 'glutes'], cues: ['As the plank, elbows further forward', 'Tuck your pelvis under', 'Small changes make a big difference'] },
    { id: 'hollow-hold', name: 'Hollow hold', mode: 'hold', work: 35, basis: 'convention', src: [],
      muscles: ['abs', 'hip flexors'], cues: ['Lower back pressed down throughout', 'Arms and legs long and low', 'Bend your knees to make it easier'] },
  ],
  side: [
    { id: 'knee-side-plank', name: 'Side plank from the knees', mode: 'hold', sides: true, work: 60, basis: 'guide', src: ['aceSidePlank'],
      muscles: ['obliques', 'glutes'], cues: ['Elbow under your shoulder', 'Lift your hips forward and up', 'Straight line from knee to head'] },
    { id: 'side-plank', name: 'Side plank', mode: 'hold', sides: true, work: 60, basis: 'guide', src: ['aceSidePlank', db('Side_Bridge')],
      muscles: ['obliques', 'glutes'], cues: ['Feet stacked or one in front', 'Hips high', 'Push the floor away'] },
    { id: 'star-side-plank', name: 'Side plank, top leg raised', mode: 'hold', sides: true, work: 55, basis: 'convention', src: [],
      muscles: ['obliques', 'glutes'], cues: ['Start in a solid side plank', 'Raise the top leg to hip height', 'Keep your hips from dropping'] },
  ],
  legRaise: [
    { id: 'reverse-crunch', name: 'Reverse crunch', range: [8, 15], work: 35, basis: 'guide', src: [db('Reverse_Crunch')],
      muscles: ['abs', 'hip flexors'], cues: ['Knees over your hips', 'Curl your hips off the floor', 'Lower slowly without swinging'] },
    { id: 'lying-leg-raise', name: 'Lying leg raise', range: [8, 15], work: 40, basis: 'convention', src: [db('Flat_Bench_Lying_Leg_Raise')],
      muscles: ['abs', 'hip flexors'], cues: ['Lower back stays on the floor', 'Lower your legs slowly', 'Bend your knees if your back lifts'] },
    { id: 'hanging-leg-raise', name: 'Hanging leg raise', needs: ['bar'], work: 35, basis: 'guide', src: [db('Hanging_Leg_Raise')],
      muscles: ['abs', 'hip flexors'], cues: ['Shoulders pulled down', 'Lift without swinging', 'Bend your knees to make it easier'] },
  ],
};

/* Finisher moves: easy to learn, no progression. impact 'high' can be switched off as a group. */
const FINISHERS = [
  { id: 'mountain-climber', name: 'Mountain climber', impact: 'low', basis: 'guide', src: [db('Mountain_Climbers')], cues: ['Hands under your shoulders', 'Drive your knees, hips stay low'] },
  { id: 'step-back-burpee', name: 'Step-back burpee', impact: 'low', basis: 'convention', src: [db('Burpees')], cues: ['Step back to a plank, step in, stand up', 'No jump, steady rhythm'] },
  { id: 'fast-squat', name: 'Fast squat', impact: 'low', basis: 'convention', src: ['aceSquat'], cues: ['Quick up, controlled down', 'Keep your heels on the floor'] },
  { id: 'reverse-lunge', name: 'Alternating reverse lunge', impact: 'low', basis: 'convention', src: [], cues: ['Step back softly', 'Push off your front foot'] },
  { id: 'shoulder-tap', name: 'Plank shoulder tap', impact: 'low', basis: 'convention', src: ['acePlank'], cues: ['Feet wide', 'Tap without rocking your hips'] },
  { id: 'jumping-jack', name: 'Jumping jack', impact: 'high', basis: 'guide', src: [db('Jumping_Jacks')], cues: ['Land softly', 'Find a rhythm you can keep'] },
  { id: 'burpee', name: 'Burpee', impact: 'high', basis: 'guide', src: [db('Burpees')], cues: ['Keep your back flat in the plank', 'Slow down before your form goes'] },
  { id: 'squat-jump', name: 'Squat jump', impact: 'high', basis: 'guide', src: [db('Freehand_Jump_Squat')], cues: ['Land quietly with soft knees', 'Reset before each jump'] },
];

const WARMUP = [
  { id: 'arm-circles', name: 'Arm circles', basis: 'guide', src: ['aceArms', db('Arm_Circles')], cues: ['Start small, grow bigger', 'Both directions'] },
  { id: 'cat-cow', name: 'Cat-cow', basis: 'convention', src: [db('Cat_Stretch')], cues: ['On hands and knees', 'Round and arch slowly with your breath'] },
  { id: 'hip-hinge', name: 'Hip hinge', basis: 'convention', src: [], cues: ['Hands on your hips, soft knees', 'Push your hips back, back flat'] },
  { id: 'inchworm', name: 'Inchworm', basis: 'guide', src: [db('Inchworm')], cues: ['Walk your hands out to a plank', 'Walk your feet back in'] },
  { id: 'easy-set', name: 'Easy set of your first pair', basis: 'convention', src: [], cues: ['Pick an easier variation', 'About 5 relaxed reps each'] },
];

const CATALOG = { EQUIPMENT, SETUPS, SOURCES, LADDERS, STRENGTH, FINISHERS, WARMUP };
if (typeof module !== 'undefined') module.exports = CATALOG;
