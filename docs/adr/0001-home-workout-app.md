# ADR 0001: Home workout app

- **Status:** Accepted, version 1 built
- **Date:** 2026-12-22
- **Decided by Felix:** browser app, localStorage first, 2–3 × 20 min per week, configurable session length, strength sets plus a finisher, curated exercise catalogue with text cues as the fallback for photos, equipment that changes by place, iPhone, public GitHub Pages
- **Open to tuning:** progression thresholds (section 3)

## Context

A personal, subscription-free app for calisthenics at home, used mainly on a phone. It borrows from Freeletics the idea of opening the app and being told what to do today, with training that adapts to you.

It must:

- schedule sessions and guide you through them
- progress reps, resistance and exercise difficulty
- respect vetoed exercises and available equipment
- fit a chosen session length
- use exercises and training rules with traceable sources

## Decisions

### 1. Schedule: full body, 2–3 sessions a week, no fixed weekdays

Every session trains four slots: **push, pull, legs, core**. Legs alternates between squat and hinge patterns.

The app offers the *next* session, not "Tuesday's session". A missed day therefore moves the plan along instead of breaking it. If the last session was yesterday, the app suggests resting but lets you train anyway.

**Why not upper/lower?** At 2–3 sessions a week, a split would train each half only once or twice. ACSM's 2026 guidance is to train all major muscle groups at least twice a week [1]. A split becomes worth adding at four or more sessions.

**Training every day** is not what the plan is made for, but at 15 or 20 minutes it is unlikely to be a problem. We changed nothing for it.

- With the same number of sets, three days in a row worked as well as three days spread out [13], and six days a week as well as three [14, 15]. More sets help, not more days. We found no good controlled study of seven days a week.
- Seven 20-minute workouts add up to about 16 weekly sets for the chest and 19 for the upper back, in 135 minutes. Growth keeps rising with more weekly sets, but by less and less, and the evidence gets thinner at high numbers [16]. Seven 30-minute workouts reach about 25 sets for the upper back in 209 minutes, which we would not recommend.
- Joints are the main concern, because the same ones work in every session. The shoulder is among the most often injured areas in weight-training sports [17].
- The lower risk of death linked to strength training is greatest at around 40 minutes a week and unclear beyond about 140. The certainty of that evidence is very low [18].
- **Known limit:** the app mentions a rest day if you trained yesterday, but does not notice a long streak. Goals and levels move by workouts, not by days, so they also rise faster.

### 2. Session: paired sets, then a finisher

Exercises are paired so that one muscle group rests while the other works: **push + pull**, then **legs + core**. A 2025 meta-analysis found that supersets shorten sessions without a detectable long-term cost to strength or muscle growth. Opposing-muscle pairs held up best, but supersets do feel harder [2].

The finisher is a short circuit of easy, familiar exercises. It never affects strength progression, because fatigue would distort the signal. Each finisher exercise has its own work time (40 seconds to start, 20 to 50), and rest fills up the minute. After a round you can say it was too long or too short, which changes it by 10 seconds, today and next time.

| Length | Warm-up | Push + pull | Legs + core | Extra pair | Finisher | Estimate |
|---|---|---|---|---|---|---|
| 15 min | 2 min | 3 sets each | 2 sets each | – | – | 15:20 |
| **20 min (default)** | 2 min | 3 sets each | 2 sets each | – | 4 min | 19:20 |
| 30 min | 2 min | 3 sets each | 3 sets each | 2 sets each | 6 min | 29:20 |
| 40 min | 3 min | 4 sets each | 4 sets each | 3 sets each | 7 min | 39:20 |

**Warm-up:** 30 seconds each: one move to get going, then an easier move for the first leg, push and pull exercise, such as easy squats before Bulgarian split squats or knee push-ups before pike push-ups. 40-minute workouts add arm circles and cat-cow.

