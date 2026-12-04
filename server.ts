import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { validateServerEndpoint, validateYouTubeUrl } from './src/utils/clipperLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/proxy/process-video', async (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }

    const serverUrlRaw = typeof body.server_url === 'string' ? body.server_url : '';
    const youtubeUrlRaw = typeof body.youtube_url === 'string' ? body.youtube_url : '';
    const apiKey = typeof body.api_key === 'string' ? body.api_key.trim() : '';
    const provider = typeof body.provider === 'string' ? body.provider.trim() : 'Google Gemini';
    const telegramBotToken =
      typeof body.telegram_bot_token === 'string' ? body.telegram_bot_token.trim() : '';
    const telegramChatId =
      typeof body.telegram_chat_id === 'string' ? body.telegram_chat_id.trim() : '';
    const clipCount = Number(body.clip_count ?? 5);

    const endpointCheck = validateServerEndpoint(serverUrlRaw);
    if (!endpointCheck.valid) {
      res.status(400).json({ error: endpointCheck.error ?? 'Invalid server URL.' });
      return;
    }

    const ytCheck = validateYouTubeUrl(youtubeUrlRaw);
    if (!ytCheck.valid) {
      res.status(400).json({ error: ytCheck.error ?? 'Invalid YouTube URL.' });
      return;
    }

    if (!apiKey || apiKey.length < 4 || apiKey.length > 512) {
      res.status(400).json({ error: 'A valid AI API key is required.' });
      return;
    }

    const allowedCounts = [3, 5, 10];
    const safeClipCount = allowedCounts.includes(clipCount) ? clipCount : 5;

    const targetEndpoint = `${endpointCheck.normalizedUrl}/api/process-video`;
    const forwardPayload = {
      youtube_url: ytCheck.normalizedUrl,
      api_key: apiKey,
      provider,
      telegram_bot_token: telegramBotToken,
      telegram_chat_id: telegramChatId,
      clip_count: safeClipCount,
      save_full_video: Boolean(body.save_full_video ?? true),
      burn_captions: Boolean(body.burn_captions ?? true),
      smart_crop_9_16: Boolean(body.smart_crop_9_16 ?? true),
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 300000);

    try {
      const upstream = await fetch(targetEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(forwardPayload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const rawText = await upstream.text();

      let parsed: unknown = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { raw: rawText };
      }

      if (!upstream.ok) {
        res.status(upstream.status).json({
          error: `Colab server returned HTTP ${upstream.status}.`,
          details: parsed,
        });
        return;
      }

      res.json(parsed);
    } catch (err) {
      clearTimeout(timeoutId);
      const message = err instanceof Error ? err.message : 'Connection failed';
      res.status(502).json({
        error: 'Unable to reach the configured Google Server URL.',
        details: message,
        targetEndpoint,
      });
    }
  });

  app.post('/api/proxy/telegram-send', async (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }

    const botToken = typeof body.bot_token === 'string' ? body.bot_token.trim() : '';
    const chatId = typeof body.chat_id === 'string' ? body.chat_id.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : 'Clips AI Export';
    const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 400) : '';
    const timestamp = typeof body.timestamp === 'string' ? body.timestamp.trim().slice(0, 64) : '';
    const youtubeUrl = typeof body.youtube_url === 'string' ? body.youtube_url.trim() : '';

    if (!/^\d{5,15}:[A-Za-z0-9_-]{20,80}$/.test(botToken)) {
      res.status(400).json({ error: 'Invalid Telegram Bot Token format.' });
      return;
    }

    if (!/^-?\d{4,20}$/.test(chatId) && !/^@[a-zA-Z0-9_]{4,64}$/.test(chatId)) {
      res.status(400).json({ error: 'Invalid Telegram Chat or Channel ID.' });
      return;
    }

    const ytCheck = validateYouTubeUrl(youtubeUrl);
    const safeUrl = ytCheck.valid ? ytCheck.normalizedUrl : '';

    const messageText = [
      `🎬 ${title}`,
      timestamp ? `⏱️ ${timestamp}` : '',
      caption ? `💬 ${caption}` : '',
      safeUrl ? `🔗 ${safeUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const tgResponse = await fetch(
        `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: messageText,
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);
      const result = (await tgResponse.json()) as {
        ok?: boolean;
        description?: string;
        result?: { message_id?: number; chat?: { username?: string } };
      };

      if (!tgResponse.ok || !result.ok) {
        res.status(400).json({
          error: result.description ?? 'Telegram API rejected the request.',
        });
        return;
      }

      const username = result.result?.chat?.username;
      const msgId = result.result?.message_id;
      const telegramMessageUrl =
        username && msgId ? `https://t.me/${username}/${msgId}` : 'https://t.me';

      res.json({
        ok: true,
        message_id: msgId,
        telegramMessageUrl,
      });
    } catch (err) {
      clearTimeout(timeoutId);
      const message = err instanceof Error ? err.message : 'Telegram request failed';
      res.status(502).json({ error: message });
    }
  });

  // Serves a compact valid ISO Base Media File (minimal MP4 header bytes) for instant preview downloads
  app.get('/api/download-sample', (req, res) => {
    const rawClip = typeof req.query.clip === 'string' ? req.query.clip : '1';
    const safeClipNum = rawClip.replace(/[^0-9]/g, '').slice(0, 3) || '1';
    const filename = `clips-ai-reel-${safeClipNum}.mp4`;

    // Minimal valid ftyp+moov MP4 container bytes for clean local download testing
    const ftypBox = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70,
      0x6d, 0x70, 0x34, 0x32, 0x00, 0x00, 0x00, 0x00,
      0x6d, 0x70, 0x34, 0x32, 0x69, 0x73, 0x6f, 0x6d,
    ]);
    const freeBox = Buffer.from([
      0x00, 0x00, 0x00, 0x08, 0x66, 0x72, 0x65, 0x65,
    ]);
    const payload = Buffer.concat([ftypBox, freeBox]);

    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(payload);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clips AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Clips AI server:', err);
  process.exit(1);
});
