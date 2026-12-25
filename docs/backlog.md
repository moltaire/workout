# Backlog

Ideas, not promises. Nothing here is started.

- **Touch counter for push-ups.** Phone on the floor, each touch with the nose counts one rep.
- **Sync.** Optional backup and sharing between devices through a self-hosted server; `store.js` is the only place to change.
- **Focus preferences.** For example more chest, or jumping higher. See [ADR 0001](adr/0001-home-workout-app.md), section 6.
- **Stretching.** A short, timed session without levels, using the existing timer and places. Needs its own exercises, texts, pictograms and sources. Should not count as a strength workout. Try one fixed 10-minute routine before building a whole mode.
- **Breathing with closed eyes.** Shelved. A sea sound that rose and fell with the breath was built and removed again, because it didn't show clearly enough when to breathe in and out. Other apps give each part its own cue: two notes, a voice, or vibration, which web apps can't use on iPhone. If this comes back: one long higher note for in, a lower one for out, silence while holding. See [ADR 0001](adr/0001-home-workout-app.md), section 10.
- **Add a workout to the calendar.** A web app can't write to the iPhone calendar by itself; it can only offer a calendar file to add by hand, once per workout. Weak fit unless sync brings a calendar feed.
- **Scheduling.** Goes against "no fixed weekdays" (ADR 0001, section 1). Reminders would need a server. A repeating entry in the phone's calendar does the same job today.

## To check on a real iPhone

- Voice: does music get quieter or stop, does it come back, is the voice audible on mute?
- Beeps: are the longer, louder ones easy to hear, with and without music?
- Music: does it keep playing after watching an exercise video in between?
