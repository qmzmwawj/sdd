export interface Story {
    no: string;
    title: string;
    description?: string;
    dependsOn: string[];
}
export declare function parseStoryList(markdown: string): Story[];
export declare function hasStoryList(markdown: string): boolean;
