import { z } from 'zod';
export declare const SddConfigSchema: z.ZodObject<{
    username: z.ZodDefault<z.ZodString>;
    memory: z.ZodDefault<z.ZodBoolean>;
    debug: z.ZodDefault<z.ZodBoolean>;
    schema: z.ZodDefault<z.ZodString>;
    backendTech: z.ZodDefault<z.ZodString>;
    frontendTech: z.ZodDefault<z.ZodString>;
}, z.core.$strip>;
export type SddConfig = z.infer<typeof SddConfigSchema>;
export declare function getConfigPath(projectRoot: string): string;
export declare function readSddConfig(projectRoot: string): Promise<SddConfig | null>;
export declare function writeSddConfig(projectRoot: string, config: SddConfig): Promise<void>;
export declare function ensureSddConfig(projectRoot: string): Promise<SddConfig>;
export declare function updateSddConfig(projectRoot: string, updates: Partial<SddConfig>): Promise<SddConfig>;
