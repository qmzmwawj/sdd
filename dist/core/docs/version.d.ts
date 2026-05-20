export interface SupervisorDocument {
    version: string;
    path: string;
    content: string;
}
export declare function getSupervisorPath(projectRoot: string, version: string): string;
export declare function resolveLatestVersion(projectRoot: string): Promise<string>;
export declare function resolveNextVersion(projectRoot: string): Promise<string>;
export declare function readSupervisorDocument(projectRoot: string, requestedVersion?: string): Promise<SupervisorDocument>;
