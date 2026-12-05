import { execFile } from 'node:child_process';
import { open, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const executeFile = promisify(execFile);
const REGISTRY_PATH = join(homedir(), '.config/wt/state.json');
const MAX_REGISTRY_BYTES = 1024 * 1024;
const MAX_DOCKER_BYTES = 2 * 1024 * 1024;
const PROBE_TIMEOUT_MS = 2000;
const DOCKER_TIMEOUT_MS = 3000;
const PROBE_BUDGET_MS = 2500;
const REQUIRED_SERVICES = ['backend', 'admin', 'frontend'];

export async function inspectStandStatuses(catalog, options = {}) {
    const stands = catalog.resources.filter(resource => resource.kind === 'stand' && resource.projectId === 'console');
    if (stands.length === 0) {
        return catalog;
    }
    const registry = await readRegistry(options.registryPath ?? REGISTRY_PATH);
    const containers = await readContainers(options.dockerSocket ?? '/var/run/docker.sock');
    const statuses = new Map();
    const deadline = Date.now() + PROBE_BUDGET_MS;
    async function boundedProbe(slot) {
        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) {
            throw new Error('Stand inspection budget exhausted');
        }
        return (options.probe ?? probeStand)(slot, Math.min(PROBE_TIMEOUT_MS, remainingMs));
    }
    // Последовательные HTTP-пробы ограничивают нагрузку на общий dev-стек.
    for (const resource of stands) {
        const entry = registry?.[resource.name];
        const runtime = await inspectStand({ resource, entry, containers, probe: boundedProbe });
        statuses.set(resource, runtime);
    }
    const resources = catalog.resources.map(resource => statuses.has(resource) ? { ...resource, runtime: statuses.get(resource) } : resource);
    return { ...catalog, resources };
}

async function inspectStand({ resource, entry, containers, probe }) {
    const checkedAt = new Date().toISOString();
    const result = (state, details = {}) => ({ state, checkedAt, ...details });
    if (!entry || typeof entry.path !== 'string' || !resource.workspacePath || resolve(entry.path) !== resolve(resource.workspacePath)) {
        return result('unknown');
    }
    if (entry.lifecycle === 'removing') {
        return result('removing');
    }
    try {
        if (!(await stat(entry.path)).isDirectory()) {
            return result('workspace-missing');
        }
    } catch (error) {
        return result(error.code === 'ENOENT' ? 'workspace-missing' : 'unknown');
    }
    if (!Number.isSafeInteger(entry.slot) || entry.slot < 0 || !containers) {
        return result('unknown');
    }
    const project = `console-${entry.slot}`;
    const projectContainers = containers.filter(container => container.Labels?.['com.docker.compose.project'] === project);
    const runningServices = new Set(projectContainers
        .filter(container => container.State === 'running')
        .map(container => container.Labels?.['com.docker.compose.service']));
    if (projectContainers.every(container => ['exited', 'created', 'dead'].includes(container.State))) {
        return result('stopped');
    }
    if (!REQUIRED_SERVICES.every(service => runningServices.has(service))) {
        return result('unavailable');
    }
    try {
        const httpStatus = await probe(entry.slot);
        return result(httpStatus >= 200 && httpStatus < 400 ? 'running' : 'unavailable', { httpStatus });
    } catch {
        return result('unknown');
    }
}

async function readRegistry(path) {
    try {
        const file = await open(path, 'r');
        let text;
        try {
            const bytes = Buffer.alloc(MAX_REGISTRY_BYTES + 1);
            const { bytesRead } = await file.read(bytes, 0, bytes.length, 0);
            if (bytesRead > MAX_REGISTRY_BYTES) {
                return undefined;
            }
            text = bytes.subarray(0, bytesRead).toString('utf8');
        } finally {
            await file.close();
        }
        const registry = JSON.parse(text);
        return registry && typeof registry === 'object' && !Array.isArray(registry) ? registry : undefined;
    } catch {
        return undefined;
    }
}

async function readContainers(socketPath) {
    try {
        const { stdout } = await executeFile('curl', [
            '--disable', '--noproxy', '*', '--silent', '--show-error', '--fail', '--max-time', '2',
            '--unix-socket', socketPath, 'http://localhost/v1.47/containers/json?all=1',
        ], { timeout: DOCKER_TIMEOUT_MS, maxBuffer: MAX_DOCKER_BYTES });
        const containers = JSON.parse(stdout);
        return Array.isArray(containers) && containers.every(container =>
            container && typeof container === 'object' && typeof container.State === 'string' &&
            (!container.Labels || (typeof container.Labels === 'object' && !Array.isArray(container.Labels)))
        ) ? containers : undefined;
    } catch {
        return undefined;
    }
}

async function probeStand(slot, timeoutMs) {
    // Адрес из реестра не используем: проверка не должна превращаться в произвольный HTTP-прокси.
    const response = await fetch('http://127.0.0.1:8080/', {
        headers: { Host: slot === 0 ? 'localhost' : `console-${slot}.localhost` },
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
    });
    await response.body?.cancel();
    return response.status;
}
