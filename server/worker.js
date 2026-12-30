// Free shared AI for ZapInterview. It keeps the Gemini key off the public site, forwards one
// prompt at a time, and limits use so that one visitor cannot spend everyone's free quota.
// Prompts and answers are never stored or logged. Only daily counts are kept.
export const limits = {visitorDay:80, siteDay:1000, visitorMinute:25, promptChars:150_000};
export const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest'];
const origins = ['https://vishnu25kk-ctrl.github.io', 'http://localhost:8000'];
// Google allows its unpaid Gemini service to be offered only outside the EEA, Switzerland and the UK.
const paidOnly = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB'.split(' '));

const reply = (data, status, origin) => new Response(JSON.stringify(data), {status, headers:{
  'Content-Type':'application/json', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff',
  Vary:'Origin', ...(origin && {'Access-Control-Allow-Origin':origin})}});
const problem = (code, status) => ({error:{code, status}});

async function visitorId(request, env, day) {
  const text = [request.headers.get('CF-Connecting-IP'), day, env.GEMINI_KEY].join('|');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(hash).slice(0, 12)].map(n => n.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!origins.includes(origin)) return reply(problem(403, 'NOT_ALLOWED'), 403);
    if (request.method === 'OPTIONS') return new Response(null, {status:204, headers:{'Access-Control-Allow-Origin':origin,
      'Access-Control-Allow-Methods':'GET, POST', 'Access-Control-Allow-Headers':'Content-Type', 'Access-Control-Max-Age':'86400', Vary:'Origin'}});
    const path = new URL(request.url).pathname;
    const model = path.match(/^\/models\/([\w.-]+):generateContent$/)?.[1];
    const status = request.method === 'GET' && path === '/status';
    if (!status && !(request.method === 'POST' && models.includes(model))) return reply(problem(404, 'NOT_FOUND'), 404, origin);
    if (!env.GEMINI_KEY || paidOnly.has(request.cf?.country)) return status ? reply({available:false}, 200, origin) : reply(problem(403, 'NOT_AVAILABLE'), 403, origin);

    const job = {visitor:await visitorId(request, env, new Date().toISOString().slice(0, 10))};
    if (!status) {
      if (Number(request.headers.get('Content-Length')) > limits.promptChars * 4) return reply(problem(413, 'TOO_LONG'), 413, origin);
      let body;
      try { body = await request.json(); } catch { /* handled below */ }
      const prompt = body?.contents?.[0]?.parts?.[0]?.text;
      if (typeof prompt !== 'string' || !prompt.trim()) return reply(problem(400, 'BAD_REQUEST'), 400, origin);
      if (prompt.length > limits.promptChars) return reply(problem(413, 'TOO_LONG'), 413, origin);
      Object.assign(job, {model, prompt, json:body.generationConfig?.responseMimeType === 'application/json'});
    }
    // One gate, in North America: it counts use, and Google refuses calls from some other Cloudflare locations.
    const gate = env.GATE.get(env.GATE.idFromName('gate'), {locationHint:'enam'});
    const result = await gate.fetch('https://gate/', {method:'POST', body:JSON.stringify(job)});
    return reply(await result.json(), result.status, origin);
  }
};

export class Gate {
  constructor(state, env) { this.storage = state.storage; this.env = env; this.recent = new Map(); }

  async count(visitor) {
    const day = new Date().toISOString().slice(0, 10);
    if (await this.storage.get('day') !== day) {
      await this.storage.deleteAll();
      await this.storage.put('day', day);
      this.recent.clear();
    }
    return {day, total:await this.storage.get('total') ?? 0, mine:await this.storage.get(visitor) ?? 0};
  }
  async add(visitor, n, chargedDay) {
    const {day, total, mine} = await this.count(visitor);
    // A request can finish after the daily counters have already rolled over.
    if (chargedDay && chargedDay !== day) return;
    await this.storage.put({total:Math.max(0, total + n), [visitor]:Math.max(0, mine + n)});
    return day;
  }

  async fetch(request) {
    const {visitor, model, prompt, json} = await request.json();
    const {total, mine} = await this.count(visitor);
    const open = total < limits.siteDay && mine < limits.visitorDay;
    if (!model) return Response.json({available:open});
    if (!open) return Response.json(problem(429, 'DAILY_LIMIT'), {status:429});
    const now = Date.now(), recent = (this.recent.get(visitor) ?? []).filter(t => now - t < 60_000);
    if (recent.length >= limits.visitorMinute) return Response.json(problem(429, 'SLOW_DOWN'), {status:429});
    this.recent.set(visitor, [...recent, now]);
    // Count first so parallel requests cannot slip past the limit; give it back if Google fails.
    const chargedDay = await this.add(visitor, 1);
    let status = 503, reason = 'UPSTREAM';
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method:'POST', headers:{'Content-Type':'application/json', 'x-goog-api-key':this.env.GEMINI_KEY}, signal:AbortSignal.timeout(40_000),
        body:JSON.stringify({contents:[{parts:[{text:prompt}]}], generationConfig:{maxOutputTokens:16_384, ...(json && {responseMimeType:'application/json'})}})});
      if (response.ok) {
        const text = (await response.json()).candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
        if (text.trim()) return Response.json({candidates:[{content:{parts:[{text}]}}]});
        status = 502;
        reason = 'EMPTY_RESPONSE';
      } else status = [404, 429, 503].includes(response.status) ? response.status : 502;
    } catch { /* Network failure or unreadable reply. Refund once below. */ }
    await this.add(visitor, -1, chargedDay);
    return Response.json(problem(status, reason), {status});
  }
}
