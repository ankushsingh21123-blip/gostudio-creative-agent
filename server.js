// Optional server: only needed for fal. The static page works without it.
//
// Why a server at all: the fal API key must never ship to a browser. The Agent SDK
// authenticates with a key that acts on the account's resources, so it lives here.
//
//   npm install @fal-ai/client@1.11.0-alpha.4
//   FAL_KEY=... node server.js
//
// Without FAL_KEY this server still serves the static app, and /api/agent returns a
// clear "not configured" error instead of pretending.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const PORT = process.env.PORT || 3000;
const ROOT = new URL('.', import.meta.url).pathname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

let agentClient = null;
async function getAgent() {
  if (agentClient) return agentClient;
  const { createFalClient } = await import('@fal-ai/client');
  agentClient = createFalClient({ credentials: process.env.FAL_KEY }).agent;
  return agentClient;
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/agent') {
    if (!process.env.FAL_KEY) {
      res.writeHead(503, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'fal is not configured: FAL_KEY is not set on this server.' }));
      return;
    }
    try {
      const { input } = JSON.parse(await readBody(req));
      if (!input || typeof input !== 'string') {
        res.writeHead(400, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'input is required' }));
        return;
      }
      const agent = await getAgent();
      const response = await agent.run({ input });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        status: response.status,
        output_text: response.output_text,
        artifacts: response.artifacts ?? [],
        pending_inputs: response.pending_inputs ?? [],
        error: response.error ?? null
      }));
    } catch (err) {
      res.writeHead(500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: String(err && err.message ? err.message : err) }));
    }
    return;
  }

  const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  try {
    const file = await readFile(join(ROOT, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(file);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});

server.listen(PORT, () => console.log(`studio agent on http://localhost:${PORT}`));
