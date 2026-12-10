export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;

    if (path === '/api/registrations') {
      if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      }
      return onRequestPost({ request, env });
    }

    if (path.startsWith('/api/')) {
      return new Response('Not found', { status: 404 });
    }

    return env.ASSETS.fetch(request);
  }
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

async function onRequestPost({ request, env }) {
  const form = new URLSearchParams(await request.text());
  const childName = requiredText(form.get('childName'));
  const childClass = requiredText(form.get('childClass'));
  const parentName = requiredText(form.get('parentName'));
  const parentPhone = form.get('parentPhone');

  if (!childName || !childClass || !parentName || !parentPhone || !/^[0-9]{10}$/.test(parentPhone)) {
    return jsonResponse({ success: false }, 400);
  }

  if (!env.GOOGLE_SCRIPT_URL) {
    console.error('GOOGLE_SCRIPT_URL is not configured for this Cloudflare Worker.');
    return jsonResponse({ success: false }, 500);
  }

  try {
    const upstream = await fetch(env.GOOGLE_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ childName, childClass, parentName, parentPhone })
    });
    const result = await upstream.json();
    if (!upstream.ok || !isSuccessfulRegistration(result)) {
      console.error('Google Apps Script did not confirm the registration.');
      return jsonResponse({ success: false }, 502);
    }

    return jsonResponse({ success: true });
  } catch (error) {
    console.error('Could not forward registration to Google Apps Script:', error);
    return jsonResponse({ success: false }, 502);
  }
}

function requiredText(value) {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return text && text.length <= 100 ? text : undefined;
}

function isSuccessfulRegistration(value) {
  return typeof value === 'object' && value !== null && 'success' in value && value.success === true;
}
