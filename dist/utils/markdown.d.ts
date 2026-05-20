export interface FrontmatterResult {
    data: Record<string, unknown>;
    body: string;
}
export declare function parseFrontmatter(content: string): FrontmatterResult;
export declare function stringifyFrontmatter(data: Record<string, unknown>, body: string): string;
export declare function kebabCase(input: string): string;
