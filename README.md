# StudyCircle

A small, private study accountability app for up to 15 members.
*"Don't just tell us you studied. Tell us what you learned."*

- **Frontend:** React 18, Tailwind CSS, React Router (built with Vite)
- **Backend:** Firebase Authentication (email + password) and Cloud Firestore
- **Hosting:** Vercel (or any static host)
- **Installable app (PWA):** manifest, icons, service worker, install prompt and iPhone guide

There is no server to run. All the important rules are enforced by `firestore.rules`, which runs on Google's servers.

---

## Go live in 5 steps (about 15 minutes)

### 1. Create the Firebase project
1. Go to <https://console.firebase.google.com> and click **Create a project** (name it `studycircle`). Google Analytics is not needed.
2. On the project home page, click the **Web** icon (`</>`) to add a web app. Name it `StudyCircle` and click **Register app**. You don't need Firebase Hosting.
3. Firebase shows a `firebaseConfig` block. Keep it open: you need `apiKey`, `authDomain`, `projectId` and `appId`.

### 2. Turn on sign-in
**Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save.**

### 3. Create the database and paste the rules
1. **Build → Firestore Database → Create database.** Choose **production mode** and a location (`europe-west1` or `africa-south1` are close to Nigeria).
2. Open the **Rules** tab, delete everything there, paste the whole contents of `firestore.rules` from this folder, and click **Publish**.

> This step is what stops cheating: one report per day, nobody can edit someone else's report, and no more than 15 members. Don't skip it.

### 4. Deploy on Vercel
1. Put this folder in a new GitHub repository (or use `npx vercel` from this folder).
2. On <https://vercel.com>, click **Add New → Project** and import the repository. Vercel detects Vite automatically.
3. Before you click Deploy, open **Environment Variables** and add these four values from step 1:

   | Name | Value |
   | --- | --- |
   | `VITE_FIREBASE_API_KEY` | `apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` |
   | `VITE_FIREBASE_APP_ID` | `appId` |

4. Click **Deploy**. You'll get a link like `https://studycircle.vercel.app`.

> If you add or change environment variables later, redeploy (Deployments → ⋯ → Redeploy) so they take effect.

### 5. Set up the group and invite members
1. Open `https://YOUR-SITE/setup` **straight away** and create your account. The first account becomes the **group admin**.
2. Go to **Profile → Admin: invite members → Create invite link**, then tap **Send on WhatsApp** or **Copy link**.
3. Each link works once and expires after 14 days. You can lock a link to one email address.
4. Members open their link, create an account and start checking in. They can install the app from their browser (on iPhone: Safari → Share → **Add to Home Screen**).

The admin can also remove a member from **Profile → Manage members** to free a place.

---

## How it works

| Rule | How it's enforced |
| --- | --- |
| Only invited people can join, max 15 | Joining claims a single-use invite and adds 1 to the member count in one write; the rules reject a count above 15. |
| One check-in per day | Each report is saved as `memberId_YYYY-MM-DD`, so there can only ever be one per member per day. |
| Days use Lagos time | The rules work out today's date in Africa/Lagos (UTC+1) from Google's clock, not the phone's. |
| Only edit your own report, and only today's | Checked in `firestore.rules`. |
| Course, topic, duration > 0, summary of 150+ characters | Checked in the form **and** in the rules. |
| Streaks, total days and hours | Calculated from each member's day totals (`stats/{id}`), which can only change together with that day's report. |
| Stay signed in | Firebase keeps the session on the device until **Log out**. |
| Offline | The app opens from cache and shows an offline banner. A report is only marked as submitted once Firebase confirms it. Unsent writing is kept as a local draft. |

### Changing the settings
The 15-member cap and the 150-character minimum are set in **both** `src/config.js` and the top of `firestore.rules`. Change both, then republish the rules in Firebase and redeploy on Vercel.

---

## Run it on your computer (optional)

```bash
npm install
cp .env.example .env.local   # then fill in the four Firebase values
npm run dev                  # opens on http://localhost:5173
npm test                     # streak and date tests
```

Note that local development uses the same Firebase project as the live site.

## Project structure

```
firestore.rules         Security rules: paste into Firebase → Firestore → Rules
src/config.js           Member cap, summary minimum, time zone
src/firebase.js         Firebase setup (stays signed in)
src/lib/api.js          Sign-up, invites, saving reports, reactions
src/lib/stats.js        Streak / totals / ranking logic (+ tests)
src/context/            Signed-in member and live group data
src/pages/              Dashboard, Check-in, Activity, Report, Leaderboard, Profile, Sign in / Join / Setup
src/components/         Layout (sidebar + bottom nav), cards, install prompt, admin panel
public/                 manifest, service worker, icons
```
