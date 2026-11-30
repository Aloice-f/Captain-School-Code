# Captain School Code — Vercel multi-language runner

## Deploy
1. Extract this ZIP.
2. Upload/push the **contents** of this folder to the root of your Vercel project (not the enclosing folder).
3. Ensure `index.html`, `vercel.json`, and the `api/` folder are at the project root.
4. Deploy or redeploy on Vercel.
5. Open `https://YOUR-DOMAIN/api/run` in a browser. It should return:
   `{"ok":true,"service":"Captain School Code runner API"}`
6. Open the homepage, choose Python, and run `print("Hello from Captain School Code")`.

## Included
- `index.html` — homepage served by Vercel.
- `captain-school-code.html` — same page under the original filename.
- `api/run.js` — Vercel serverless proxy to Judge0.
- `vercel.json` — function duration setting.

## Security / service notes
- The browser calls `/api/run` on your own domain; Judge0 is called server-side.
- No Judge0 key or other secret is embedded in the website.
- The API validates language IDs, limits source/input size, and applies best-effort per-instance throttling.
- The public Judge0 Community Edition service may have queue limits, temporary outages, or usage policies. For a busy public classroom, configure a private/paid Judge0 instance and add shared rate limiting/authentication.
- The runner executes untrusted code in Judge0's sandbox, not on your Vercel server.
