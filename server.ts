import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { handleSendOrderEmail } from './api/send-order-email.ts';
import {
  handleAdminLogin,
  handleAdminSetup,
  handleAdminStatus,
} from './api/admin-auth.ts';
import { handleAnalyzeProductImage } from './api/analyze-product-image.ts';
import { handleVoiceTranscribe } from './api/voice-transcribe.ts';
import { handleTts } from './api/tts.ts';
import { handleCustomerAuth } from './api/customer-auth.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(express.json({ limit: '6mb' }));

  app.get('/api/admin/status', async (req, res) => {
    await handleAdminStatus(req, res);
  });

  app.post('/api/admin/setup', async (req, res) => {
    await handleAdminSetup(req, res);
  });

  app.post('/api/admin/login', async (req, res) => {
    await handleAdminLogin(req, res);
  });

  app.post('/api/analyze-product-image', async (req, res) => {
    await handleAnalyzeProductImage(req, res);
  });

  app.post('/api/voice-transcribe', async (req, res) => {
    await handleVoiceTranscribe(req, res);
  });

  app.post('/api/tts', async (req, res) => {
    await handleTts(req, res);
  });

  app.post('/api/send-order-email', async (req, res) => {
    await handleSendOrderEmail(req, res);
  });

  app.all('/api/customer-auth', async (req, res) => {
    await handleCustomerAuth(req, res);
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, error: 'API route not found' });
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (req.path.startsWith('/api/')) {
        const message =
          err instanceof Error ? err.message : 'Unexpected server error';
        res.status(400).json({ ok: false, error: message });
        return;
      }
      next(err);
    }
  );

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          const baseName = path.basename(filePath);
          if (
            baseName === 'index.html' ||
            baseName === 'sw.js' ||
            baseName === 'manifest.webmanifest' ||
            baseName.endsWith('.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          } else if (
            filePath.includes(`${path.sep}assets${path.sep}`) &&
            /\.[a-f0-9_-]{6,}\.(js|css)$/i.test(baseName)
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (
        req.path.startsWith('/assets/') ||
        req.path.startsWith('/src/') ||
        /\.(css|js|mjs|map|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot|json|webmanifest|mp4)$/i.test(
          req.path
        )
      ) {
        res.status(404).send('Asset not found');
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Karar Matab server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
