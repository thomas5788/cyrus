import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, expect, test } from 'bun:test';

import { resourceReply } from '../telegram-tmux-channels/src/resources/dispatch';
import { inspectResources } from '../telegram-tmux-channels/src/resources/service';
import { resourceResponse } from './index';

const cleanups = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).toReversed()) {
    await cleanup();
  }
});

test('DSH bridge reads a real configured catalog through the shared hub dispatcher', async () => {
  const root = await fixtureDirectory();
  const configPath = join(root, 'resources.json');
  await writeFile(
    configPath,
    JSON.stringify({
      version: 1,
      projects: [
        {
          id: 'sites',
          root,
          adapter: 'sites',
          sites: [{ id: 'demo', name: 'Demo', url: 'https://example.com' }],
        },
      ],
    }),
  );
  const socketPath = await fixtureSocket(root, async (socket, input) => {
    const reply = await resourceReply(JSON.parse(input), () => inspectResources(configPath));
    socket.end(JSON.stringify(reply) + '\n');
  });

  const response = await resourceResponse({ socketPath, logger: { error: () => {} } });
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  const catalog = await response.json();
  expect(catalog.resources[0].endpoints[0].browserUrl).toBe('https://example.com/');
});

for (const scenario of ['malformed-response', 'early-close']) {
  test(`DSH bridge safely reports ${scenario}`, async () => {
    const root = await fixtureDirectory();
    const socketPath = await fixtureSocket(root, (socket) => {
      socket.end(scenario === 'early-close' ? '' : '{"private":"must-not-leak"}\n');
    });
    const errors = [];
    const response = await resourceResponse({ socketPath, logger: { error: (error) => errors.push(error) } });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'resource-service-unavailable' });
    expect(errors).toHaveLength(1);
  });
}

test('valid reply envelope cannot smuggle an invalid catalog into DSH', async () => {
  const root = await fixtureDirectory();
  const socketPath = await fixtureSocket(root, (socket) => {
    const result = JSON.stringify({ version: 1, resources: [{ id: 'incomplete' }], warnings: [] });
    socket.end(JSON.stringify({ op: 'result', id: 1, ok: true, result }) + '\n');
  });
  const response = await resourceResponse({ socketPath, logger: { error: () => {} } });
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: 'resource-service-unavailable' });
});

test('missing hub socket returns a safe unavailable response', async () => {
  const root = await fixtureDirectory();
  const response = await resourceResponse({ socketPath: join(root, 'missing.sock'), logger: { error: () => {} } });
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: 'resource-service-unavailable' });
});

async function fixtureDirectory() {
  const root = await mkdtemp(join(tmpdir(), 'resource-bridge-'));
  if (!resolve(root).startsWith(resolve(tmpdir()) + '/resource-bridge-')) {
    throw new Error('Unexpected fixture directory');
  }
  cleanups.push(() => rm(root, { recursive: true }));
  return root;
}

async function fixtureSocket(root, respond) {
  const socketPath = join(root, 'hub.sock');
  const server = createServer((socket) => {
    let input = '';
    socket.on('data', async (chunk) => {
      input += chunk.toString();
      if (input.includes('\n')) {
        await respond(socket, input.split('\n')[0]);
      }
    });
  });
  await new Promise((ready) => server.listen(socketPath, ready));
  cleanups.push(() => new Promise((closed, reject) => server.close((error) => (error ? reject(error) : closed()))));
  return socketPath;
}
