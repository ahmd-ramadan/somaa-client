import { AnalysisClassifyEnum, ContentTypesEnum, IAnalysis, PlatformsEnum, TweetTypesEnum } from "@/interfaces/analysis.types";
import { ksaDayKey } from '@/utils/ksaTime';

export type GroupSortOrder = 'normal' | 'asc' | 'desc';

export type GroupingState = {
    [key: string]: { active: boolean; order?: number; sort?: GroupSortOrder }
};

export interface GroupedAnalysisData {
    key: string;
    label: string;
    items: IAnalysis[];
    children: GroupedAnalysisData[];
    level: number;
    isCollapsed: boolean;
    /** Which grouping produced this group, e.g. "monitoringDate" (absent when nothing is grouped). */
    groupingKey?: string;
}

export interface AllAnalysisTableProps {}

export interface HoveredImage {
    src: string;
    name: string;
    position: { x: number; y: number };
}

export interface UnoptimizedAvatars {
    [key: string]: { publisher: boolean; addedBy: boolean; avatar: string };
}

export interface GroupingOrderMap {
    [key: string]: {
        key: string;
        getValue: (item: IAnalysis) => string;
    };
}

export const groupingOrderMap = {
    sector: { key: 'sector', getValue: (item: IAnalysis) => item.sectorData.name },
    addedBy: { key: 'addedBy', getValue: (item: IAnalysis) => item.addedByData?.name || 'Unknown' },
    platform: { key: 'platform', getValue: (item: IAnalysis) => item.platform },
    publisher: { key: 'publisher', getValue: (item: IAnalysis) => item.publisher.name },
    subAnalysis: { key: 'subAnalysis', getValue: (item: IAnalysis) => item.subAnalysisData.body },
    classify: { key: 'classify', getValue: (item: IAnalysis) => item.classify },
    contentType: { key: 'contentType', getValue: (item: IAnalysis) => item.content?.type },
    tweetType: { key: 'tweetType', getValue: (item: IAnalysis) => item.tweetType },
    isRelated: { key: 'isRelated', getValue: (item: IAnalysis) => item.isRelated === true ? 'internal' : 'external' },
    publishDate: { key: 'publishDate', getValue: (item: IAnalysis) => item.publishDate ? ksaDayKey(item.publishDate) : 'No Date' },
    monitoringDate: { key: 'monitoringDate', getValue: (item: IAnalysis) => item.createdAt ? ksaDayKey(item.createdAt) : 'No Date' }
} satisfies GroupingOrderMap;

/** The groupings the table can build. Menu options use this type, so an option without an entry above fails the build. */
export type GroupingKey = keyof typeof groupingOrderMap;
