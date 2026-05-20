export interface InitOptions {
    tools?: string;
    projectName?: string;
}
export declare class SddInitCommand {
    execute(targetPath: string, options?: InitOptions): Promise<void>;
    private resolveProjectRoot;
    private hasDocsStructure;
    private createDocsStructure;
    private generateToolCommands;
    private defaultReadme;
    private printSummary;
    private formatParamValue;
}
