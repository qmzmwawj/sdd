import { type SddConfig } from '../core/project-config.js';
export interface ConfigCommandOptions {
    username?: string;
    memory?: boolean;
    debug?: boolean;
    backendTech?: string;
    frontendTech?: string;
}
export declare function runConfigCommand(projectRoot: string, options: ConfigCommandOptions): Promise<SddConfig>;
