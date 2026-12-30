# JobDesk — Night Shift

Personal, no-paid-service .NET full-stack job finder, tracker and resume studio. This is a static web app with scheduled public API collection; it does not need a VPS, SQL Server, MongoDB, hosting subscription, paid OpenAI account or API key.

## Deploy on GitHub free

1. Download/extract this project. In GitHub, create a **public** repository called `jobdesk-nightshift` (don't add a README when using Git commands below).
2. Open PowerShell in the extracted `JobDesk-NightShift` folder:
   ```powershell
   git init -b main
   git add .
   git commit -m "Initial JobDesk application"
   git remote add origin https://github.com/YOUR_USERNAME/jobdesk-nightshift.git
   git push -u origin main
   ```
   Log in through your Git credential manager when prompted. Do not place passwords, tokens, resumes or private backups in the repo. Alternatively upload all project files preserving the directory structure, including the hidden `.github/workflows/pages.yml` folder.
3. Open repository **Settings > Pages**. Under Build and deployment, set Source to **GitHub Actions**.
4. Open **Actions > Refresh jobs and deploy GitHub Pages > Run workflow > Run workflow**. If Actions is disabled, enable it.
5. Wait for the build and deploy jobs to finish. In Settings > Pages, click **Visit site**. The usual URL is `https://YOUR_USERNAME.github.io/jobdesk-nightshift/`.
6. In the app, open Settings & sources and enter your **real** experience, name and achievements. Search, save and apply.

The included workflow collects job feeds four times daily (00:17, 06:17, 12:17 and 18:17 UTC), refreshes a previous snapshot on partial failures, and publishes only the `site/` folder. GitHub Actions public-repository standard runners and GitHub Pages are free under current GitHub terms and subject to quotas/policies. Scheduled jobs can be delayed, and inactive public repositories may have scheduled workflows disabled; open Actions to check. GitHub may expire cached snapshots, so a full feed outage can leave an empty snapshot. Never add candidate information to the repository.

## Run locally (Windows / macOS / Linux)

Prerequisites: Node.js 22+ and Python 3.10+; no npm packages.

```powershell
node --test tests/core.test.cjs
node scripts/refresh-jobs.cjs
python -m http.server 8080 --directory site
```
Open http://localhost:8080/. If source APIs cannot be reached, the dashboard explains the feed issue and lets you import your own JD. Initial bundle contains a real API snapshot from the build date, not simulated listings.

## What it does

- Discover: filter by query, .NET skills, contract/freelance, location, US-hours signals, provider and date; view source listings. Default filters prioritize contract/freelance opportunities that are not explicitly location-restricted away from India. Broaden filters to see full-time or restricted roles.
- Search: filter the current feed snapshot immediately; if older than six hours it also attempts a direct refresh (browser/network CORS and rate limits permitting). Refresh checks the latest GitHub snapshot immediately. The server-side workflow is the primary collection mechanism.
- Skill match: heuristic percentage of recognized JD skills present in your profile, **not** probability of hire. US-hour signal is keyword/timezone evidence, not a guarantee. A US-timezone job can require US residency or work authorization. Confirm restrictions, working hours and status before applying.
- Job sources: Remotive developer feed, Jobicy engineering feed (up to five pages), Himalayas keyword search (up to four pages per query, including India-targeted .NET contract searches). Source attribution and original source URL are visible on every listing. Jobicy has a recent-listing window, Remotive's public feed is delayed, and coverage/rate limits vary. This is not a universal search of all jobs. Explicit expiry is filtered out; feed presence doesn't guarantee a job is still open. Stale retained jobs are labeled for recheck.
- Manual application: open the official source's apply page, submit, and mark Applied in the tracker.
- Automation: select Automate preparation to create a job-specific cover message and tailored resume. Review them in Applications. No automated submissions to LinkedIn, Upwork, employer ATSs or other job portals. Those sites have varying permissions, logins, questions and CAPTCHA. Use their own apply flows.
- Resume studio: keyword tailoring runs offline, prioritizes actual skills, preserves actual experience and calls out unmatched recognized keywords; it does not use a paid LLM or generate imaginary work history. Profile starts with editable .NET stack/11-year experience as an example; correct it before use. Edit and download plain text or use Print / Save PDF. Job-specific resume and draft are editable before sending.
- Backup: private JSON and application CSV exported locally. The app uses browser localStorage, not a database; different devices do not synchronize. Clear data removes stored private data. Do not store private exports in GitHub.

## Approved automated email applications (optional)

Only if an employer explicitly accepts job applications via a direct email address:
1. Add job / JD in the app. Enter employer-provided application email and tick the verification box. Do not use harvested, guessed or third-party board contact addresses.
2. Open the job > Automate preparation, review the resume and message, and approve the email in Applications. Save your real profile and don't send placeholders.
3. Export approved email queue into a PRIVATE directory outside this repository.
4. Run a dry run to inspect it (does not transmit anything):
   ```powershell
   python scripts/send-approved.py "C:\Private\jobdesk-approved-email-queue.json"
   ```
5. If your mailbox permits authenticated SMTP, run:
   ```powershell
   python scripts/send-approved.py "C:\Private\jobdesk-approved-email-queue.json" --send
   ```
   The default is Gmail's TLS SMTP on port 465. For another provider set `--host`, `--port`, and if needed `--starttls`. Enter your own mailbox credentials/app password privately at the prompt, never in the browser or source code. The script shows each message/resume and requires typing SEND before transmission. It attaches the tailored resume as a text file. Use manual applications if the recipient requires a PDF or DOCX. The local sent log prevents repeats of the same queue entry; mark the app tracker Applied after successful SMTP acceptance (acceptance doesn't guarantee delivery).
6. Store the sent log privately. The script is intentionally local, not a GitHub Action.

## Public API documentation
- Remotive: https://github.com/remotive-com/remote-jobs-api
- Jobicy: https://github.com/Jobicy/remote-jobs-api
- Himalayas: https://himalayas.app/docs/remote-jobs-api
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages
- Optional free Himalayas API key: add as the `HIMALAYAS_API_KEY` repository Actions secret; never in static client code.
