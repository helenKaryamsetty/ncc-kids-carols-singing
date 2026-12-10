# NCC Kids Christmas Carol registration

An Angular registration form for the New City Church Kids Christmas Carol Singing Competition. Registrations are written to a Google Sheet using a Google Apps Script web app.

## Set up Google Sheets

1. Create a Google Sheet for the registrations. Copy its spreadsheet ID from the URL: `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`.
2. In that sheet, open **Extensions > Apps Script**. Replace the contents of `Code.gs` with the contents of [google-apps-script.js](google-apps-script.js), and replace `PASTE_YOUR_SPREADSHEET_ID_HERE` with your spreadsheet ID. Save the project.
3. Select **Deploy > New deployment**, choose **Web app**, set **Execute as** to **Me**, and set **Who has access** to **Anyone** so parents can register without signing in. Deploy and authorize access to the sheet when prompted.
4. Set the deployed web app URL ending in `/exec` as the `GOOGLE_SCRIPT_URL` environment variable for the Node/Express SSR server or Cloudflare Pages. The default URL in [server.ts](server.ts) can be replaced there if needed.
5. Submit a test registration and check the `Registrations` tab in the sheet. The script creates the tab and headers if needed. The registration form stays on this site and shows a confirmation only after the server receives a successful save response; otherwise it displays an error. When editing the script later, deploy a new version of the web app.

The public web app URL allows anyone who has it to submit entries; it does not prevent spam. Keep the spreadsheet private and share it only with organizers who need access to children's and parents' details. Do not share the sheet publicly. Decide how long to retain registrations and remove them when no longer needed.

Parent phone numbers must contain exactly 10 digits, without a country code. If updating an existing deployment, copy the changed script into Apps Script while retaining your spreadsheet ID, then deploy a new version of the existing web app.

## Run locally

Run `npm install` if dependencies are not already installed, then `npm start` and open `http://localhost:4200/`. The Angular development server proxies registration requests to the Apps Script URL in [proxy.conf.json](proxy.conf.json); restart it after changing the proxy configuration. To test the production SSR endpoint locally, build and run `npm run build` and `npm run serve:ssr:ncc-kids-singing-carols`, then open `http://localhost:4000/`.

Run `npm run build` for a production build and `npm test` for the unit tests.

## Deploy to Cloudflare Pages

This project builds a prerendered static Angular site for Pages. The Pages Function in [functions/api/registrations.js](functions/api/registrations.js) handles form submissions and forwards them to Google Apps Script.

1. In Cloudflare, create a **Pages** project and connect this repository.
2. Set the build command to `npm run build` and the build output directory to `dist/ncc-kids-singing-carols/browser`. These values are also recorded in [wrangler.jsonc](wrangler.jsonc).
3. In the Pages project’s **Settings > Variables and Secrets**, add `GOOGLE_SCRIPT_URL` with the deployed Apps Script `/exec` URL for both production and preview environments.
4. Deploy the project. Verify the registration flow with a test submission and confirm it appears in the Google Sheet.

For a manual deployment, run `npm run build` followed by `npx wrangler pages deploy dist/ncc-kids-singing-carols/browser` from the repository root. Create the Pages project in Cloudflare first and configure `GOOGLE_SCRIPT_URL` in its settings.
