import { MEMORY_DIRS } from '../config.js';
import type { SddConfig } from '../project-config.js';
export type MemoryKind = typeof MEMORY_DIRS[number];
export interface SddMemoryContext {
    confirmedRules: string[];
    reclaimedRules: string[];
}
export interface ConversationRecordInput {
    instruction: string;
    response: string;
    executedAt?: Date;
}
export declare function getMemoryDir(projectRoot: string, kind: MemoryKind): string;
export declare function ensureMemoryDirs(projectRoot: string): Promise<void>;
export declare function recordHistory(projectRoot: string, config: SddConfig, instruction: string): Promise<void>;
export declare function recordConversation(projectRoot: string, config: SddConfig, record: ConversationRecordInput): Promise<void>;
export declare function recordConfirmSummary(projectRoot: string, config: SddConfig, summary: string): Promise<void>;
export declare function recordReclaimSummary(projectRoot: string, config: SddConfig, summary: string): Promise<void>;
export declare function loadMemoryContext(projectRoot: string): Promise<SddMemoryContext>;
