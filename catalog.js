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
  chair:     'Sturdy chair or bench',
  dumbbell:  'Dumbbell or kettlebell',
  band:      'Long band',
  bandDoor:  'Door anchor that holds a band',
  ringsDoor: 'Rings or TRX on a door (leaning only)',
  ringsFree: 'Freely hanging rings',
  bar:       'Pull-up bar',
  dipBars:   'Dip bars',
};

const SETUPS = {
  home:   { name: 'Home',   has: ['chair', 'dumbbell', 'band', 'ringsDoor'] },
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
  pushup:    { slot: 'push',  name: 'Push-ups',            main: true },
  overhead:  { slot: 'push',  name: 'Overhead push-ups' },
  dbPress:   { slot: 'push',  name: 'Dumbbell presses',     load: true },
  dip:       { slot: 'push',  name: 'Dips',                main: true },
  ringRow:   { slot: 'pull',  name: 'Ring rows',           main: true },
  pullup:    { slot: 'pull',  name: 'Pull-ups',            main: true },
  dbRow:     { slot: 'pull',  name: 'Dumbbell rows',       load: true },
  bandPull:  { slot: 'pull',  name: 'Band pulls',       load: true },
  floorPull: { slot: 'pull',  name: 'Floor pulls', stopgap: true },
  squat:     { slot: 'legs',  pattern: 'squat', name: 'Squats', main: true },
  dbSquat:   { slot: 'legs',  pattern: 'squat', name: 'Weighted squats', load: true },
  hinge:     { slot: 'legs',  pattern: 'hinge', name: 'Hip bridges and leg curls', main: true },
  dbHinge:   { slot: 'legs',  pattern: 'hinge', name: 'Weighted hip hinges', load: true },
  front:     { slot: 'core',  name: 'Planks and hollow holds',      main: true },
  side:      { slot: 'core',  name: 'Side planks',       main: true },
  legRaise:  { slot: 'core',  name: 'Leg raises' },
  crunch:    { slot: 'core',  name: 'Crunches and sit-ups' },
};

