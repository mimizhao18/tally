# Tally

A small-group app for college friends. Three things, no feed:

1. **Group streaks.** The crew shares a goal (gym, study, lights out by 1am). Each person checks in once a day with a photo. The streak lives or dies together.
2. **IOUs, not cash.** Break a streak or lose a bet and you owe a treat or a favor (boba, dinner, pick the playlist, be the DD). The app tracks who owes whom. No money moves, so no gambling rules.
3. **Drops.** A shared photo dump for a trip or night out. Everyone adds photos, nobody sees any of them until the reveal, then it all lands as one collage.

Built with Expo SDK 58, Expo Router, React Native 0.88, TypeScript. Same setup as the other projects here (`src/app` routes, Inter + Ionicons, AsyncStorage).

## Run it

```powershell
cd tally
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone (same Wi-Fi). Press `w` for a browser preview.

```powershell
npm run typecheck   # TypeScript
npm test            # 20 checks on the streak / IOU / bet / drop rules
```

## Demo script (about 4 minutes)

The app opens on a seeded crew, **Dorm 4B** (you are Alex).

1. **Streaks tab.** The ring has one segment per friend: three are in, you and Jordan are not. Tap **Check in**, snap or pick a photo, submit. Your segment fills. Swap goals with the chips at the top.
2. **Bets tab.** Top card is your tab (what you're owed, what you owe). Open **Live**, take a side on a bet, vote on one. Tap **+** to make a bet from a template. **Settle up** shows IOUs with "Got it" / "I paid".
3. **Drops tab.** *Sunday at Pacific Beach* is sealed: blurred teaser, countdown, who has contributed. Open it, add a photo, then **Reveal now**, **Open the drop**. The collage animates in. Tap a photo to heart it.
4. **Crew tab, Presenter tools.** This is the payoff. Tap **Skip to tomorrow**: Gym has no freezes left and two people missed, so the 12-day streak breaks and the Streaks tab shows the recap with two new IOUs. Then **Crew settles the open bet** to watch a bet resolve into IOUs. **Reset demo data** starts over.

## Rules (all in `src/logic/engine.ts`)

- **Day end.** Everyone checked in: streak +1. Someone missed and a freeze is left: the freeze is used, streak holds. Someone missed and no freezes: streak resets and each person who missed owes one stake to someone who checked in. Nobody checked in: nothing happens.
- **Bets.** Pick a subject, a stake, a side. Crew votes on the outcome; 3 of 5 settles it. Each loser owes each winner one stake. If nobody took the other side, the bet is void.
- **Drops.** Photos can be added only while sealed. A drop reveals at its set time or when someone taps Reveal now.

## What is real and what is mocked

Real: all the rules above, photo capture and picking (Expo Image Picker), saved state on the device (AsyncStorage), haptics, the reveal animation.

Two modes, chosen on the first screen:

- **Demo crew** (offline, on this phone): the other four friends are seeded and the Presenter tools stand in for them. Sample photos come from picsum.photos.
- **Real crew** (Supabase): sign in, start a crew or join one with an invite code. Check-ins, pledges, IOUs, goals and drops sync live between phones.

## Next up

Real push notifications (needs a dev build, not Expo Go), phone-number invites, a gallery of past streak recaps.

## Layout

```
src/app/            routes (tabs: index, bets, drops, crew; modals: check-in, new-bet, new-drop; drop/[id])
src/logic/engine.ts pure game rules, no React
src/store/          state, persistence, demo vs live mode
src/backend/        Supabase client and the live data layer (fetch to State, actions to RPCs)
src/data/seed.ts    demo crew
src/ui/             design kit (Text, Button, Card, Avatar, StreakRing, Toast)
scripts/            rule checks (check-engine.ts), optional live end-to-end check (e2e-live.ts)
```

## Look

One warm, cozy style: solid peach background, bold brown outlines, hard shadows and rounded Nunito type. Mascots: Ember (streaks), Boba (bets), Snap (drops), plus animal avatars for friends.

## Bets, in short

- Pick a stake from a compact dropdown (treats, favors, dares) or type your own with **Other**. Stakes are never cash.
- Closing time is a quick chip or any date and time from the built-in calendar.
- Sides lock when the bet closes; only then can friends vote on whether it happened.
- Paying is two steps: the debtor taps **I paid**, the creditor confirms **Got it**.
- Bets nobody resolves are voided after 3 days.

## Live mode (Supabase)

The schema, row-level security, game rules (SECURITY DEFINER functions), private photo storage and realtime are applied to the project. Sealed-drop photos are hidden by the database itself, even from the person who uploaded them. All writes go through functions, so a modified client cannot cheat.

Setup for a fresh checkout: copy `.env.example` to `.env.local` and fill in the project URL and publishable key (the repo's `.env.local` already points at the current project).

Sign-in is email and password. Two dashboard settings matter (Authentication):

- **Confirm email** is on by default, so new accounts must tap the link in their inbox once. Turn it off under Sign In / Providers → Email for instant sign-up while testing.
- **Anonymous sign-ins** are off. Turn them on under Sign In / Providers and a "Just look around as a guest" button appears on the sign-in screen.

How it behaves:

- The client fetches the crew and maps it to the same `State` the demo uses, so every screen works in both modes. Realtime changes, app foreground and a 60 second timer refresh it.
- Missed days are closed lazily when anyone opens the app (`sync_crew`). Photos are uploaded to private buckets and shown through signed URLs.
- A crew started with **Demo clock** on can skip days from the Crew tab. Crews without it follow the real calendar.
- Presenter tools that fake friends (everyone checks in, crew settles a bet) exist only in the offline demo.

Optional check against the real project: `E2E_A=... E2E_B=... E2E_PW=... npx tsx scripts/e2e-live.ts` (two confirmed email users; creates one throwaway crew).

## Goals, pledges, and icons

- **Group goals**: everyone does the same thing (study, lights out). **Personal goals**: each person sets their own task, but the whole crew shares one streak. Both can be **daily** (close at midnight) or **weekly** (close Sunday night). Start one from the "New goal" chip on Streaks.
- Only people who have set a task are in a personal streak, so a friend can join later without breaking it.
- **Pledges**: you can only bet on yourself ("I will ..."). You are locked in on your own side and cannot vote on your own pledge. Friends back or doubt you, and the others settle it by majority.
- **Who can weigh in**: a pledge goes to the whole crew by default. "Pick friends" limits who can back it and settle it; everyone else just sees it. The vote threshold counts only the invited friends. Enforced in the app and in the database (migration 06).
- **Reminders**: Crew tab → "Remind me to check in" schedules a local 8:30pm notification (phones only, no server push needed).
- **Call BS**: under a friend's proof on Today, tap "Call BS". When a majority of the others agree, the check-in is thrown out and they can try again. Tap again to take your flag back.
- **Swipe** the streak card left or right on Today to move between streaks (the dots and chips follow).
- **Cheers**: tap the heart under a friend's proof to cheer them (tap again to undo). They see the count on their own proof. **Double-tap the proof photo** to cheer with a big heart burst.
- **Look**: one warm, cozy style with a solid peach background, bold brown outlines, rounded Nunito type and high contrast.
- **Check in to see**: friends' proof photos stay blurred until you have checked in yourself, so everyone posts before they peek. Two photos are free to look at; the rest unblur once you are in. Zero-cheer proofs say "Be first". Streaks at 7, 14, 30, 50, 100 and 365 days get a milestone pill.
- **Timezones**: a new crew uses your phone's timezone, so "end of day" and the nightly close match where you live.
- **Instant feel**: check-ins, cheers, flags, bets and hearts show immediately, then the server's answer replaces them. If something fails you get a toast and the app re-syncs.
- **Crash safety**: an error screen with "Try again" replaces a blank page.
- **Nightly close**: a pg_cron job (`tally-close-due-days`, hourly) closes finished days for every crew even if nobody opens the app.
- Check-ins and new streaks fire a confetti burst; live crews support pull-to-refresh.
- Presenter tools on the Crew tab can skip to tomorrow or to the end of the week.
- **Icons**: no emoji. Every sticker is drawn in code in `src/ui/doodles.tsx` (wobbly outlines, off-register colour fills).
- **Backed vs Prove me wrong**: a pledge is Backed by default (friends back you, if you fail you owe each backer, if you keep it nobody owes). Choose Prove me wrong to let friends doubt you. Both modes are enforced in the app and in the database.
