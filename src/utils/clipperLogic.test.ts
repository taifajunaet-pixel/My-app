import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateYouTubeUrl,
  validateServerEndpoint,
  validateApiKeyInput,
  maskApiKey,
  buildProcessPayload,
  normalizeServerClipsResponse,
  buildDemoClips,
} from './clipperLogic';

test('validateYouTubeUrl accepts standard, shorts, live, and youtu.be URLs', () => {
  const watch = validateYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12s');
  assert.equal(watch.valid, true);
  assert.equal(watch.videoId, 'dQw4w9WgXcQ');
  assert.equal(watch.normalizedUrl, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');

  const shortUrl = validateYouTubeUrl('https://youtu.be/abcDEF12345');
  assert.equal(shortUrl.valid, true);
  assert.equal(shortUrl.videoId, 'abcDEF12345');

  const shorts = validateYouTubeUrl('https://youtube.com/shorts/xyz98765432');
  assert.equal(shorts.valid, true);
  assert.equal(shorts.videoId, 'xyz98765432');
});

test('validateYouTubeUrl rejects invalid or non-YouTube URLs', () => {
  assert.equal(validateYouTubeUrl('').valid, false);
  assert.equal(validateYouTubeUrl('https://example.com/watch?v=dQw4w9WgXcQ').valid, false);
  assert.equal(validateYouTubeUrl('javascript:alert(1)').valid, false);
});

test('validateServerEndpoint permits public HTTP/HTTPS endpoints and blocks SSRF targets', () => {
  const publicIp = validateServerEndpoint('http://78.154.103.19:9149/');
  assert.equal(publicIp.valid, true);
  assert.equal(publicIp.normalizedUrl, 'http://78.154.103.19:9149');

  assert.equal(validateServerEndpoint('http://127.0.0.1:8000').valid, false);
  assert.equal(validateServerEndpoint('http://localhost:3000').valid, false);
  assert.equal(validateServerEndpoint('http://169.254.169.254/latest/meta-data').valid, false);
  assert.equal(validateServerEndpoint('http://192.168.1.10:8000').valid, false);
  assert.equal(validateServerEndpoint('http://10.0.0.1:8000').valid, false);
  assert.equal(validateServerEndpoint('ftp://78.154.103.19:21').valid, false);
});

test('validateApiKeyInput and maskApiKey enforce bounds and hide secrets', () => {
  assert.equal(
    validateApiKeyInput({ name: 'My Gemini 1', provider: 'Google Gemini', apiKey: 'AIzaTest123456' }).valid,
    true
  );
  assert.equal(
    validateApiKeyInput({ name: '', provider: 'Google Gemini', apiKey: 'AIzaTest123456' }).valid,
    false
  );
  assert.equal(
    validateApiKeyInput({ name: 'Short', provider: 'OpenAI', apiKey: 'ab' }).valid,
    false
  );
  assert.equal(maskApiKey('AIza1234567890XYZW'), 'AIza••••••••XYZW');
});

test('buildProcessPayload generates exact API contract fields', () => {
  const payload = buildProcessPayload({
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    activeKey: {
      id: 'k1',
      name: 'My Gemini 1',
      provider: 'Google Gemini',
      apiKey: 'demo-key-value',
      isActive: true,
    },
    telegram: {
      serverUrl: 'http://78.154.103.19:9149',
      botToken: '12345:sample-bot-token',
      chatId: '987654321',
    },
    options: {
      saveFullVideo: true,
      burnCaptions: true,
      smartCrop916: true,
      clipCount: 5,
    },
  });

  assert.deepEqual(payload, {
    youtube_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    api_key: 'demo-key-value',
    provider: 'Google Gemini',
    telegram_bot_token: '12345:sample-bot-token',
    telegram_chat_id: '987654321',
    clip_count: 5,
    save_full_video: true,
    burn_captions: true,
    smart_crop_9_16: true,
  });
});

test('normalizeServerClipsResponse and buildDemoClips produce valid 9:16 clip cards', () => {
  const normalized = normalizeServerClipsResponse(
    {
      clips: [
        {
          title: 'Key Hook',
          viral_score: 105,
          timestamp: '00:10 - 00:45',
          caption: 'Hook caption',
          telegram_url: 'https://t.me/c/123/45',
        },
      ],
    },
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    true
  );

  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].viralScore, 100);
  assert.equal(normalized[0].telegramSaved, true);
  assert.equal(normalized[0].format, '9:16');

  const demo10 = buildDemoClips({
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    clipCount: 10,
    smartCrop916: true,
    telegramSaved: true,
    lang: 'bn',
  });
  assert.equal(demo10.length, 10);
  assert.equal(demo10[0].format, '9:16');
});
