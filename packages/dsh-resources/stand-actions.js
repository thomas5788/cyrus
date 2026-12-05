import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { open, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = join(homedir(), 'projects/agentek-console');
const REGISTRY = join(homedir(), '.config/wt/state.json');
const MAX_REGISTRY_BYTES = 1024 * 1024;
const MAX_OUTPUT_BYTES = 64 * 1024;
const COMMAND_TIMEOUT_MS = 240000;
const pending = new Set();

export function createStandActions({ root = ROOT, registryPath = REGISTRY, execute = executeCommand } = {}) {
    async function describe(resource) {
        if (resource.kind !== 'stand' || resource.projectId !== 'console') {
            return undefined;
        }
        const registry = await readRegistry(registryPath);
        const entry = registry[resource.name];
        if (!validEntry(entry) || resolve(entry.path) !== resolve(resource.workspacePath ?? '/')) {
            return undefined;
        }
        let exists = false;
        try {
            exists = (await realpath(entry.path)) === resolve(entry.path);
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }
        }
        return { revision: fingerprint(entry), stop: exists && !entry.lifecycle, delete: exists && !entry.lifecycle && entry.branch.replaceAll('/', '+') === resource.name };
    }

    async function run(request, catalog) {
        if (!request || !['stop', 'delete'].includes(request.action) || typeof request.id !== 'string' || typeof request.revision !== 'string') {
            return { ok: false, code: 'invalid-request' };
        }
        const resource = catalog.resources.find(candidate => candidate.id === request.id);
        if (!resource) {
            return { ok: false, code: 'stale-target' };
        }
        const controls = await describe(resource);
        if (!controls || controls.revision !== request.revision) {
            return { ok: false, code: 'stale-target' };
        }
        if (!controls[request.action]) {
            return { ok: false, code: 'unsupported-target' };
        }
        if (request.confirm !== resource.name) {
            return { ok: false, code: 'confirmation-required' };
        }
        const lock = resolve(registryPath);
        if (pending.has(lock)) {
            return { ok: false, code: 'busy' };
        }
        pending.add(lock);
        try {
            const registry = await readRegistry(registryPath);
            const entry = registry[resource.name];
            if (!validEntry(entry) || fingerprint(entry) !== request.revision) {
                return { ok: false, code: 'stale-target' };
            }
            const actualRoot = await realpath(root);
            const path = await realpath(entry.path);
            if (!path.startsWith(actualRoot + '/') || path === actualRoot) {
                return { ok: false, code: 'unsupported-target' };
            }
            const gitRoot = (await execute('git', ['rev-parse', '--show-toplevel'], { cwd: path })).stdout.trim();
            if (resolve(gitRoot) !== path) {
                return { ok: false, code: 'unsupported-target' };
            }
            if (request.action === 'delete') {
                const status = await execute('git', ['status', '--porcelain', '--untracked-files=normal'], { cwd: path });
                if (status.stdout.trim()) {
                    return { ok: false, code: 'dirty-worktree' };
                }
                const currentBranch = (await execute('git', ['symbolic-ref', '--short', 'HEAD'], { cwd: path })).stdout.trim();
                if (currentBranch !== entry.branch) {
                    return { ok: false, code: 'stale-target' };
                }
                const unpushed = await execute('git', ['rev-list', '--count', 'HEAD', '--not', '--remotes'], { cwd: path });
                if (!/^0\s*$/.test(unpushed.stdout)) {
                    return { ok: false, code: 'unpushed-commits' };
                }
            }
            // CLI повторно проверяет registry и берёт собственные блокировки. stdin закрыт: force и автоответов нет.
            const args = [join(root, 'scripts/wt.py'), 'guarded-action', request.action, resource.name, request.revision];
            await execute('python3', args, { cwd: root });
            return { ok: true, action: request.action };
        } catch (error) {
            return { ok: false, code: 'operation-failed' };
        } finally {
            pending.delete(lock);
        }
    }

    return { describe, run };
}

function validEntry(entry) {
    return entry && typeof entry.path === 'string' && typeof entry.branch === 'string' && entry.branch.length > 0 && !entry.branch.startsWith('-') && Number.isSafeInteger(entry.slot) && entry.slot > 0 && entry.backend === 'docker';
}

function fingerprint(entry) {
    return createHash('sha256').update(JSON.stringify([entry.path, entry.branch, entry.slot, entry.db_name, entry.lifecycle, entry.backend])).digest('hex');
}

async function readRegistry(path) {
    const file = await open(path, 'r');
    try {
        const buffer = Buffer.alloc(MAX_REGISTRY_BYTES + 1);
        const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
        if (bytesRead > MAX_REGISTRY_BYTES) {
            throw new Error('Registry exceeds limit');
        }
        const registry = JSON.parse(buffer.subarray(0, bytesRead).toString('utf8'));
        if (!registry || typeof registry !== 'object' || Array.isArray(registry)) {
            throw new Error('Invalid registry');
        }
        return registry;
    } finally {
        await file.close();
    }
}

function executeCommand(command, args, options) {
    return new Promise((resolveResult, reject) => {
        const child = execFile(command, args, { ...options, timeout: COMMAND_TIMEOUT_MS, maxBuffer: MAX_OUTPUT_BYTES }, (error, stdout) => {
            if (error) {
                reject(new Error('Stand command failed'));
            } else {
                resolveResult({ stdout });
            }
        });
        child.stdin.end();
    });
}
