import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import bootstrap from './src/main.server';

const GOOGLE_SCRIPT_URL = process.env['GOOGLE_SCRIPT_URL']
  || 'https://script.google.com/macros/s/AKfycbwT0eAScMi5pAeDbHAxGC4zX_fQzvf7Ivffscmd37BPF7sycZm0tnhm9lWK990wJK1vTw/exec';

// The Express app is exported so that it can be used by serverless Functions.
export function app(): express.Express {
  const server = express();
  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const commonEngine = new CommonEngine();

  server.set('view engine', 'html');
  server.set('views', browserDistFolder);

  server.post('/api/registrations', express.urlencoded({ extended: false }), async (req, res) => {
    const childName = requiredText(req.body?.childName);
    const childClass = requiredText(req.body?.childClass);
    const parentName = requiredText(req.body?.parentName);
    const parentPhone = req.body?.parentPhone;
    if (!childName || !childClass || !parentName || typeof parentPhone !== 'string' || !/^[0-9]{10}$/.test(parentPhone)) {
      return res.status(400).json({ success: false });
    }

    try {
      const upstream = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ childName, childClass, parentName, parentPhone })
      });
      const result: unknown = await upstream.json();
      if (!upstream.ok || !isSuccessfulRegistration(result)) {
        console.error('Google Apps Script did not confirm the registration.');
        return res.status(502).json({ success: false });
      }
      return res.json({ success: true });
    } catch (error) {
      console.error('Could not forward registration to Google Apps Script:', error);
      return res.status(502).json({ success: false });
    }
  });

  // Example Express Rest API endpoints
  // server.get('/api/**', (req, res) => { });
  // Serve static files from /browser
  server.get('**', express.static(browserDistFolder, {
    maxAge: '1y',
    index: 'index.html',
  }));

  // All regular routes use the Angular engine
  server.get('**', (req, res, next) => {
    const { protocol, originalUrl, baseUrl, headers } = req;

    commonEngine
      .render({
        bootstrap,
        documentFilePath: indexHtml,
        url: `${protocol}://${headers.host}${originalUrl}`,
        publicPath: browserDistFolder,
        providers: [{ provide: APP_BASE_HREF, useValue: baseUrl }],
      })
      .then((html) => res.send(html))
      .catch((err) => next(err));
  });

  return server;
}

function requiredText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return text && text.length <= 100 ? text : undefined;
}

function isSuccessfulRegistration(value: unknown): value is { success: true } {
  return typeof value === 'object' && value !== null && 'success' in value && value.success === true;
}

function run(): void {
  const port = process.env['PORT'] || 4000;

  // Start up the Node server
  const server = app();
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

run();