/* Strength exercises. Order within each ladder is the rung order. */
const STRENGTH = {
  pushup: [
    { id: 'wall-pushup', name: 'Wall push-up', work: 35, basis: 'convention', src: ['acePushup'],
      muscles: ['chest', 'triceps', 'front shoulder'], cues: ['Hands on the wall at chest height', 'Body in one straight line', 'Step further back to make it harder'] },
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
  dip: [
    { id: 'dip-hold', name: 'Dip support hold', needs: ['dipBars'], mode: 'hold', range: [10, 30], work: 30, basis: 'convention', src: [],
      muscles: ['triceps', 'chest', 'front shoulder'], cues: ['Arms straight, shoulders away from your ears', 'Body still, legs together', 'Step down before your arms give way'] },
    { id: 'negative-dip', name: 'Slow lowering dip', needs: ['dipBars'], range: [3, 6], work: 40, basis: 'convention', src: [],
      muscles: ['triceps', 'chest', 'front shoulder'], cues: ['Step or hop up to straight arms', 'Lower for 3 to 5 seconds', 'Stop when your upper arms are level with the floor'] },
    { id: 'dip', name: 'Dip', needs: ['dipBars'], range: [4, 12], work: 35, basis: 'guide', src: [db('Dips_-_Triceps_Version')],
      muscles: ['triceps', 'chest', 'front shoulder'], cues: ['Elbows point back, not out', 'Stop when your upper arms are level with the floor', 'Press up to straight arms, no swinging'] },
  ],
  ringRow: [
    { id: 'ring-row-high', name: 'Ring row, nearly upright', needs: ['ringsDoor'], work: 35, basis: 'guide', src: ['aceTrxRow', db('Inverted_Row_with_Straps')],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['On a door: fully shut and latched', 'Lean back slightly, body straight', 'Pull the rings to your ribs'] },
    { id: 'ring-row-mid', name: 'Ring row, 45° lean', needs: ['ringsDoor'], work: 35, basis: 'guide', src: ['aceTrxRow', db('Inverted_Row_with_Straps')],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['On a door: fully shut and latched', 'Walk your feet forward until you lean halfway', 'Shoulder blades together, hips up'] },
    { id: 'ring-row-low', name: 'Ring row, deep lean', needs: ['ringsDoor'], work: 35, basis: 'guide', src: ['aceTrxRow', db('Inverted_Row_with_Straps')],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['On a door: fully shut and latched', 'Lean as far as your setup allows', 'Pause for a second at the top'] },
    { id: 'ring-row-archer', name: 'Archer ring row', needs: ['ringsDoor'], sides: true, range: [4, 8], work: 50, basis: 'convention', src: [],
      muscles: ['upper back', 'lats', 'biceps', 'rear shoulder'], cues: ['On a door: fully shut and latched', 'Pull with one arm, straighten the other', 'Start at a more upright angle'] },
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
      muscles: ['lats', 'biceps'], cues: ['Anchor at the top of a shut, latched door', 'Kneel and pull your elbows to your ribs', 'Straighten your arms fully at the top'] },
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
    { id: 'back-lunge', name: 'Reverse lunge', sides: true, range: [8, 15], work: 65, basis: 'guide', src: [db('Dumbbell_Rear_Lunge')],
      muscles: ['quads', 'glutes'], cues: ['Step back softly', 'Drop your back knee straight down', 'Push off your front foot'] },
    { id: 'split-squat', name: 'Split squat', sides: true, range: [8, 15], work: 65, basis: 'convention', src: ['aceBulgarian'],
      muscles: ['quads', 'glutes'], cues: ['Long stance, feet stay put', 'Drop your back knee straight down', 'Push through your front foot'] },
    { id: 'bulgarian-split-squat', name: 'Bulgarian split squat', needs: ['chair'], sides: true, work: 60, basis: 'guide', src: ['aceBulgarian'],
      muscles: ['quads', 'glutes'], cues: ['Back foot on the chair', 'Lower straight down under control', 'Keep most of your weight on the front leg'] },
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
      muscles: ['hamstrings', 'glutes'], cues: ['Same as with two legs, but one stays up', 'Start with only sliding out', 'Stop if your hamstring cramps'] },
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
      muscles: ['abs', 'glutes'], cues: ['Like a plank, elbows further forward', 'Tuck your pelvis under', 'Small changes make a big difference'] },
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
  crunch: [
    { id: 'crunch', name: 'Crunch', range: [10, 20], work: 40, basis: 'guide', src: [db('Crunches')],
      muscles: ['abs'], cues: ['Lower back stays on the floor', 'Lift your shoulders, not your chin', 'Lower slowly'] },
    { id: 'sit-up', name: 'Sit-up', range: [8, 15], work: 45, basis: 'convention', src: [db('Sit-Up')],
      muscles: ['abs', 'hip flexors'], cues: ['Arms crossed on your chest', 'Roll up smoothly, no swinging', 'Feet stay on the floor'] },
    { id: 'v-up', name: 'V-up', range: [5, 12], work: 40, basis: 'guide', src: [db('Jackknife_Sit-Up')],
      muscles: ['abs', 'hip flexors'], cues: ['Arms and legs rise together', 'Reach for your shins', 'Lower slowly, bend your knees if needed'] },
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
  { id: 'burpee', name: 'Burpee', impact: 'high', basis: 'guide', src: [db('Burpees')], cues: ['Keep your back flat in the plank', 'Slow down before your form goes'] },
  { id: 'squat-jump', name: 'Squat jump', impact: 'high', basis: 'guide', src: [db('Freehand_Jump_Squat')], cues: ['Land quietly with soft knees', 'Reset before each jump'] },
];

