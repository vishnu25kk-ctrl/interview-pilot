# Release checklist

## GitHub Pages
- [ ] Make the change on a branch; confirm the intended files are the only changes.
- [ ] From the repository root, run `npm run stamp`.
- [ ] Run `npm test`; resolve failures before release.
- [ ] Review the generated `index.html` stamp and the final diff.
- [ ] Push the release commit to `main`.
- [ ] In GitHub Actions, confirm the **Test** workflow for that push is green.
- [ ] Fetch the live site and confirm it returns HTTP 200.
- [ ] Confirm its `index.html` stamp matches the local `index.html` stamp.
- [ ] Confirm every URL in the live import map returns HTTP 200.

## Cloudflare Worker (`server/`)
- [ ] From `server/`, deploy with `npx wrangler deploy`.
- [ ] Set or update the Worker secret with `npx wrangler secret put GEMINI_KEY` (enter it only at the prompt; never put it in files or logs).
- [ ] Check `GET /status` on the deployed Worker using `Origin: https://vishnu25kk-ctrl.github.io`; expect HTTP 200 and an `available` field.
- [ ] Repeat with an unapproved origin; expect HTTP 403.
- [ ] If the deployment fails or checks regress, redeploy the last known-good Worker revision from its source checkout with `npx wrangler deploy`; recheck `/status` and both origins.
