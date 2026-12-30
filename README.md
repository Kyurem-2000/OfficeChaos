# OFFICE CHAOS

A pixel office you walk around in, meet coworkers and play mini-games together. It is a static website (Vite, JavaScript, Phaser) for GitHub Pages, with Firebase for logins and live data. The free Firebase plan is enough.

## The building

| Floor | What is there |
| --- | --- |
| Ground floor | Front doors (go home), reception, leaderboard, cafe, 7E Mini Mart, uniform shop |
| Level 1 | Labs 1A to 1D, pantry with Keyboard Racing, Brain Battle, Territory Wars and Paper Toss |
| Level 2 | Labs 2A to 2D, pantry with Draw & Betray, Office Impostor and Memory Files |
| Level 3 | Game lounge: Blackjack casino table, UNO, Monopoly and Monopoly Deal |

The lift and the stairs beside it connect all floors. Walk with the arrow keys or WASD and use things with E or Space. Phones get an on-screen pad; slide your thumb to change direction.

- **Hours:** anyone can enter and play at any time. Working hours are 7 AM to 6 PM Singapore time, every day. Outside them, idle and offline characters are cleared and active players stay. The admin can change the hours.
- **Status:** green is online, red is gaming, yellow is idle (2 minutes without input) or working (offline). During working hours, a player who closes the game without going home sits at their own lab desk. After hours, they are cleared.
- **Points:** everyone starts with 50. Matches pay their score. Solo games pay up to 25 a round and 200 a day. Points buy food and clothes; spending does not lower the leaderboard.

## The games

| Game | Alone | With coworkers | Longest match with coworkers |
| --- | --- | --- | --- |
| Blackjack (table chips only) | Against the dealer, with 0 or 2 CPU players | 2 to 7 | 12 minutes |
| UNO | 1 to 3 CPU players | 2 to 8 | 12 minutes |
| Monopoly | 1 to 3 CPU players | 2 to 8 | 40 minutes |
| Monopoly Deal | 1 to 3 CPU players | 2 to 5 | 25 minutes |
| Keyboard Racing, Brain Battle, Territory Wars | 1 to 3 CPU players | 2 to 8 | 32 to 45 seconds |
| Draw & Betray | No | 2 to 8 | 45 seconds |
| Office Impostor | No | 4 to 8 | 55 seconds |
| Paper Toss, Memory Files | Yes | No | no limit |

Solo matches start at once and run on the player's own device. They pay up to 25 points a round and 200 a day, and don't count for the leaderboard. Solo card and board games have no timer and are saved in the browser, so you can leave and continue later.

With coworkers, card and board games end as soon as someone wins, or when the clock runs out and the best position wins. Each turn has a timer. After two missed turns in a row, the game plays quickly for that player and they earn no points, unless they come back and make a move.

## Try it now, without Firebase

```powershell
npm ci
npm run dev
```

This is demo mode: players are saved in your browser only. Each tab is a separate player. The demo admin is `admin` / `DemoX`.

## Go online

### 1. Firebase

1. Create a project on the **Spark** (free) plan at console.firebase.google.com and register a **Web app**. Keep its config values for step 3.
2. In **Authentication → Sign-in method**, turn on **Email/Password**. Players never see an email address; the game makes one from a random code. In **Settings → Authorized domains**, add `YOUR-USER.github.io`.
3. **Create the admin before anyone else can use the site.** In **Authentication → Users → Add user**, enter the email `kyuremex310@gmail.com` and your admin password. Whoever owns this email is the admin.
   To add it from a password hash instead, run `npm run admin:hash` and then the import command it prints (run `npx firebase-tools login` first).
4. Create a **Realtime Database** in locked mode. Open **Rules**, paste the whole of `database.rules.json` and publish.

In the game, log in with the name `admin`.

### 2. GitHub

1. Push this folder to a public repository with a `main` branch.
2. In **Settings → Secrets and variables → Actions → Variables**, add `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID` and `VITE_FIREBASE_APP_ID`. These are public settings, not passwords.
3. In **Settings → Pages**, choose **GitHub Actions** as the source, then run the workflow or push to `main`.

To use the same Firebase project on your computer, create a file named `.env.local` in the project folder with these five lines, using the same values as above:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
```

## Admin

The **Admin** button appears when you log in as `admin`. You can find players, give or take points, send someone home, reset a password, delete a player and change working hours. The admin has unlimited points, every outfit and free food, can log in at any hour and is never sent home for being idle.

- **Reset password** sets it to `Centific`, keeps everything the player owns and asks them to choose a new one. Until they do, anyone who knows the default can log in as them, so tell them right away.
- **Delete player** removes the character, points and scores and frees the name.
- Firebase does not let a website change or remove another person's login. A reset therefore creates a new login and disconnects the old one, and a delete disconnects it. The old entries stay in the Firebase user list, unable to do anything. You can clear them out there now and then.

## Change things

- Prices, clothes, food, default hours and the default password: `src/data/catalog.js`. Then run `npm run rules` and publish `database.rules.json` again, because the database checks prices and working hours too.
- Rooms and furniture: `src/world/maps.js`. Pictures: `src/world/art.js` and `src/world/characters.js`.

## Tests

`npm test` checks scoring, the card and board game rules (including thousands of random moves), working hours and that every machine, desk and door can be reached. `npm run test:multiplayer` plays the game in several browsers. Start `npx firebase-tools emulators:start --only auth,database --project demo-office-chaos` first and set `VITE_USE_EMULATORS=true`. `node scripts/tables.mjs` plays the card and board games the same way, and `node scripts/phone.mjs` checks phone screens, the touch pad and every solo game.

## Security and limits

- Passwords are stored and checked by Firebase Authentication, never in the game's database.
- The database rules enforce unique names, prices, balances, admin rights and who may change what.
- Scores come from players' browsers. A technical player could cheat at the mini-games, automate typing or claim solo points up to the daily limit. Stopping that needs a paid game server.
- In multiplayer games the host's browser submits the results. Trivia answers, and the hidden cards and dice in the card and board games, are readable by a player who inspects the traffic.
- The free plan allows 100 people connected at once and has a monthly download limit.
- Old game tables stay in the database under `rooms`. You can delete that branch in the Firebase console when nobody is playing.
