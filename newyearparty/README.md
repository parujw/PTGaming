# พ.แพะ พาเฮ 2027

The invitation and gift-exchange site for the บขย. New Year party. It is mobile first and shared through LINE.

- Members see eight steps: who are you → personal invitation and RSVP → timeline → activities → gift rules and opt in → waiting room → game-show draw → "แล้วมาเจอกัน!" poster.
- Organizers use `/admin`: overview, members, PINs and links, photos, event details, draw control, matching check, CSV export, budget, and audit log.

Stack: Next.js 15 (App Router), TypeScript, Tailwind v4, Framer Motion, **Firebase**: Firestore as the database and App Hosting to run Next.js. Every database call happens on the server through `firebase-admin`. Browsers never connect to Firestore directly, and `firestore.rules` blocks all client access.

## Run locally (Firestore emulator; Java 11+ required)

```bash
cd newyearparty
npm install
cp .env.example .env.local      # already points at the emulator
npm run emulator                # terminal 1: Firestore emulator on port 8080
npm run dev                     # terminal 2: http://localhost:3000 , organizers at /admin
```

On first start, the app seeds the 17 members, the event details and the budget by itself. Each member gets a random 4-digit PIN and a personal link.

| Variable | What it is |
|---|---|
| `ADMIN_PASSWORD` | Password for `/admin` (use a long one) |
| `SESSION_SECRET` | Random string of 32+ characters that signs cookies, e.g. `openssl rand -hex 32` |
| `FIREBASE_SERVICE_ACCOUNT` | Only when running outside Firebase (e.g. Vercel or local against a real project): the service-account JSON |
| `FIRESTORE_EMULATOR_HOST`, `GCLOUD_PROJECT` | Only when using the emulator |

## Deploy to Firebase App Hosting

App Hosting requires the **Blaze** plan (pay as you go). For a 17-person event the usage should stay within the free tier, but you must attach a card.

1. Firebase Console → create a project (or use an existing one) → upgrade to Blaze.
2. Build → **Firestore Database** → Create database → choose region `asia-southeast1` (Singapore) → Production mode.
3. In the terminal:
   ```bash
   cd newyearparty
   npx firebase login
   npx firebase use default                    # project newyearparty2026-323e8 (set in .firebaserc)
   npx firebase deploy --only firestore:rules  # deploy the deny-all rules
   npx firebase apphosting:secrets:set pgoat-admin-password   # type the admin password
   npx firebase apphosting:secrets:set pgoat-session-secret   # type a random 32+ character string
   ```
4. Build → **App Hosting** → Create backend → connect GitHub `parujw/PTGaming`:
   - Branch: choose the one to deploy
   - **App root directory: `newyearparty`**
   - Region: `asia-southeast1`

   Each push to that branch deploys automatically. If a step asks you to grant the backend access to the secrets, accept it, or run `npx firebase apphosting:secrets:grantaccess pgoat-admin-password,pgoat-session-secret --backend newyearparty`.
5. Open `https://<backend>.<region>.hosted.app/admin` and log in. Then, in this order:
   - **Members**: match each person to the right photo from the library (s01–s18), or upload a new one.
   - Under each member, press "คัดลอกข้อความส่ง LINE" to copy the personal link and PIN, and send it to that person.
   - **Event details**: change the date and venue when they are confirmed.

### Firestore layout

| Path | Contents |
|---|---|
| `members/{m01…}` | Nickname, character, photos, PIN, link token, answers |
| `meta/event`, `meta/draw` | Event details; draw phase plus the locked participant list |
| `matches/{giver}` | Who that person gives to. Only the server reads it |
| `receivers/{receiver}` | Prevents duplicate receivers: `create()` fails if the doc already exists |
| `auditLog`, `budget`, `assets` | Log, budget (admin only), uploaded images (up to 900 KB each) |

## How the draw works

The draw moves through five phases, controlled from `/admin` → จับฉลาก:

`open` (sign-up) → `closed` → `matched` (Generate) → `revealing` (members draw) → `ended`

- **Generate** builds the matching on the server in a single Firestore transaction. It uses a uniform random derangement (Fisher–Yates with crypto RNG and rejection), so nobody draws themselves. It validates the result, then `create()`s both `matches/{giver}` and `receivers/{receiver}`, so duplicates are impossible. After this, the participant list is locked. Tested with 6 simultaneous Generate requests: exactly 1 succeeded.
- The animation in the browser is only a show. The receiver was fixed by the server, and refreshing or replaying always gives the same person.
- `/api/me/reveal` returns only the logged-in member's own result. The admin dashboard shows only a validation check (counts) and never shows who got whom.
- **Reset** requires typing `RESET` and giving a reason, and is written to the audit log.
- Budget figures appear only in `/admin`.

## Images

- `public/art/photos/p01–p18.jpg` are the real photos, shrunk to 640 px.
- `public/art/characters/c01–c18.jpg` are portraits made from the real photos with the costume changed. They were made in Canva AI with photo references: chest-up, front facing, same face, purple-pink game-show background, no text on the image.
- All 18 photos have a costume portrait. A member added later without one uses their real photo in a costume frame. Members without any photo show a "พ." badge. The system never creates a face.
- You can add more costume portraits through `/admin` → member → "ภาพแต่งชุด". Uploads are stored in Firestore.
- Goats and scene props are hand-drawn SVG (`components/Goat.tsx`, `components/Art.tsx`), so the style is consistent and they animate.

## Tests

```bash
npm test                                   # derangement / matching-check unit tests
# Full flow against a running server on the emulator (it changes data, never run it against the real project):
E2E_BASE_URL=http://localhost:3100 E2E_ADMIN_PASSWORD=... npm test
```
