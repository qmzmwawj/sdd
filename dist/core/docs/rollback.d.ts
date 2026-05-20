export interface RollbackRenewResult {
    filePath: string;
    markerId: number;
    restoredCharacters: number;
    removedCharacters: number;
}
export interface RollbackDocsInput {
    projectRoot: string;
}
export declare function rollbackLatestRenewInFile(filePath: string): Promise<RollbackRenewResult>;
export declare function rollbackRenewMarkersInDocs(input: RollbackDocsInput): Promise<RollbackRenewResult[]>;
export declare function rollbackLatestRenewContent(content: string, filePath?: string): {
    content: string;
    markerId: number;
    restoredCharacters: number;
    removedCharacters: number;
};