- **The easier moves** matter most. When time is short, a review recommends warming up with the exercise itself and skipping general warm-ups; it also notes that with higher reps, the first ones already act as a warm-up [3]. At first this was one step called "practice round" with 5 reps of the exercise or the step below. For exercises without an easier step that was almost a full set, and it was unclear what to do. Now each move has its own screen, is always clearly easier, and never needs a weight. Legs come third in the workout, so they had no preparation at all; their move replaced arm circles in the shorter workouts, because the push and pull moves already use the shoulders. Someone on the very first step, such as wall push-ups, gets arm circles instead. Which move belongs to which group is our own choice, not taken from a study.
- **Jumping jacks** are there because they get you moving, not because of strong evidence. One study found stronger leg presses after a general warm-up, but with 13 people and 20 minutes of cycling [11]. High knees replace them when they are hidden, and marching when jumping exercises are off. They used to be a finisher as well. In a study with 10 people, they took about as much energy per minute as squats and lunges, and clearly less than burpees [12]. So they are not too light for it, but one place in the workout is enough.
- **Stretching** is left out: it is only worth prioritising to become more flexible [3]. The first version had inchworms and hip hinges and kept the practice round for 40-minute workouts. That was habit, not evidence.

The estimates assume 80 seconds per set, including rest and changeover. One-sided exercises take longer, so the planner stores a duration per exercise. After three complete workouts it also adjusts to your own pace. If a session would run over, it shortens rest first, then the finisher, then drops rounds.

**Swapping:** every warm-up and finisher move can be swapped for the day or hidden, on Today and while it is running. Nobody should be stuck with a move they can't do, or one that disturbs the neighbours. A finisher move changes in all rounds still to come, and its timer starts over.

Length has a default in settings and can be changed for a single day before starting. The finisher can be switched off; at 20 minutes, its time then goes to a third legs + core set.

**What 20 minutes buys** (weekly sets per slot, finisher on):

| Sessions per week | Push | Pull | Legs | Core |
|---|---|---|---|---|
| 2 | 6 | 6 | 4 | 4 |
| 3 | 9 | 9 | 6 | 6 |

A review of time-efficient training suggests at least 4 weekly sets per muscle group [3]. Push, pull and core reach that. **Legs do not:** squat and hinge share the sets, so three workouts a week give the front thighs about 3 and the hamstrings about 2 (helping muscles counted as half a set). Without the finisher it is 4.5 and 3, and with 30-minute workouts 7.5 and 5. We leave it like this on purpose: anyone who wants stronger legs can switch the finisher off or train longer.

Most muscles stay below the roughly 10 weekly sets ACSM suggests when growth is the main goal [1]. Expect solid progress, not maximum growth.

Because exercises are paired, about two minutes pass before the same exercise comes round again. A meta-analysis found a small advantage for muscle growth with more than 60 seconds of rest, and nothing more beyond 90 [19].

### 3. Progression: reps first, then difficulty

Each exercise sits on a **ladder** of increasingly hard variations, for example incline push-up → push-up → feet-elevated push-up → archer push-up.

**Only the last set of an exercise is open-ended.** In the earlier sets you stop at the goal. In the last one you go past it if you can, and stop with one or two good reps left. The screen says which kind of set it is. That one set replaces the earlier question "how many more could you have done?". Workouts logged with that question still count: the answer is converted to reps.

After each set you confirm the reps, prefilled with the goal.

**Holds always end at the goal,** because reaching for the phone in the middle of a plank ruins it. One tap starts 5 seconds to get ready, then the hold; one-sided exercises get 5 seconds to switch and repeat it. The set is saved by itself and can be corrected on the next screen. If the sides differ, the shorter one counts. In return, a goal that is much too easy rises more slowly.

