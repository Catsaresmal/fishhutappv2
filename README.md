# Fish Hut App

Render-ready full-stack prototype for Fish Hut.

## Local run

1. Install dependencies:

```bash
npm install
```

2. Start the server:

```bash
npm start
```

3. Open `http://localhost:3000`.

The backend exposes JSON endpoints under `/api/*` and stores demo data in `data/db.json`.

## Deploy on Render

1. Push this folder to a GitHub repository.
2. In the Render dashboard, click `New` -> `Web Service`.
3. Choose `Build and deploy from a Git repository`.
4. Connect your GitHub repo.
5. Fill in the service form manually:
   `Language`: `Node`
   `Build Command`: `npm install`
   `Start Command`: `npm start`
   `Health Check Path`: `/api/health`
6. Deploy.

### Important persistence note

This demo backend writes form submissions and login sessions into `data/db.json`.

Render web services use an ephemeral filesystem by default, so those writes will be lost after a redeploy or restart unless you do one of these:

1. Attach a persistent disk to the web service.
2. Move the app to a real database such as Render Postgres.

The app serves the static HTML, CSS, and JS files from the repo root through `server.js` and provides a simple file-backed backend for forms and login.
