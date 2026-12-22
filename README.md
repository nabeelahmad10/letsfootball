# Foothold

CSE and IT internships (January to May 2027) and fresher jobs for the 2027 batch in India, read from company career sites.

- A Supabase timer checks the companies about every 30 minutes, even when your computer is off. Set-up is in `supabase/setup.sql`; the code is `src/cloud.mjs`. After changing it or `config/`, run `node tools/cloud-config.mjs`, push, and redeploy both functions with the new commit.
- `node tools/site.mjs` builds the website for the `gh-pages` branch.
- Run `node server.mjs` (Node 22 or newer) for the full app at http://localhost:4270, including resume files.
- Profile, resume and tracker details stay in your browser. They are never uploaded.
- Resume files need two things that are not in this repository: Tectonic in `vendor/tectonic` and Harvard's Word template in `vendor/harvard`. See `vendor/SOURCES.md`.
- Fresher programmes (TCS NQT, Accenture ASE, Capgemini Exceller and others) are listed in `config/drives.json`. Rows with `source: "watch"` in `config/companies.json` are official pages the checker reads every hour.
- Phone alerts use the `push` function (`src/push.mjs`). Only the push address from the browser is stored.
- Company logos are in `public/logos`, collected from each company's own site (`config/domains.json`, `tools/logos-get.mjs`, `tools/logos-make.mjs`), a few from Wikimedia Commons and Simple Icons. They belong to their companies and only name the employer.
- The website makes the four PDF templates inside the browser (`public/tex`, built by `node tools/webtex.mjs <folder with BusyTeX>`), from the same LaTeX files as the laptop app. The Harvard Word file is made only by the laptop app.
