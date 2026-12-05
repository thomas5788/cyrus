import { mkdtemp, mkdir, writeFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'bun:test';

import { createStandActions } from './stand-actions';

test('actions validate target revision, confirmation and git safety before invoking wt without force', async () => {
    const fixture = await mkdtemp(join(tmpdir(), 'stand-actions-'));
    try {
        const root = await realpath(fixture);
        const path = join(root, '.claude/worktrees/demo');
        await mkdir(path, { recursive: true });
        const registryPath = join(root, 'state.json');
        const entry = { path, branch: 'demo', slot: 2, backend: 'docker', db_name: 'backend_demo' };
        await writeFile(registryPath, JSON.stringify({ demo: entry }));
        const resource = { id: 'id', projectId: 'console', kind: 'stand', name: 'demo', workspacePath: path };
        const calls = [];
        let dirty = false;
        let unpushed = false;
        const actions = createStandActions({ root, registryPath, execute: async (command, args, options) => {
            calls.push({ command, args, cwd: options.cwd });
            if (args.includes('--show-toplevel')) { return { stdout: path }; }
            if (args.includes('--porcelain')) { return { stdout: dirty ? ' M tracked' : '' }; }
            if (args.includes('symbolic-ref')) { return { stdout: 'demo' }; }
            if (args.includes('rev-list')) { return { stdout: unpushed ? '1' : '0' }; }
            return { stdout: '' };
        } });
        const controls = await actions.describe(resource);
        const input = { id: 'id', action: 'delete', revision: controls.revision, confirm: 'demo' };
        expect(await actions.run({ ...input, revision: 'old' }, { resources: [resource] })).toEqual({ ok: false, code: 'stale-target' });
        expect(await actions.run({ ...input, confirm: '' }, { resources: [resource] })).toEqual({ ok: false, code: 'confirmation-required' });
        dirty = true;
        expect(await actions.run(input, { resources: [resource] })).toEqual({ ok: false, code: 'dirty-worktree' });
        dirty = false; unpushed = true;
        expect(await actions.run(input, { resources: [resource] })).toEqual({ ok: false, code: 'unpushed-commits' });
        expect(calls.filter(call => call.command === 'python3')).toHaveLength(0);
        unpushed = false;
        expect(await actions.run(input, { resources: [resource] })).toEqual({ ok: true, action: 'delete' });
        expect(calls.at(-1)).toEqual({ command: 'python3', args: [join(root, 'scripts/wt.py'), 'guarded-action', 'delete', 'demo', controls.revision], cwd: root });
        expect(await actions.run({ ...input, action: 'stop' }, { resources: [resource] })).toEqual({ ok: true, action: 'stop' });
        expect(calls.at(-1).args).toEqual([join(root, 'scripts/wt.py'), 'guarded-action', 'stop', 'demo', controls.revision]);
        await mkdir(join(root, '.agents/worktrees/demo'), { recursive: true });
        await writeFile(registryPath, JSON.stringify({ demo: { ...entry, path: join(root, '.agents/worktrees/demo') } }));
        const alternate = await actions.describe({ ...resource, workspacePath: join(root, '.agents/worktrees/demo') });
        expect(alternate.delete).toBe(true);
        expect(alternate.stop).toBe(true);
    } finally {
        if (!fixture.startsWith(join(tmpdir(), 'stand-actions-'))) { throw new Error('Unexpected fixture path'); }
        await rm(fixture, { recursive: true });
    }
});
