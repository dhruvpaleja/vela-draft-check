# Draft check for Vela — a job sample

Not Vela's website. A job sample by Dhruv Paleja for Vela's AI Operations Associate role (remote India, night shift).

**Live:** https://dhruvpaleja.github.io/vela-draft-check/

The role reviews AI-written scheduling emails before they reach executives. This is that review written down as a checklist that runs on every draft:

- `review/check.js` reads every date and time in a draft, works out the zone, and checks it against each person's hours, notes like "early calls only with a CEO", calendar blocks, the search's confidential names, the recipient's seniority and the kind of email (propose, confirm, reschedule). 14 checks, each with a reason and a fix. Some lean on numbers from Vela's own Scheduling Benchmark and blog, and link to them.
- `autofix()` corrects only what's safe: weekday, missing zone, wrong greeting, leaked lines, casual words. Times and missing details stay with a person.
- `review/cases.js` holds six made-up threads. Every person and firm in them is invented.
- `test/` has 11 tests, which run before every build.

Runs entirely in the browser. No model and no network calls, so nothing in a thread leaves the page.

```
npm install
npm run build   # node --test test/ && vite build
```