| What happened | What the app does next time |
|---|---|
| Last set past the goal | The goal moves halfway to what you did |
| Hold: goal held in every set | 5 seconds more |
| Last set at the goal or below | Same goal again |
| Last set at the top of the range, twice in a row | More resistance if available, otherwise the next rung |
| Last set at least 25% past the top of the range | The same, right away |
| Average below the bottom of the range, twice in a row | One rung or resistance step down |
| 14 or more days without any workout | Same rung, start at the bottom of the range |
| 4 or more weeks | Also a shorter first workout, see below |
| Marked as painful | Stop the exercise, offer a swap, and pause it until you re-enable it |

**Coming back after a break.** Only a break from all training counts. Exercises that take turns can easily go 14 days without coming up, and that is not a break. A single ladder also starts low again if it was left out for 9 weeks; some variations only come up every 6th workout, which is 6 weeks at one workout a week.

After 4 weeks, the first workout has 2 sets per exercise, no finisher, weights one step down, and no open-ended last set. After 12 weeks it is also one rung easier, unless you picked a level during the break. It changes neither level nor weight, and the next workout is normal again. "Train as usual" on the Today screen skips all this; only the goals still start low.

Losses grow with the length of the break [7]. In a small trial with previously untrained adults, strength lost over 10 weeks was back after about 5 weeks of training [8]. So the app reduces the first workout rather than your level. The cut-offs of 2, 4, 9 and 12 weeks are **our design judgement**.

Hold goals are multiples of 5 seconds; what you held is logged to the second. Dumbbell and band exercises gain resistance instead of changing rung, and their variations take turns.

Within a slot, main ladders such as push-ups and ring rows get two sessions out of three. The third goes to a variation. That repeats exercises often enough to progress without becoming monotonous.

Default ranges are 6–12 reps, or 15–40 seconds for holds. The app always explains a change in one line, and you can override it.

**Incline as resistance.** Where an exercise can be done at an angle, the angle works like weight on a bar: small steps with the same movement. This is the preferred progression for push-ups and ring rows.

| Push-up | Share of body weight [6] |
|---|---|
| Hands raised 60 cm | about 41% |
| Hands raised 30 cm | about 55% |
| On the floor | about 64% |
| Feet raised 30 cm | about 70% |
| Feet raised 60 cm | about 74% |

An angle is harder to repeat than a weight, so you can save a note per exercise, such as "feet at the second floor mark", and the app shows it next time. For ring rows, feet further forward means harder. We have no reliable load percentages for ring rows, so the app shows none.

**Evidence:** adding reps and adding load produced similar results over 8 weeks [4]. In a small 4-week trial, progressing through harder push-up variations improved bench press strength, as bench training did [5]. In another small trial, push-ups built as much muscle and strength as a bench press with the same light load [20]. For legs, there is little research on training without weights [3]. Stopping one or two reps early is fine: training to failure brings no clear extra growth [21]. For maximum strength, heavy weights of at least 80% of your best single lift work better [1]; that is not the aim here. The exact thresholds above and the order of rungs are **our design judgement**, not findings from these studies.

Starting level comes from a short first-run check: pick the hardest variation per slot you can do for about 8 clean reps.

### 4. Exercises: a curated catalogue, text first

