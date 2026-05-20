import * as fs from 'node:fs/promises';
import * as nodeFs from 'node:fs';
import path from 'node:path';

export class FileSystemUtils {
  static async createDirectory(dirPath: string): Promise<void> {
    await fs.mkdir(dirPath, { recursive: true });
  }

  static async fileExists(filePath: string): Promise<boolean> {
    try {
      const stat = await fs.stat(filePath);
      return stat.isFile();
    } catch {
      return false;
    }
  }

  static async directoryExists(dirPath: string): Promise<boolean> {
    try {
      const stat = await fs.stat(dirPath);
      return stat.isDirectory();
    } catch {
      return false;
    }
  }

  static async readFile(filePath: string): Promise<string> {
    return fs.readFile(filePath, 'utf-8');
  }

  static async writeFile(filePath: string, content: string): Promise<void> {
    await this.createDirectory(path.dirname(filePath));
    await fs.writeFile(filePath, content, 'utf-8');
  }

  static async appendFile(filePath: string, content: string): Promise<void> {
    await this.createDirectory(path.dirname(filePath));
    await fs.appendFile(filePath, content, 'utf-8');
  }

  static async listDirectories(dirPath: string): Promise<string[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch {
      return [];
    }
  }

  static existsSync(targetPath: string): boolean {
    return nodeFs.existsSync(targetPath);
  }
}
