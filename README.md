# Captain School Code

A static learning website with a Vercel serverless code-runner proxy.

## Files
- `index.html` — main website entry point used by Vercel.
- `captain-school-code.html` — standalone copy of the website.
- `api/run.js` — server-side proxy for Judge0 code execution.
- `vercel.json` — Vercel function and route configuration.

## Deploy to Vercel
1. Extract this ZIP.
2. Upload the project folder to your GitHub repository, keeping the folder structure shown above.
3. Import the repository in Vercel.
4. Use the project root as the Root Directory and deploy. No build command or environment variables are required for this version.

The runner sends code to the public Judge0 Community Edition service through `/api/run`. Availability and supported language versions depend on that external service.

## Local preview
Open `index.html` in a browser to view the lessons and run JavaScript/HTML examples. The remote-language runner requires deployment with the Vercel API function.
