import type { ToolCommandAdapter } from './types.js';
export declare class CommandAdapterRegistry {
    private static adapters;
    static register(adapter: ToolCommandAdapter): void;
    static get(toolId: string): ToolCommandAdapter | undefined;
    static getAll(): ToolCommandAdapter[];
}
