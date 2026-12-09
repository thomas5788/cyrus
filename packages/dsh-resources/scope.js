import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';

const CONFIG_PATH = join(homedir(), '.config/agent-workspace/resources.json');
// Пулы worktree лежат внутри проекта: .agents/worktrees (DSH) и .claude/worktrees (wt new).
const WORKTREE_SEGMENT = `${sep}worktrees${sep}`;

/**
 * Оставляет ресурсы, которые относятся к рабочей папке чата.
 * chat — стенд worktree, в котором сидит чат; project — стенды проекта, если чат в его основной папке;
 * none — папка чата не относится ни к одному проекту каталога.
 * @returns область и отфильтрованные ресурсы.
 */
export function scopeResources(resources, cwd, projectRoots) {
    const directory = resolve(cwd);
    const own = resources.find(resource => resource.workspacePath && contains(resolve(resource.workspacePath), directory));
    if (own) {
        return { scope: 'chat', resources: [own] };
    }
    const project = Object.entries(projectRoots).find(([, root]) => contains(resolve(root), directory));
    if (!project) {
        return { scope: 'none', resources: [] };
    }
    const [projectId, root] = project;
    if (directory.slice(resolve(root).length).includes(WORKTREE_SEGMENT)) {
        // Чат в worktree проекта, у которого нет стенда: чужие стенды ему не нужны.
        return { scope: 'chat', resources: [] };
    }
    return { scope: 'project', resources: resources.filter(resource => resource.projectId === projectId && resource.kind === 'stand') };
}

/** Корни проектов из конфигурации каталога, по id проекта. */
export async function readProjectRoots(configPath = CONFIG_PATH) {
    const config = JSON.parse(await readFile(configPath, 'utf8'));
    return Object.fromEntries(config.projects.filter(project => project.root).map(project => [project.id, project.root]));
}

function contains(root, path) {
    return path === root || path.startsWith(root + sep);
}
