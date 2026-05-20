export interface GenerateDocsInput {
    projectRoot: string;
    version?: string;
}
export interface GeneratedDoc {
    type: string;
    path: string;
}
export declare function generateDocPlaceholders(input: GenerateDocsInput): Promise<GeneratedDoc[]>;
