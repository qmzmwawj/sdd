import type { ToolCommandAdapter } from './types.js';
import { cursorAdapter } from './adapters/cursor.js';

export class CommandAdapterRegistry {
  private static adapters = new Map<string, ToolCommandAdapter>();

  static {
    CommandAdapterRegistry.register(cursorAdapter);
  }

  static register(adapter: ToolCommandAdapter): void {
    CommandAdapterRegistry.adapters.set(adapter.toolId, adapter);
  }

  static get(toolId: string): ToolCommandAdapter | undefined {
    return CommandAdapterRegistry.adapters.get(toolId);
  }

  static getAll(): ToolCommandAdapter[] {
    return Array.from(CommandAdapterRegistry.adapters.values());
  }
}
