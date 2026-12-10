import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './worker.mjs';

const url = 'https://example.com/api/registrations';

test('serves site requests through the assets binding', async () => {
  const request = new Request('https://example.com/');
  const response = await worker.fetch(request, {
    ASSETS: { fetch: received => {
      assert.equal(received, request);
      return new Response('site');
    } }
  });
  assert.equal(await response.text(), 'site');
});

test('rejects unsupported API requests and invalid registrations', async () => {
  const method = await worker.fetch(new Request(url), {});
  assert.equal(method.status, 405);
  assert.equal(method.headers.get('Allow'), 'POST');
  assert.equal((await worker.fetch(new Request('https://example.com/api/missing'), {})).status, 404);
  const invalid = await worker.fetch(new Request(url, { method: 'POST', body: 'parentPhone=123' }), {});
  assert.equal(invalid.status, 400);
});

test('forwards valid registrations and reports upstream failures', async t => {
  const form = 'childName=Child&childClass=Class&parentName=Parent&parentPhone=1234567890';
  const env = { GOOGLE_SCRIPT_URL: 'https://example.com/script' };
  const send = () => worker.fetch(new Request(url, { method: 'POST', body: form }), env);
  const upstream = t.mock.method(globalThis, 'fetch', async (target, options) => {
    assert.equal(target, env.GOOGLE_SCRIPT_URL);
    assert.equal(options.body.get('parentPhone'), '1234567890');
    return Response.json({ success: true });
  });
  const success = await send();
  assert.equal(success.status, 200);
  assert.deepEqual(await success.json(), { success: true });
  upstream.mock.mockImplementation(async () => Response.json({ success: false }));
  const failure = await send();
  assert.equal(failure.status, 502);
  assert.deepEqual(await failure.json(), { success: false });
});
