export interface CommandContent {
    id: string;
    category: string;
    description: string;
    body: string;
}
export interface GeneratedCommand {
    path: string;
    fileContent: string;
}
export interface ToolCommandAdapter {
    toolId: string;
    getFilePath(commandId: string): string;
    formatFile(content: CommandContent): string;
}
