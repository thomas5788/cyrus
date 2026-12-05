export function resourceStatus(resource) {
    const state = resource.runtime?.state ?? (resource.observation === 'workspace-missing' ? 'workspace-missing' : 'unknown');
    return state === 'unavailable' ? 'stand-unavailable' : state;
}

export function groupResources(resources) {
    const groups = new Map();
    for (const resource of resources) {
        const group = groups.get(resource.projectId) ?? { id: resource.projectId, resources: [] };
        group.resources.push(resource);
        groups.set(resource.projectId, group);
    }
    return [...groups.values()];
}
