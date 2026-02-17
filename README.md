# FORGE OS — Full Pack (Stylish Frontend + Apps Script + Template)

## Contents
- `forge-ubs-os/` → GitHub Pages frontend (index.html, style.css, app.js)
- `apps-script/Code.gs` → Apps Script backend
- `FORGE_Prototype_Template.xlsx` → Import into Google Sheets (DB template)

## Backend (Google Sheets + Apps Script)
1) Upload `FORGE_Prototype_Template.xlsx` to Google Drive
2) Open → File → Save as Google Sheets
3) Extensions → Apps Script → paste `apps-script/Code.gs`
4) Deploy → New deployment → Web app
   - Execute as: Me
   - Who has access: Anyone
5) Copy the Web App URL

## Frontend (GitHub Pages)
1) Create a GitHub repo
2) Upload the contents of `forge-ubs-os/` to repo root
3) Settings → Pages → Deploy from branch → main /root
4) Open your Pages URL

### API URL
This pack already has API_URL set to:
https://script.google.com/macros/s/AKfycbyqQb64lr9H5_3-R0rtqWD59gpu3g2MH6TBlE_ZVGTeZCT4L8APPBY_68kkFqMZBHKj/exec

If you redeploy and the URL changes, edit `forge-ubs-os/app.js`.

## Tests
- Open API: `YOUR_WEB_APP_URL?action=stores` → JSON
- Website:
  - Dealer View → choose store → Modules → Activate → check ACTIVATIONS sheet
  - Bharat Grid → Add project → check PROJECTS sheet
