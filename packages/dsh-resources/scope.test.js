import { describe, expect, test } from 'bun:test';

import { scopeResources } from './scope.js';

const root = '/work/agentek-console';
const roots = { console: root, services: '/work/homelab' };
const own = { id: 'a', projectId: 'console', kind: 'stand', workspacePath: `${root}/.agents/worktrees/dsh-a` };
const other = { id: 'b', projectId: 'console', kind: 'stand', workspacePath: `${root}/.claude/worktrees/b` };
const site = { id: 's', projectId: 'services', kind: 'site' };
const resources = [own, other, site];

describe('scopeResources', () => {
    test('a chat inside its stand worktree sees only that stand', () => {
        expect(scopeResources(resources, `${own.workspacePath}/frontend`, roots)).toEqual({ scope: 'chat', resources: [own] });
    });

    test('a chat in a worktree without a stand sees nothing', () => {
        expect(scopeResources(resources, `${root}/.agents/worktrees/dsh-c`, roots)).toEqual({ scope: 'chat', resources: [] });
    });

    test('a chat in the main checkout sees the stands of its project', () => {
        expect(scopeResources(resources, root, roots)).toEqual({ scope: 'project', resources: [own, other] });
    });

    test('a chat outside every project sees nothing', () => {
        expect(scopeResources(resources, '/work/elsewhere', roots)).toEqual({ scope: 'none', resources: [] });
    });
});