/* Warm-up moves. Each workout starts with one that gets you moving, then some that loosen you up. */
const WARMUP = [
  { id: 'jumping-jack', name: 'Jumping jack', role: 'move', impact: 'high', basis: 'guide', src: [db('Jumping_Jacks')], cues: ['Land softly', 'Find a rhythm you can keep'] },
  { id: 'high-knees', name: 'High knees', role: 'move', impact: 'high', basis: 'guide', src: [db('High_Knees')], cues: ['Light, quick steps', 'Swing your arms'] },
  { id: 'march', name: 'March on the spot', role: 'move', impact: 'low', basis: 'convention', src: [], cues: ['Lift your knees to hip height', 'Swing your arms'] },
  { id: 'arm-circles', name: 'Arm circles', role: 'loosen', impact: 'low', basis: 'guide', src: ['aceArms', db('Arm_Circles')], cues: ['Start small, then go bigger', 'Both directions'] },
  { id: 'easy-squat', name: 'Easy squats', role: 'loosen', impact: 'low', basis: 'guide', src: ['aceSquat', db('Bodyweight_Squat')], cues: ['Only as deep as feels good', 'Slow and relaxed'] },
  { id: 'cat-cow', name: 'Cat-cow', role: 'loosen', impact: 'low', basis: 'convention', src: [db('Cat_Stretch')], cues: ['On hands and knees', 'Round and arch slowly with your breath'] },
];

/* The warm-up ends with an easy move for the first leg, push and pull exercise: by group first, then by muscles.
   The engine skips what is not clearly easier than your level. */
const EASY = {
  push: ['knee-pushup', 'wall-pushup'], pull: ['superman', 'cat-cow'], legs: ['easy-squat'], core: ['dead-bug', 'cat-cow'],
  ringRow: ['ring-row-high'], pullup: ['scap-pullup'], hinge: ['glute-bridge'], dbHinge: ['glute-bridge'],
};

