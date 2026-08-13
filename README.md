# School Online Voting System (SOVS)

A full-stack web app for running student elections: sign up with your index
number, vote once per category, change a mistaken vote exactly one time, and
give the electoral management team a live results dashboard.

Built for the Software Engineering course project (topic: **Online Voting
System**).

---

## Tech stack

| Layer    | Technology |
|----------|------------|
| Backend  | Node.js, Express, SQLite (`better-sqlite3`), JWT auth, bcrypt password hashing |
| Frontend | Plain HTML/CSS/JS (no build step), served by the same Express server |
| Storage  | Single SQLite file (`backend/db/voting.db`) — zero external DB setup |

Everything runs from one process, so grading/demoing is a single `npm start`.

## Project structure

```
school-voting-system/
├── backend/
│   ├── db/
│   │   ├── database.js     # schema + connection
│   │   └── seed.js         # creates management account + sample categories
│   ├── middleware/
│   │   └── auth.js         # JWT sign/verify, role guards
│   ├── routes/
│   │   ├── auth.js         # signup, login
│   │   ├── vote.js         # categories, cast/change vote, my ballot
│   │   └── admin.js        # results summary, rejection log (management only)
│   ├── server.js
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── index.html           # login
    ├── signup.html          # registration
    ├── vote.html            # student ballot
    ├── admin.html           # management dashboard
    ├── css/style.css
    └── js/ (api.js, vote.js, admin.js)
```

## How the four requirements are implemented

1. **Login / signup with index number** — `signup.html` collects full name,
   index number, and password; `login.html`/`index.html` authenticates
   against it. Passwords are hashed with bcrypt; sessions use a signed JWT
   stored in the browser.

2. **One vote per category** — the `votes` table has a
   `UNIQUE (user_id, category_id)` constraint, so a user can only ever have
   one row per category. The first vote is a plain `INSERT`.

3. **Change a vote once if you picked the wrong person** — each vote row has
   a `change_used` flag. The second `POST /api/votes` for the same category
   is allowed and flips `change_used` to 1; any attempt after that is
   rejected with a clear error and logged.

4. **Only management sees totals** — the `role` column (`voter` /
   `management`) gates `/api/admin/*` behind `requireManagement` middleware.
   The dashboard shows total votes cast, total rejected attempts, per
   -candidate tallies, and a rejection audit log.

Every blocked attempt (duplicate vote, exceeding the one-change limit,
voting for a nonexistent candidate) is written to a `rejected_votes` table,
which is what "total votes rejected" reports on the dashboard.


Then open **http://localhost:4000** in a browser.

- Vote as a student: click "Create an account" and sign up with any index
  number.
- View the management dashboard: sign in with the seeded management
  account —
 
  (change this password before any real use — there's no "change password"
  screen yet, so for now update it directly via the seed script or a DB tool.)
