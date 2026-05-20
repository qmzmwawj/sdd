export declare class FileSystemUtils {
    static createDirectory(dirPath: string): Promise<void>;
    static fileExists(filePath: string): Promise<boolean>;
    static directoryExists(dirPath: string): Promise<boolean>;
    static readFile(filePath: string): Promise<string>;
    static writeFile(filePath: string, content: string): Promise<void>;
    static appendFile(filePath: string, content: string): Promise<void>;
    static listDirectories(dirPath: string): Promise<string[]>;
    static existsSync(targetPath: string): boolean;
}
