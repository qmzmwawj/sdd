export interface ValidationIssue {
    level: 'ERROR' | 'WARNING';
    filePath: string;
    message: string;
    suggestion: string;
}
export declare function validateDocs(projectRoot: string, version?: string): Promise<ValidationIssue[]>;
