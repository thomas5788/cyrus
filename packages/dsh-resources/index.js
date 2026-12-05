import { homedir } from 'node:os';
import { join } from 'node:path';

import { readResourceCatalog } from './hub-client.js';
import { inspectStandStatuses } from './stand-status.js';
import { createStandActions } from './stand-actions.js';

const API_PATH = '/api/homelab/resources';
const NO_CACHE = { 'Cache-Control': 'no-store' };

const standActions = createStandActions();

export const inject = ['connection', 'tools'];

export function apply(ctx) {
  const socketPath = join(homedir(), '.claude/channels/telegram/hub.sock');
  ctx.effect(() =>
    ctx.connection.fetch.register({
      path: API_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: () => resourceResponse({ socketPath, logger: ctx.logger }),
    }),
  );
  ctx.effect(() => ctx.connection.fetch.register({
    path: `${API_PATH}/action`, methods: ['POST'], requestBody: 'buffered',
    fetch: async request => {
      if (request.headers.get('content-type') !== 'application/json') {
        return Response.json({ ok: false, code: 'invalid-request' }, { status: 400, headers: NO_CACHE });
      }
      try {
        const input = await request.text();
        if (input.length > 4096) {
          return Response.json({ ok: false, code: 'invalid-request' }, { status: 400, headers: NO_CACHE });
        }
        return Response.json(await runStandAction(JSON.parse(input), socketPath), { headers: NO_CACHE });
      } catch (error) {
        ctx.logger.error(error);
        return Response.json({ ok: false, code: 'operation-failed' }, { status: 400, headers: NO_CACHE });
      }
    },
  }));
  ctx.effect(() => ctx.tools.register({
    name: 'workspace_stand_action',
    description: 'Остановить или удалить зарегистрированный Console-стенд. Удаление убирает worktree, dev-БД и ресурсы стенда; dirty и незапушенные изменения блокируют удаление. Выполняй только по явному запросу пользователя для конкретного стенда.',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: { action: { type: 'string', enum: ['stop', 'delete'] }, id: { type: 'string' }, revision: { type: 'string', description: 'Текущая controls.revision из каталога.' }, confirm: { type: 'string', description: 'Точное имя стенда, подтверждённого пользователем.' } },
      required: ['action', 'id', 'revision', 'confirm'],
    },
    output: { schema: { type: 'object' }, render: (_args, result) => [{ type: 'text', text: JSON.stringify(result) }] },
    timeoutMs: 250000,
    execute: input => runStandAction(input, socketPath),
  }));
}

export async function runStandAction(input, socketPath) {
  return standActions.run(input, await readResourceCatalog(socketPath));
}

export async function resourceResponse({ socketPath, logger }) {
  try {
    const catalog = await readResourceCatalog(socketPath);
    const inspected = await inspectStandStatuses(catalog);
    const resources = await Promise.all(inspected.resources.map(async resource => ({ ...resource, controls: await standActions.describe(resource) })));
    return Response.json({ ...inspected, resources }, { headers: NO_CACHE });
  } catch (error) {
    logger.error(error);
    return Response.json({ error: 'resource-service-unavailable' }, { status: 503, headers: NO_CACHE });
  }
}
