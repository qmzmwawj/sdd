import * as fs from 'node:fs/promises';
import * as nodeFs from 'node:fs';
import path from 'node:path';
export class FileSystemUtils {
    static async createDirectory(dirPath) {
        await fs.mkdir(dirPath, { recursive: true });
    }
    static async fileExists(filePath) {
        try {
            const stat = await fs.stat(filePath);
            return stat.isFile();
        }
        catch {
            return false;
        }
    }
    static async directoryExists(dirPath) {
        try {
            const stat = await fs.stat(dirPath);
            return stat.isDirectory();
        }
        catch {
            return false;
        }
    }
    static async readFile(filePath) {
        return fs.readFile(filePath, 'utf-8');
    }
    static async writeFile(filePath, content) {
        await this.createDirectory(path.dirname(filePath));
        await fs.writeFile(filePath, content, 'utf-8');
    }
    static async appendFile(filePath, content) {
        await this.createDirectory(path.dirname(filePath));
        await fs.appendFile(filePath, content, 'utf-8');
    }
    static async listDirectories(dirPath) {
        try {
            const entries = await fs.readdir(dirPath, { withFileTypes: true });
            return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
        }
        catch {
            return [];
        }
    }
    static existsSync(targetPath) {
        return nodeFs.existsSync(targetPath);
    }
}
//# sourceMappingURL=file-system.js.map