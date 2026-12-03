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
# admin link locally: http://localhost:3000/a/<admin_key> (open meta/secret in the emulator)
npm run emulator                # terminal 1: Firestore emulator on port 8080
npm run dev                     # terminal 2: http://localhost:3000 , organizers at /admin
```

On first start, the app seeds the 17 members, the event details and the budget by itself. Each member gets a random 4-digit PIN and a personal link.

| Variable | What it is |
|---|---|
| `ADMIN_PASSWORD` | Optional: password login for `/admin`. Without it, use the admin link from `meta/secret` |
| `SESSION_SECRET` | Optional: cookie-signing key. Without it, the server generates one and keeps it in Firestore |
| `FIREBASE_SERVICE_ACCOUNT` | Only when running outside Firebase (e.g. Vercel or local against a real project): the service-account JSON |
| `FIRESTORE_EMULATOR_HOST`, `GCLOUD_PROJECT` | Only when using the emulator |

## Deploy to Firebase App Hosting (all in the browser, no terminal)

Project: `newyearparty2026-323e8` (Blaze plan, which App Hosting requires).

1. **Firestore Database**: create it in `asia-southeast1`, **Production mode**. The default Production rules already block all browser access, which is exactly what this app needs (`firestore.rules` holds the same rules).
2. **App Hosting** → Get started / Create backend:
   - Connect GitHub and choose `parujw/PTGaming`
   - **App root directory: `newyearparty`**
   - Live branch: the branch to deploy (for example `claude/cool-mccarthy-ggc1ar`)
   - Region: `asia-southeast1` → Finish and deploy

   Each push to that branch rolls out automatically.
3. Once it is live, open the site once (e.g. `https://…hosted.app`). On first start the server creates the members, event details, budget and keys by itself.
4. **Get the admin link (no password)**: Firestore Database → `meta` → `secret` → copy `admin_link_path` (`/a/…`) → append it to the site address → open it. That browser stays signed in as an organizer for 30 days.
   - If the link leaks, delete the `admin_key` field. The server issues a new link after its next restart or rollout.
   - Want a password as well? Set an `ADMIN_PASSWORD` environment variable on the backend (Settings → Environment, as a secret) and roll out again.
5. In `/admin`: match each member to their real photo and costume portrait (s01–s18), then send each person their link and PIN on LINE.

You don't need `SESSION_SECRET`: the server generates the cookie-signing key itself and keeps it in `meta/secret`.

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
E2E_BASE_URL=http://localhost:3100 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 GCLOUD_PROJECT=demo-pgoat npm test
```
