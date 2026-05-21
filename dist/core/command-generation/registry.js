import { claudeAdapter } from './adapters/claude.js';
import { cursorAdapter } from './adapters/cursor.js';
export class CommandAdapterRegistry {
    static adapters = new Map();
    static {
        CommandAdapterRegistry.register(cursorAdapter);
        CommandAdapterRegistry.register(claudeAdapter);
    }
    static register(adapter) {
        CommandAdapterRegistry.adapters.set(adapter.toolId, adapter);
    }
    static get(toolId) {
        return CommandAdapterRegistry.adapters.get(toolId);
    }
    static getAll() {
        return Array.from(CommandAdapterRegistry.adapters.values());
    }
}
//# sourceMappingURL=registry.js.map