/* Plain descriptions for someone who has never seen the exercise. Every id needs one. */
const HOW = {
  'wall-pushup': 'Stand an arm’s length from a wall with your hands flat on it. Bend your elbows to bring your chest towards the wall, then push back. The easiest push-up there is.',
  'knee-pushup': 'A push-up with your knees on the floor instead of your toes. Your body stays straight from knees to head.',
  'chair-pushup': 'A push-up with your hands on a chair seat and your toes on the floor. Easier than on the floor.',
  'pushup': 'The classic. Hands and toes on the floor, body straight as a board. Lower your chest almost to the floor, then push back up.',
  'diamond-pushup': 'A push-up with your hands close together under your chest, thumbs and index fingers forming a diamond. This moves more of the work to the back of your arms.',
  'decline-pushup': 'A push-up with your feet up on a chair and your hands on the floor. More of your weight goes onto your arms and upper chest.',
  'archer-pushup': 'A push-up with your hands spread very wide. You lower towards one hand while the other arm stays straight, like drawing a bow. One arm does most of the work.',
  'one-arm-pushup': 'A push-up on a single arm, with your feet wide apart for balance and your free hand behind your back.',
  'pike-pushup': 'Start with hands and feet on the floor and your hips high, like an upside-down V. Bend your elbows to lower the top of your head towards the floor, then push up. This one is for your shoulders.',
  'raised-pike-pushup': 'The pike push-up with your feet on a chair. Your body is more upright, so your shoulders carry more weight.',
  'wall-handstand': 'Hold a handstand with your belly facing the wall. Start with your hands on the floor and your feet at the wall, then walk your feet up and your hands in.',
  'handstand-pushup': 'In a handstand against the wall, bend your arms until your head lightly touches a cushion, then press back up. A very hard shoulder exercise.',
  'db-floor-press': 'Lie on your back with your knees bent and the dumbbell in one hand above your chest. Lower it until your upper arm rests on the floor, then press it up again.',
  'db-shoulder-press': 'Stand with the dumbbell in one hand at your shoulder. Press it straight up until your arm is straight, then lower it back to the shoulder.',
  'dip-hold': 'Hold yourself up between two parallel bars with straight arms and your feet off the ground. Push down so your shoulders stay low. This builds the strength for dips.',
  'negative-dip': 'Start at the top between two parallel bars, arms straight. Bend your elbows and lower yourself as slowly as you can, then put your feet down and step back up. You only train the way down.',
  'dip': 'Hold yourself up between two parallel bars. Bend your elbows to lower your body until your upper arms are level with the floor, then press back up.',
  'ring-row-high': 'Hold the rings and lean back a little with straight arms, feet on the floor. Pull your chest up to the rings, then lower yourself slowly. The more upright you stand, the easier it is.',
  'ring-row-mid': 'The same row with your feet further forward, so you lean back about halfway to the floor. Your body stays straight while you pull your chest to the rings.',
  'ring-row-low': 'The same row, leaning back as far as your setup allows. The flatter your body, the more of your own weight you pull.',
  'ring-row-archer': 'Lean back on the rings and pull yourself up with one arm while the other stays straight out to the side. One arm does most of the work.',
  'scap-pullup': 'Hang from the bar with straight arms. Without bending your elbows, pull your shoulders down away from your ears so your body rises a few centimetres. Then relax again.',
  'negative-pullup': 'Only the way down of a pull-up. Use a chair to get your chin above the bar, then lower yourself as slowly as you can until your arms are straight.',
  'band-pullup': 'A pull-up with a long band looped over the bar and under your foot or knee. The band carries part of your weight.',
  'chinup': 'Hang from the bar with your palms facing you and pull until your chin is above it. Your biceps help more than in a pull-up.',
  'pullup': 'Hang from the bar with your palms facing away and pull until your chin is above it. Lower yourself until your arms are straight.',
  'db-row': 'Bend forward with your back flat and one hand on a chair. Let the dumbbell hang from your other hand, pull it up beside your hip, then lower it.',
  'band-row': 'Sit on the floor with your legs out and the band around the soles of your feet. Pull both ends to your ribs, squeeze your shoulder blades together, then let go slowly.',
  'band-pull-apart': 'Stand and hold the band in front of your chest with straight arms. Move your hands apart until the band touches your chest, then return slowly.',
  'band-pulldown': 'Fix the band at the top of a door and kneel below it. With your arms up, pull your elbows down to your sides, then let them rise slowly. The closest thing to a pull-up without a bar.',
  'superman': 'Lie on your stomach with your arms stretched out in front. Lift arms, chest and legs a little off the floor, pause, and lower.',
  'ytw': 'Lie on your stomach with your forehead down. Lift your straight arms diagonally overhead (Y), then out to the sides (T), then bend your elbows and pull them back (W).',
  'snow-angel': 'Lie on your stomach with your arms just off the floor. Sweep them in a wide arc from above your head down to your hips and back, like making a snow angel face down.',
  'chair-squat': 'Stand in front of a chair, sit back until you just touch the seat, then stand up again. The chair shows you how deep to go.',
  'squat': 'Stand with your feet about shoulder width apart. Bend your hips and knees as if sitting down, as low as you can with your heels on the floor, then stand up.',
  'back-lunge': 'Stand tall and take a big step back. Lower your back knee until it nearly touches the floor, then push off your front foot to stand up again. Finish one side, then switch.',
  'split-squat': 'Stand in a long stride, one foot in front and one behind. Without moving your feet, bend both knees until the back knee nearly touches the floor, then push up. Like a lunge that stays in place.',
  'bulgarian-split-squat': 'A split squat with your back foot up on a chair. Your front leg does almost all the work.',
  'shrimp-squat': 'Stand on one leg and hold your other foot behind you, as in a thigh stretch. Bend the standing leg until the back knee touches the floor, then stand up. A one-leg squat that needs strength and balance.',
  'pistol-squat': 'Stand on one leg with the other stretched out in front. Squat all the way down on the standing leg and come back up without the other foot touching the floor.',
  'goblet-squat': 'A normal squat while holding the dumbbell upright against your chest with both hands, like a big cup.',
  'step-up': 'Hold the dumbbell and put one whole foot on a sturdy chair. Stand up on that leg until it is straight, then step down slowly.',
  'glute-bridge': 'Lie on your back with your knees bent and your feet flat on the floor. Squeeze your glutes and lift your hips until your body is straight from shoulders to knees, then lower.',
  'single-leg-bridge': 'The glute bridge with only one foot on the floor and the other leg in the air. Your hips stay level.',
  'sliding-leg-curl': 'Lie on your back in the bridge position with your heels on a towel or in socks on a smooth floor. Keep your hips up, slide your feet away until your legs are nearly straight, then pull them back in. Works the back of your thighs.',
  'single-sliding-leg-curl': 'The sliding leg curl with one leg while the other stays in the air. Very hard on the back of the thigh, so begin with just the slide out.',
  'db-rdl': 'Stand holding the dumbbell in front of your thighs. With your knees slightly bent, push your hips back and lower the weight along your legs. Stand up by pushing your hips forward.',
  'db-single-rdl': 'The same movement on one leg. As you lean forward, the other leg rises behind you, so your body tips like a seesaw.',
  'dead-bug': 'Lie on your back with your arms up and your knees bent above your hips. Slowly lower one arm and the opposite leg towards the floor, come back, and change sides. Your lower back stays down.',
  'plank': 'Rest on your forearms and toes with your body straight as a board, and hold.',
  'long-plank': 'A plank with your elbows further forward, in front of your shoulders. That makes it much harder for your abs.',
  'hollow-hold': 'Lie on your back and press your lower back into the floor. Lift your shoulders and straight legs slightly, arms reaching past your head, and hold that shallow banana shape.',
  'knee-side-plank': 'Lie on your side, propped on one forearm with your knees bent. Lift your hips so your body is straight from knees to head, and hold.',
  'side-plank': 'Prop yourself on one forearm with your legs straight. Lift your hips so your body forms one line from feet to head, and hold.',
  'star-side-plank': 'A side plank in which you also lift the top leg and keep it up.',
  'crunch': 'Lie on your back with your knees bent and your feet on the floor. Curl your head and shoulders up towards your knees, pause, and lower. Your lower back stays down.',
  'sit-up': 'Start as in a crunch, but come all the way up until you sit. Then roll back down slowly.',
  'v-up': 'Lie flat with your arms stretched past your head. Lift your straight legs and your upper body at the same time, so your hands meet your shins, then lower both.',
  'reverse-crunch': 'Lie on your back with your knees bent above your hips. Curl your knees towards your chest so your hips lift off the floor, then lower slowly.',
  'lying-leg-raise': 'Lie on your back with your legs straight. Raise them until they point up, then lower them slowly without your lower back lifting.',
  'hanging-leg-raise': 'Hang from the bar and lift your straight legs in front of you to hip height, then lower them without swinging.',
  'mountain-climber': 'From the top of a push-up, pull one knee towards your chest, then switch legs. Like running on the spot with your hands on the floor.',
  'step-back-burpee': 'Put your hands on the floor, step your feet back one at a time into a plank, step them in again and stand up. A burpee without jumping.',
  'fast-squat': 'Normal squats at a quicker pace. Come up fast, go down with control.',
  'reverse-lunge': 'Take a big step back and lower your back knee towards the floor. Push off the front foot to stand up, then change legs.',
  'shoulder-tap': 'From the top of a push-up, lift one hand to tap the opposite shoulder, then change hands. Your hips stay as still as possible.',
  'jumping-jack': 'Jump your feet apart while swinging your arms overhead, then jump back together.',
  'burpee': 'Squat down, hands on the floor, jump your feet back into a plank, jump them in again, then jump up with your arms high.',
  'squat-jump': 'Squat down and jump straight up. Land softly with bent knees and go into the next one.',
  'high-knees': 'Run lightly on the spot, lifting your knees towards hip height.',
  'march': 'Walk on the spot, lifting one knee after the other to hip height. It warms you up without jumping.',
  'arm-circles': 'Stand with your arms out to the sides and draw circles in the air, small ones first, then bigger.',
  'easy-squat': 'A few slow squats to loosen your hips, knees and ankles.',
  'cat-cow': 'On hands and knees, slowly round your back up like a cat, then let your belly sink and look ahead.',
};

// Breathing patterns: seconds to breathe in, hold, breathe out, hold. Why these two: docs/adr/0001-home-workout-app.md, section 10.
const BREATHS = {
  even: { name: 'Even', parts: [5, 0, 5, 0], text: '5 in, 5 out. Good after a workout.' },
  box:  { name: 'Box',  parts: [4, 4, 4, 4], text: '4 in, hold, out, hold. Better when you’re rested.' },
};

const CATALOG = { HOW, EQUIPMENT, SETUPS, SOURCES, LADDERS, STRENGTH, FINISHERS, WARMUP, EASY, BREATHS };
if (typeof module !== 'undefined') module.exports = CATALOG;
