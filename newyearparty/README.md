# พ.แพะ พาเฮ 2027

The invitation and gift-exchange site for the บขย. New Year party. It is mobile first and shared through LINE.

- Members see eight steps: who are you → personal invitation and RSVP → timeline → activities → gift rules and opt in → waiting room → game-show draw → "แล้วมาเจอกัน!" poster.
- Organizers use `/admin`: overview, members, PINs and links, photos, event details, draw control, matching check, CSV export, budget, and audit log.

Stack: Next.js 15 (App Router), TypeScript, Tailwind v4, Framer Motion, Postgres (Supabase or any Postgres) through `postgres.js`, deployed on Vercel.

## Run locally

```bash
cd newyearparty
cp .env.example .env.local      # then fill in the 3 values
npm install
npm run dev                     # http://localhost:3000 , organizers at /admin
```

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Postgres connection string. On Supabase, use the **Transaction pooler** URI (port 6543). |
| `ADMIN_PASSWORD` | Password for `/admin`. Use a long one. |
| `SESSION_SECRET` | Random string of 32+ characters that signs cookies, e.g. `openssl rand -hex 32`. |

You don't need to run a migration. On first start the app creates its tables and seeds the 17 members, the event details and the budget. Each member gets a random 4-digit PIN and a personal link.

## Deploy (Vercel + Supabase)

1. Create a Supabase project. Under Project Settings → Database → Connection string → **Transaction pooler**, copy the URI and put the password in it.
2. In Vercel, choose New Project → import `parujw/PTGaming` and set **Root Directory = `newyearparty`**. The framework is detected as Next.js.
3. Add the three environment variables above under Settings → Environment Variables, then deploy.
4. Open `/admin` and log in. Then, in this order:
   - **Members**: match each person to the right photo from the library (s01–s18) or upload a new one. Set the costume name.
   - Under each member, press "คัดลอกข้อความส่ง LINE" to copy the personal link and PIN, and send it to that person.
   - **Event details**: change the date and venue when they are confirmed. No code changes are needed.

## How the draw works

The draw moves through five phases, controlled from `/admin` → จับฉลาก:

`open` (sign-up) → `closed` → `matched` (Generate) → `revealing` (members draw) → `ended`

- **Generate** builds the matching on the server in a single transaction. It uses a uniform random derangement (Fisher–Yates with crypto RNG and rejection), so nobody draws themselves. A UNIQUE receiver constraint plus a check constraint block self-matches and duplicate receivers at the database level. After this, the participant list is locked.
- The animation in the browser is only a show. The receiver was fixed by the server, and refreshing or replaying always gives the same person.
- `/api/me/reveal` returns only the logged-in member's own result. The admin dashboard shows only a validation check (counts) and never shows who got whom.
- **Reset** requires typing `RESET` and giving a reason, and is written to the audit log.
- Budget figures appear only in `/admin`.

## Images

- `public/art/photos/p01–p18.jpg` are the real photos, shrunk to 640 px.
- `public/art/characters/c01–c04.jpg` are portraits made from the real photos with the costume changed. They were made in Canva AI with photo references: chest-up, front facing, same face, purple-pink game-show background, no text on the image.
- Members without a costume portrait use their real photo in a costume frame. Members without any photo show a "พ." badge. The system never creates a face.
- You can add more costume portraits through `/admin` → member → "ภาพแต่งชุด". Uploads are stored in the database.
- Goats and scene props are hand-drawn SVG (`components/Goat.tsx`, `components/Art.tsx`), so the style is consistent and they animate.

## Tests

```bash
npm test                                   # derangement / matching-check unit tests
# Full flow against a running server with an EMPTY test database (it changes data):
E2E_BASE_URL=http://localhost:3100 E2E_ADMIN_PASSWORD=... npm test
```
