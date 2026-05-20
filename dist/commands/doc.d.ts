export declare function runInitSupervisorCommand(projectRoot: string, mrdPath: string, options: {
    version?: string;
    next?: boolean;
}): Promise<void>;
export declare function runDocGenerateCommand(projectRoot: string, options: {
    version?: string;
}): Promise<void>;
export declare function runDocVerifyCommand(projectRoot: string, options: {
    version?: string;
}): Promise<void>;
export declare function runDocRollbackCommand(projectRoot: string, filePath?: string): Promise<void>;
