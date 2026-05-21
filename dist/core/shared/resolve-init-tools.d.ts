export type InitToolsSource = 'user' | 'directory' | 'process' | 'default';
export interface ResolveInitToolsResult {
    tools: string;
    source: InitToolsSource;
    hint?: string;
}
export declare function detectToolsFromDirectories(projectRoot: string): Promise<string[]>;
export declare function detectToolsFromProcess(processOutput?: string): string[];
export interface ResolveInitToolsDeps {
    detectDirectories?: (projectRoot: string) => Promise<string[]>;
    detectProcess?: () => string[];
}
export declare function resolveInitTools(projectRoot: string, userTools?: string, deps?: ResolveInitToolsDeps): Promise<ResolveInitToolsResult>;
