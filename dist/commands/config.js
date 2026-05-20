import { updateSddConfig } from '../core/project-config.js';
import { ensureMemoryDirs } from '../core/memory/index.js';
export async function runConfigCommand(projectRoot, options) {
    const updates = {};
    if (options.username !== undefined)
        updates.username = options.username;
    if (options.memory !== undefined)
        updates.memory = options.memory;
    if (options.debug !== undefined)
        updates.debug = options.debug;
    if (options.backendTech !== undefined)
        updates.backendTech = options.backendTech;
    if (options.frontendTech !== undefined)
        updates.frontendTech = options.frontendTech;
    const config = await updateSddConfig(projectRoot, updates);
    await ensureMemoryDirs(projectRoot);
    return config;
}
//# sourceMappingURL=config.js.map