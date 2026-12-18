# Pawsible

Pet adoption for rescue shelters around the world. Adopters browse animals by species and country, get matched on their home and routine, and apply in a few minutes. Shelter staff review applications, choose a family and keep everyone informed. English and Bahasa Melayu.

Built with Next.js 16 (App Router, React 19), TypeScript, PostgreSQL and Prisma.

> Portfolio project. Shelters, pets and people in the seed data are invented. Photos from Unsplash.

## What it does

**For adopters**
- Browse pets with filters for species, country, age and who they get on with. Filters live in the URL, so any search can be shared.
- Find a match: six questions, and every available pet is scored with the reasons shown ("Good with children", "Large dog, needs space"). Scoring runs in the browser and the list re-orders as you answer.
- Apply, follow each application through sent, review and decision, and withdraw while it is waiting.
- Save pets, get notifications, earn reward points and post updates from home after adopting.

**For shelter staff**
- Dashboard with real figures: applications waiting, pets available, adoptions in the last 30 days, typical time to a decision, applications per month.
- Application queue that shows how many people want the same pet. Approving one adopts the pet, closes the others and notifies everyone, in one transaction.
- Add and edit pets, put a pet on hold, re-open an adoption that fell through.

**Shelters** across 11 countries, each with a page, shown on a dot map of the world drawn from Natural Earth data (no map API key needed).

## Adoption rules

These live in [`lib/adoptions.ts`](lib/adoptions.ts) and are covered by integration tests.

| Rule | How it is enforced |
| --- | --- |
| Applying does not lock the pet. Several people can apply and staff choose. | Pet status only changes on approval. |
| One open application per person per pet. Withdrawn or unsuccessful applicants may apply again. | Partial unique index on `(user_id, pet_id) WHERE status IN ('PENDING','APPROVED')`. |
| At most 5 applications waiting per person. | Checked inside the submit transaction. |
| Only one application per pet can be approved, even if two staff click at once. | The pet row is locked (`SELECT ... FOR UPDATE`), then both updates are conditional (`WHERE status = 'PENDING'`, `WHERE status <> 'ADOPTED'`). |
| Approving closes every other open application for that pet and tells those applicants. | Same transaction. |
| Staff accounts cannot apply. A decision cannot be changed once made. | Checked in the service layer. |

## Reward points

Points for joining, a first application, an approved adoption, an update from home, saving a pet (once per pet) and a daily visit. Each award locks the user row for the length of its transaction, so concurrent requests cannot pay a one-time award twice or overwrite each other's totals. If the database fails mid-award, the award is queued and admins are notified; the retry worker claims each item atomically.

## Security

- Passwords hashed with bcrypt. The session token carries only the user id; role and points are read from the database on every request, so a role change applies at once.
- Sign-in throttled to 5 failed attempts per email and 30 per IP in 15 minutes, stored hashed. Unknown emails take the same time as wrong passwords.
- Registration and applications are rate limited. Inputs validated with zod; unknown query parameters are ignored rather than causing errors.
- Uploads: staff only, 5 MB limit, type checked from the file's bytes.
- Public endpoints never return who applied for a pet. The leaderboard shows first names and initials only.
- Safe redirects after sign-in (same-site paths only). Security headers including `frame-ancestors 'none'` and HSTS.
- `DEMO_MODE=true` lets visitors try the staff side without being able to add, edit or delete content, and masks real registrants' emails.

## Run it locally

Requires Node.js 20.9+ and Docker.

```bash
cp .env.example .env            # then set NEXTAUTH_SECRET
docker compose up -d            # PostgreSQL on 127.0.0.1:5544, with a separate test database
npm ci
npm run db:deploy               # apply migrations
npm run db:seed                 # sample shelters, pets and people (safe to run again)
npm run dev                     # http://localhost:3100
```

Sample accounts (password in brackets):

| Role | Email |
| --- | --- |
| Admin | admin@pawsible.com (admin123) |
| Shelter staff | mod@pawsible.com (admin123) |
| Adopter | alice@example.com (user123) |

## Tests

```bash
npm test          # 51 unit and integration tests
npm run typecheck
```

Unit tests cover matching, search parsing, formatting, translations (every key used in the code exists in both languages, with the same placeholders) and safe redirects. Integration tests run against a real PostgreSQL database and include concurrency cases: the same person applying three times at once, two staff approving different applicants for the same pet at the same moment, and a one-time award triggered five times at once. One of these found a deadlock in an earlier version of the approval transaction.

The test runner refuses any database whose name does not contain `test`. GitHub Actions runs type checking, tests and a production build against a PostgreSQL service on every push.

## Project layout

```
app/            pages and API routes (app/api/*)
components/     UI components
lib/            business logic: adoptions, pets, points, match, i18n, auth, rate limiting
prisma/         schema, migrations, seed
tests/          unit and integration tests
scripts/        world map generator, test database setup
```

## API

All responses are JSON: `{ "data": ... }` or `{ "error": "code" }` with a matching status code.

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/pets?species=&country=&age=&kids=1&pets=1&status=&sort=&page=` | Public |
| GET | `/api/pets/:id` | Public |
| POST, PATCH, DELETE | `/api/pets`, `/api/pets/:id` | Staff (delete: admin) |
| GET | `/api/shelters` | Public |
| GET, POST | `/api/adoption` | Signed in (staff see all) |
| PATCH | `/api/adoption/:id` `{ status: APPROVED or REJECTED, reviewNote? }` | Staff |
| DELETE | `/api/adoption/:id` | The applicant (withdraw) |
| POST, DELETE | `/api/favorites/:petId` | Signed in |
| GET, POST | `/api/reviews/:petId` | Public / the adopter |
| GET, PATCH | `/api/notifications`, `/api/notifications/:id` (or `all`) | Signed in |
| GET | `/api/leaderboard`, `/api/dashboard` | Public / staff |
| GET, POST | `/api/rewards/retry-queue` | Admin |
| POST | `/api/upload` | Staff |
