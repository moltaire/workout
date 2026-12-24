# Backlog

Ideas, not promises. Nothing here is started.

- **Touch counter for push-ups.** Phone on the floor, each touch with the nose counts one rep.
- **Sync.** Optional backup and sharing between devices through a self-hosted server; `store.js` is the only place to change.
- **Focus preferences.** For example more chest, or jumping higher. See [ADR 0001](adr/0001-home-workout-app.md), section 6.
- **Calendar view.** A month with the training days marked, above or instead of the workout list in Progress. Tap a day to see the workout.
- **Stretching.** A short, timed session without levels, using the existing timer and places. Needs its own exercises, texts, pictograms and sources. Should not count as a strength workout. Try one fixed 10-minute routine before building a whole mode.
- **Breathing routine.** The screen fills up to breathe in and empties to breathe out, in a chosen pattern such as box breathing (in, hold, out, hold, 4 seconds each). Works without reading, sound or levels. Could follow a workout or stand alone on rest days. Check the patterns and any claims about their effect against sources first.
- **Add a workout to the calendar.** A web app can't write to the iPhone calendar by itself; it can only offer a calendar file to add by hand, once per workout. Weak fit unless sync brings a calendar feed.
- **Scheduling.** Goes against "no fixed weekdays" (ADR 0001, section 1). Reminders would need a server. A repeating entry in the phone's calendar does the same job today.

## To check on a real iPhone

- Voice: does music get quieter or stop, does it come back, is the voice audible on mute?
- Music: does it keep playing after watching an exercise video in between?
