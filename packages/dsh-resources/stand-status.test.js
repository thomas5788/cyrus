import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'bun:test';

import { inspectStandStatuses } from './stand-status';
import { groupResources, resourceStatus } from './ui/status';

const scenarios = [
    { name: 'healthy', services: ['backend', 'admin', 'frontend'], http: 200, expected: 'running' },
    { name: 'bad-gateway', services: ['backend', 'admin', 'frontend'], http: 502, expected: 'unavailable' },
    { name: 'partial', services: ['backend'], expected: 'unavailable' },
    { name: 'stopped', services: [], expected: 'stopped' },
    { name: 'removing', lifecycle: 'removing', expected: 'removing' },
    { name: 'missing', missing: true, expected: 'workspace-missing' },
    { name: 'timeout', services: ['backend', 'admin', 'frontend'], failure: true, expected: 'unknown' },
    { name: 'restarting', services: ['backend'], state: 'restarting', expected: 'unavailable' },
    { name: 'paused', services: ['backend'], state: 'paused', expected: 'unavailable' },
];

test('catalog distinguishes stale workspaces, lifecycle, stopped containers and HTTP readiness', async () => {
    const root = await mkdtemp(join(tmpdir(), 'stand-status-'));
    const server = createServer();
    const registry = {};
    const resources = [];
    const containers = [];
    const probed = [];
    try {
        for (const [slot, scenario] of scenarios.entries()) {
            const path = join(root, scenario.name);
            if (!scenario.missing) {
                await mkdir(path);
            }
            registry[scenario.name] = { path, slot, lifecycle: scenario.lifecycle };
            resources.push({ name: scenario.name, projectId: 'console', kind: 'stand', workspacePath: path });
            for (const service of scenario.services ?? []) {
                containers.push({ State: scenario.state ?? 'running', Labels: { 'com.docker.compose.project': `console-${slot}`, 'com.docker.compose.service': service } });
            }
        }
        server.on('request', (request, response) => {
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify(containers));
        });
        const dockerSocket = join(root, 'docker.sock');
        await new Promise(ready => server.listen(dockerSocket, ready));
        const registryPath = join(root, 'state.json');
        await writeFile(registryPath, JSON.stringify(registry));
        const catalog = await inspectStandStatuses({ resources }, {
            registryPath, dockerSocket,
            probe: async slot => {
                probed.push(slot);
                if (scenarios[slot].failure) {
                    throw new Error('Timed out');
                }
                return scenarios[slot].http;
            },
        });
        expect(catalog.resources.map(resource => resource.runtime.state)).toEqual(scenarios.map(scenario => scenario.expected));
        expect(probed.sort()).toEqual([0, 1, 6]);
        expect(resourceStatus(catalog.resources[1])).toBe('stand-unavailable');
        expect(catalog.resources[0].runtime.httpStatus).toBe(200);
        expect(catalog.resources[0].runtime.checkedAt).toBeDefined();
        const unavailable = await inspectStandStatuses({ resources }, { registryPath, dockerSocket: join(root, 'absent.sock') });
        expect(unavailable.resources[0].runtime.state).toBe('unknown');
        expect(unavailable.resources[4].runtime.state).toBe('removing');
        expect(unavailable.resources[5].runtime.state).toBe('workspace-missing');
        containers.push(null);
        const malformed = await inspectStandStatuses({ resources }, { registryPath, dockerSocket });
        expect(malformed.resources[0].runtime.state).toBe('unknown');
        expect(malformed.resources[4].runtime.state).toBe('removing');
    } finally {
        if (server.listening) {
            await new Promise(closed => server.close(closed));
        }
        if (!root.startsWith(join(tmpdir(), 'stand-status-'))) {
            throw new Error('Unexpected cleanup path');
        }
        await rm(root, { recursive: true });
    }
});

test('interleaved resources share project groups without dropping endpoints', () => {
    const resources = [
        { projectId: 'console', name: 'first', endpoints: [{ browserUrl: 'https://one.example.com' }] },
        { projectId: 'services', name: 'site', endpoints: [] },
        { projectId: 'console', name: 'second', endpoints: [] },
    ];
    const groups = groupResources(resources);
    expect(groups.map(group => [group.id, group.resources.map(resource => resource.name)])).toEqual([
        ['console', ['first', 'second']], ['services', ['site']],
    ]);
    expect(groups[0].resources[0].endpoints[0].browserUrl).toBe('https://one.example.com');
});

test('legacy catalog distinguishes missing workspaces from unverified services', () => {
    expect(resourceStatus({ observation: 'configured' })).toBe('unknown');
    expect(resourceStatus({ observation: 'workspace-missing' })).toBe('workspace-missing');
});
