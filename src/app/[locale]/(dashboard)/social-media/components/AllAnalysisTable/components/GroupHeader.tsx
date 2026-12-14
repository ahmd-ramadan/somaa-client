import React from 'react';
import { IAnalysis } from "@/interfaces/analysis.types";
import { GroupedAnalysisData, GroupingState } from '../types';
import { Checkbox } from '@/components/ui/checkbox';
import { ChevronDown, ChevronRight, ArrowUpDown, ArrowDown, ArrowUp } from 'lucide-react';
import {
    getTotalItemsInGroup,
    getAllItemsInGroup,
    getBackgroundColor,
    getBorderColor,
    getTextColor,
    getConnectorColor,
    getGroupingTypeLabel,
    getIndentation,
    getGroupingKey
} from '../utils/tableUtils';

interface GroupHeaderProps {
    group: GroupedAnalysisData;
    level: number;
    collapsedGroups: Record<string, boolean>;
    selectedItems: Set<string>;
    selectedGroups: Set<string>;
    groupings?: GroupingState;
    toggleGroupSort?: (key: string) => void;
    handleGroupSelect: (groupKey: string, items: IAnalysis[]) => void;
    isGroupFullySelected: (groupKey: string, items: IAnalysis[]) => boolean;
    isGroupPartiallySelected: (groupKey: string, items: IAnalysis[]) => boolean;
    toggleGroup: (groupKey: string) => void;
    t: (key: string) => string;
}

const GroupHeader: React.FC<GroupHeaderProps> = ({
    group,
    level,
    collapsedGroups,
    groupings,
    toggleGroupSort,
    handleGroupSelect,
    isGroupFullySelected,
    isGroupPartiallySelected,
    toggleGroup,
    t
}) => {
    const isCollapsed = collapsedGroups[group.key];
    const hasChildren = group.children.length > 0;
    const hasItems = group.items.length > 0;
    const totalItems = getTotalItemsInGroup(group);
    const groupingType = getGroupingTypeLabel(group.key, level, t);
    const connectorColor = getConnectorColor(level);
    const isNoGrouping = group.key === 'all-data';
    const currentIndentation = getIndentation(level);
    const groupKey = getGroupingKey(group.key, level);

    return (
        <tr className={`${getBackgroundColor(level)} border-l-4 hover:cursor-pointer ${getBorderColor(level)}`} onClick={() => toggleGroup(group.key)}>
            <td colSpan={16} className="px-2 py-1 text-xs font-medium">
                <div className="flex items-center gap-2" style={{ paddingLeft: `${currentIndentation}px` }}>
                    {/* Visual connector for nested levels */}
                    {level > 0 && (
                        <div className="flex items-center">
                            <div
                                className={`h-px ${connectorColor}`}
                                style={{ width: `${currentIndentation}px` }}
                            ></div>
                            <div className={`w-2 h-2 ${connectorColor} rounded-full`}></div>
                        </div>
                    )}

                    <Checkbox
                        checked={isGroupFullySelected(group.key, getAllItemsInGroup(group))}
                        onCheckedChange={() => handleGroupSelect(group.key, getAllItemsInGroup(group))}
                        className={isGroupPartiallySelected(group.key, getAllItemsInGroup(group)) ? "opacity-50" : ""}
                    />

                    {(hasChildren || hasItems) && !isNoGrouping && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                toggleGroup(group.key)
                            }}
                            className="p-1 hover:bg-gray-200 rounded-md transition-colors"
                        >
                            {isCollapsed ? (
                                <ChevronRight className="w-4 h-4" />
                            ) : (
                                <ChevronDown className="w-4 h-4" />
                            )}
                        </button>
                    )}

                    <div className="flex items-center gap-2">
                        <span className={`font-semibold ${getTextColor(level)}`}>{
                            groupKey === 'tweetType' ||
                                groupKey === 'classify' ||
                                groupKey === 'contentType' ||
                                groupKey === 'platform' ||
                                groupKey === 'isRelated' ?
                                (() => {
                                    // Extract the value part before the count (e.g., "positive (5)" -> "positive")
                                    const valueMatch = group.label.match(/^([^(]+)/);
                                    const value = valueMatch ? valueMatch[1].trim() : group.label;
                                    const translated = t(value);
                                    return translated !== value ? translated : group.label;
                                })() : group.label.split(' ').slice(0, -1).join(' ')
                        }</span>
                        <span className="text-gray-500">({totalItems})</span>
                        {/* {level > 0 && ( */}
                        <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full font-medium">
                            {groupingType}
                        </span>
                        {/* )} */}

                        {/* {toggleGroupSort && groupKey && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleGroupSort(groupKey);
                                }}
                                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 bg-white/80 hover:bg-white text-gray-700 hover:text-primary rounded-md border border-gray-300 shadow-xs transition-colors cursor-pointer"
                                title={
                                    groupings?.[groupKey]?.sort === 'desc' ? (t("sortDescCount") || "تنازلي حسب العدد") :
                                    groupings?.[groupKey]?.sort === 'asc' ? (t("sortAscCount") || "تصاعدي حسب العدد") : (t("sortNormal") || "ترتيب عادي")
                                }
                            >
                                {groupings?.[groupKey]?.sort === 'desc' && (
                                    <>
                                        <ArrowDown className="w-3 h-3 text-primary font-bold" />
                                        <span className="font-semibold text-primary">{t("sortDesc") || "تنازلي"}</span>
                                    </>
                                )}
                                {groupings?.[groupKey]?.sort === 'asc' && (
                                    <>
                                        <ArrowUp className="w-3 h-3 text-secondary font-bold" />
                                        <span className="font-semibold text-secondary">{t("sortAsc") || "تصاعدي"}</span>
                                    </>
                                )}
                                {(!groupings?.[groupKey]?.sort || groupings?.[groupKey]?.sort === 'normal') && (
                                    <>
                                        <ArrowUpDown className="w-3 h-3 text-gray-500" />
                                        <span>{t("sortNormal") || "عادي"}</span>
                                    </>
                                )}
                            </button>
                        )} */}
                    </div>
                </div>
            </td>
        </tr>
    );
};

export default GroupHeader; 