We curate 75 exercises in [catalog.js](../../catalog.js), listed for review in [catalogue.md](../catalogue.md). Technique references are the American Council on Exercise (ACE) and [free-exercise-db](https://github.com/yuhonas/free-exercise-db), where they have a match.

| Option | Verdict |
|---|---|
| **Curated ladders, own text cues, linked references** | **Chosen.** Covers the gaps; costs curation work |
| free-exercise-db alone | 897 exercises with public-domain data, but no progressions, and its photos are not cleared for reuse. A name search found no archer push-up, hollow hold or Nordic curl |
| wger alone | 988 exercises, of which 290 have images. No ladders, and the images are unsuitable (see below) |
| Commercial exercise APIs | Rejected: adds an external dependency, contrary to the aim of the project |

No database we found is *scientifically validated*. "Science-based" therefore means two separate things here:

1. **Training rules** cite research, as in this ADR.
2. **Each exercise** carries a source link for its technique and muscles worked. Where a rung rests on coaching convention, it says so.

**Few exercises, repeated often.** Main ladders come up in two of three sessions, so progress stays visible. Variations share the third. Crunches and lunges were missing at first by oversight, not for a reason. Crunches joined as a variation, and the reverse lunge as a step between squat and split squat. Side lunge and Cossack squat were drafted and dropped: the Cossack squat often stops at hip and ankle mobility before strength, and one side lunge does not carry a group. Worries about crunches and spinal discs rest mostly on lab work; a 2011 review ([Contreras and Schoenfeld](https://bretcontreras.com/wp-content/uploads/To-Crunch-or-Not-to-Crunch-An-Evidence-Based-Examination-of-Spinal-Flexion-Exercises-Their-Potential-Risks-and-Their-Applicability-to-Program-Design.pdf), known to us from summaries) discusses them. We skip near-duplicates.

You review the full catalogue before it ships.

**Images: none for now.** Version 1 uses text cues only, because neither source worked out:

- **free-exercise-db:** its README says not to assume the photos are public domain.
- **wger:** the images are labelled Creative Commons, but a sample of 33 mixed line drawings, 3D renders, stock-style photos and cartoons. Several showed another company's copyright notice or watermark, so the licence labels cannot be relied on.

The catalogue keeps an optional image field, so a consistent, properly licensed set could be added later. Every exercise must remain usable from its text alone.

Each exercise records: id, name, slot, ladder and rung, equipment, muscles, reps or hold, one-sided or not, duration, impact level, cues, optional image, and sources.

### 5. Equipment, swaps and vetoes

**Equipment belongs to a place, not to the user.** You keep a few named setups and pick one on the Today screen; the session is replanned at once. Starting setups:

| Setup | Contents |
|---|---|
| **Home** (first place) | What you tick during first-time setup |
| **Travel** | Nothing |

Setups are editable. Getting a pull-up bar later means ticking a box, which unlocks its ladder. The catalogue includes bar exercises from the start. Door-anchored rings and freely hanging rings are separate options, because a door only suits leaning exercises. Free rings unlock everything door rings do. Dip bars unlock a dip ladder that takes turns with push-ups. A kettlebell counts as a dumbbell. Barbells, machines and small extras such as ab wheels are left out on purpose.

**Progress is stored per ladder, not per setup.** Training push-ups while travelling still advances push-ups. Ladders you cannot train are frozen, not marked down; after 9 weeks, or a break from all training, they resume at the bottom of the rep range (section 3).

**Pulling by setup**

| Available | Main pull exercises |
|---|---|
| Home as it is now | **Incline ring rows** as the main ladder, plus one-arm dumbbell rows and band rows |
| With a bar | Adds the pull-up ladder |
| Nothing | Floor work lying face down, such as reverse snow angels and Y-T-W raises |

**Known gap at home:** rows pull horizontally. Without a bar there is little heavy overhead pulling, and the app flags this in Progress instead of hiding it.

**Door safety:** every ring row starts with the cue that the door is fully shut and latched. Set the anchor up so that pulling presses the door into its frame.

Floor pulling is a stopgap: it keeps the upper back working but cannot replace loaded pulling. The app says so and suggests packing a long band. Rows on tables or door handles are not offered by default, because their safety depends on the furniture.

**Flexibility during a workout**

- **Skip** drops an exercise for today. It is logged as skipped, never as a failure, and does not affect progression.
- **Swap** replaces it for today with another from the same slot that suits the current setup, including an easier option.
- **Pain** stops the exercise and pauses it, along with any harder versions on its ladder, until you re-enable it.
- **Veto** (from the Today screen) removes it until you restore it in settings. The ladder skips that rung.

If nothing is left for a slot, the app says so. It never silently drops the slot.

### 6. Focus preferences: later, but prepared for

Slot set counts are data, not hard-coded. A future "more chest" setting moves one or two sets towards push while keeping every slot at 4 or more weekly sets. "Jump higher" would add low-rep jumps early in the session, while you are fresh.

### 7. Technology

Follow projector and pomodoro: **plain HTML, CSS and JavaScript, no framework, no build step**, hosted on a public GitHub Pages repository. iPhone Safari, installed to the home screen, is the main target; offline use, stored data and screen wake are tested there first.

| File | Purpose |
|---|---|
| `index.html` | Interface and styles |
| `engine.js` | Planning, progression and the running workout, with no page or storage access |
| `store.js` | The only code that touches localStorage |
| `catalog.js` | Exercise catalogue and descriptions |
| `themes.js` | Colour schemes |
| `pictos.js` | Pictograms for movements and equipment |
| `tests.js`, `tests.html` | Engine tests, run in Node or the browser |
| `manifest.json`, `sw.js` | Home-screen install and offline use |

This departs from the single-file approach because the engine needs testing on its own and the catalogue will be reviewed and edited separately.

During a workout, the app asks the browser to keep the screen on. If that is unsupported, timers still work from timestamps, so they stay correct after the phone wakes. Opening Settings pauses whatever is running, including holds, and closing it carries on from the same second.

### 8. Data: localStorage, ready to sync

- One versioned object under `workout.v1`. The prefix matters: all your GitHub Pages apps share one origin, and therefore one localStorage.
- Completed sessions are an **append-only log** with unique ids and timestamps. Current rungs are recalculated from that log plus manual overrides.
- An unfinished workout is saved after every set, so a reload loses nothing.
- **JSON export and import from the first version**, with a reminder when the last backup is old.
- All reads and writes go through one small storage module, so a homelab backend can replace it later.

Safari can delete a site's stored data after seven days of browser use without a visit. Home-screen apps have their own counter, but reports on the details conflict. Install the app to the home screen, and treat exports as the real backup.

### 9. Interface

Seven colour schemes in `themes.js`, chosen in Settings. The default is Heatwave (dark plum, orange, yellow); projector's muted olive look remains as an option. In the other six, the whole screen has one colour while working and another while resting, so the phase is visible from a distance. Tests require at least 4.5:1 contrast for text in every scheme.

First-time setup starts with the colour scheme, then asks for the name and equipment of your main place, then shows one card per movement with a slider from easier to harder. The name and description change as you slide, and only versions that fit the current place's equipment appear.

On iPhone and iPad, the app explains how to add it to the home screen: on the first screen before setup, as a tip on Today that can be hidden, and in Settings. The home screen app has its own storage, separate from Safari, so installing first avoids doing the setup twice. Inside the installed app and on other devices, none of this shows.

Today says "Ready to go": the place and length share one row, Start comes right after, and the exercises follow. Once you have trained, it shows a big checkmark and "Done for today" until the next day, with a quiet option to train again. Favourites were considered and left out: the app picks by level and balance, and a swap covers the rest.

The place shows its equipment as pictograms. Tapping it opens a list of all places plus "Add a place", so any number of places fits. A new place is only created when saved, and is then selected.

Every timer signals its end twice: with sound, and visually, by a pulsing number in the last 3 seconds and a flash at zero. iPhones silence web audio on mute. Playing through mute would mean acting as a media app, which would probably pause the user's music, so we chose the visual signal instead. Vibration is not available to web apps on iPhone. The first beeps were too short to notice on a phone speaker (audible for about 50 ms); they are now 150 ms for the last 3 seconds and 400 ms at zero, and louder. If the iPhone has paused the sound, the app wakes it up first instead of skipping the beep. Switching sounds on plays a sample.

Music must keep playing during a workout. The app therefore sets its audio session to `ambient`, which mixes with music and stays silent on mute. An optional, experimental voice (off by default) uses the phone's built-in speech and announces the next step when a timer ends. WebKit's source puts speech on a separate, mixable audio session, but that change is recent (November 2026) and older versions may pause the music. Whether speech is audible on mute is unconfirmed. Both need a check on a real iPhone, which is why switching it on plays a sample.

After a workout, each exercise shows an arrow for what changes next time (up, same or down), plus a comparison with the last time when sets and weight match. Level-ups are highlighted. Past workouts show the same.

Pictograms mark the movement groups and equipment. They are our own line drawings in the current text colour, one per group rather than per exercise, and always stand next to a name.

Every exercise has a plain description behind an info button, wherever it is named.

Three main screens, plus Settings:

1. **Today:** the next session, its length, the current setup, and one Start button
2. **Workout:** one exercise at a time, large target and timer, buttons reachable by thumb
3. **Progress:** sets in the last 7 days as blocks (the first 4 are enough to progress, up to 10 builds more muscle), ladders, and one row that opens a calendar. The calendar shows when you trained, one month at a time; tap a day to see or delete the workout. It sits behind a row because Progress is about getting stronger, not about when you trained. A short workout is marked like a long one

No streaks, badges, feeds or accounts.

### 10. Breathing: a small extra, not training

A "Breathe" link on Today and on the done screen opens two patterns. The screen fills while you breathe in and empties while you breathe out, with one word in the middle. It runs until you tap, or for 2, 5 or 10 minutes; a tap always stops it. A timed round finishes the last breath, so box breathing can take up to 8 seconds longer, and then shows "Done". Nothing counts down on the screen, because that pulls attention away from the breath. Afterwards it shows the minutes. From 30 seconds up they are saved, and the calendar marks the day with a small tide. They do not affect goals or levels.

`?breathe` opens breathing as a page of its own, to share or bookmark. It needs no setup and saves nothing: on an iPhone, Safari could not pass the minutes on to the home screen app anyway. It opens on the choice of pattern instead of starting by itself, because iPhones only keep the screen on after a tap.

- **Even (5 in, 5 out)** is suggested after a workout, **box (4 in, hold, out, hold)** when rested. After hard intervals, heart rate was higher and effort felt greater with box breathing than with 5 in, 5 out; recovery time did not clearly differ [9]. "Combat" or "tactical" breathing usually means the box pattern, so it is not a separate entry.
- **The app promises no effect.** In a single session, neither pattern meaningfully changed mood or blood pressure, and slow breathing led to mild over-breathing [10]. That is why the sheet says to breathe gently and stop when dizzy.
- **Almost no sound:** two soft notes at the end of a timed round, if sounds are on. Music keeps playing.
- **With reduced motion,** the colour fades instead of moving.
- **No guide for closed eyes.** A sea sound that rose and fell with the breath was in version 45 and removed in 46: it did not show clearly enough when to breathe in and out. A rising tone, breath-like noise, breaking waves and three clearer waves did not work either. The next idea is in the [backlog](../backlog.md).

## Scope

| Version | Contents |
|---|---|
| **1** | Catalogue, planner, session length, workout player, progression, skip, swap and veto, equipment setups, export/import, offline use |
| **2** | Focus preferences, progress charts, accounting for other sports |
| **Later** | Homelab sync, jump training, skill goals such as handstands |

## Consequences

- **Good:** no subscription, account or server; every plan change is explainable; the engine can be tested without the interface.
- **Cost:** curating the catalogue is the largest piece of non-code work, and its quality limits the app's.
- **Cost:** until sync exists, each device has its own history.
- **Risk:** progression relies on an honest last set, stopped before form breaks down. Requiring two sessions in a row limits the effect of one odd day, except when you are far past the range.
- **Limit:** this is not medical advice, and the pain option is not a diagnosis.

## Next steps

1. Publish to GitHub Pages and install it on the iPhone.
2. Check on the device: offline start, screen staying on, sounds, backup export.
3. Tune thresholds after a few weeks of real use.

## Sources

Mostly checked through abstracts and summaries, not full papers. For 1, 3, 13 and 18 we also looked up passages in the full text. Many of the studies were short and done with young men.

1. Currier et al. (2026), [ACSM position stand on resistance training](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823) (overview of 137 reviews; [summary by ACSM](https://acsm.org/resistance-training-guidelines-update-2026/))
2. Zhang et al. (2025), [Superset versus traditional resistance training prescriptions](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12011898/)
3. Iversen et al. (2021), [No time to lift?](https://pubmed.ncbi.nlm.nih.gov/34125411/)
4. Plotkin et al. (2022), [Progressive overload without progressing load?](https://peerj.com/articles/14142)
5. Kotarsky et al. (2018), [Progressive calisthenic push-up training](https://pubmed.ncbi.nlm.nih.gov/29466268/) (23 men, 4 weeks)
6. Ebben and colleagues (2011), [Kinetic analysis of several variations of push-ups](https://ojs.ub.uni-konstanz.de/cpa/article/view/4457) (23 people; the 41% figure comes from a [secondary summary](https://breakingmuscle.com/fitness/kinetic-analysis-of-the-push-up-which-version-is-hardest))
7. Bosquet et al. (2013), [Effect of training cessation on muscular performance](https://pesquisa.bvsalud.org/bvsms/resource/pt/mdl-23347054) (review of 103 studies)
8. Halonen et al. (2024), [Does taking a break matter?](https://pubmed.ncbi.nlm.nih.gov/39364857/) (42 people completed it; [summary by the university](https://jyu.fi/en/news/breaks-in-resistance-training-do-not-impair-long-term-development-in-strength-and-muscle-size))
9. [Box breathing or six breaths per minute](https://pmc.ncbi.nlm.nih.gov/articles/PMC12622787) (40 students, after high-intensity intervals)
10. Marchant et al. (2025), [Comparing square, 4-7-8 and 6 breaths-per-minute breathing](https://pubmed.ncbi.nlm.nih.gov/39864026/) (84 students, single session)
11. Abad et al. (2011), [Combination of general and specific warm-ups improves leg-press one repetition maximum](https://pubmed.ncbi.nlm.nih.gov/21544000/) (13 trained people)
12. Poulios et al. (2024), [Energy expenditure of body-weight resistance exercises](https://pubmed.ncbi.nlm.nih.gov/39178048/) (10 young adults)
13. Yang et al. (2018), [Consecutive versus non-consecutive days of resistance training](https://pmc.ncbi.nlm.nih.gov/articles/PMC6015912) (30 men, 12 weeks)
14. Saric et al. (2019), [Training 3 and 6 times per week](https://pubmed.ncbi.nlm.nih.gov/30363041/) (27 trained men, 6 weeks)
15. Colquhoun et al. (2018), [Training volume, not frequency](https://pubmed.ncbi.nlm.nih.gov/29324578/) (28 trained men, 6 weeks)
16. Pelland et al. (2026), [The resistance training dose response](https://pubmed.ncbi.nlm.nih.gov/41343037/) (67 studies)
17. Keogh and Winwood (2017), [Injuries across the weight-training sports](https://pubmed.ncbi.nlm.nih.gov/27328853/)
18. Momma et al. (2022), [Muscle-strengthening activities and mortality](https://pmc.ncbi.nlm.nih.gov/articles/PMC9209691)
19. Singer et al. (2024), [Give it a rest](https://pmc.ncbi.nlm.nih.gov/articles/PMC11349676) (9 studies)
20. Kikuchi and Nakazato (2017), [Low-load bench press and push-up](https://pmc.ncbi.nlm.nih.gov/articles/PMC5812864) (18 men, 8 weeks)
21. Refalo et al. (2023), [Proximity to failure and muscle growth](https://pubmed.ncbi.nlm.nih.gov/36334240/) (15 studies)

Storage limits: [web.dev on browser storage](https://web.dev/articles/storage-for-the-web), [WebKit bug 209501](https://bugs.webkit.org/show_bug.cgi?id=209501)
