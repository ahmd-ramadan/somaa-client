import ExcelJS from 'exceljs';
import { formatKsaDateTime } from '@/utils/ksaTime';
import { IAnalysis } from "@/interfaces/analysis.types";
import { ContentTypesEnum, TweetTypesEnum } from "@/interfaces/analysis.types";
import { Column, Template, SortOrder, ExportStats, ExportData } from './types';
import { LOCAL_STORAGE_KEY, EXCEL_STYLES, COLUMN_WIDTHS } from './constants';
import { formatDate } from '@/utils/formatDateAndTime';

export const getCellValue = (item: IAnalysis, columnId: string, t: (key: string) => string): string | number => {
    switch (columnId) {
        case 'url':
            return item.url;
        case 'platform':
            return t(item.platform);
        case 'publisher':
            return item.publisher.name;
        case 'sector':
            return item.sectorData.name;
        case 'classify':
            return t(item.classify);
        case 'analysis':
            return item.subAnalysisData.body;
        case 'reactions':
            return item.statistics.reactions; 
        case 'comments':
            return item.statistics.comments; 
        case 'shares':
            return item.statistics.shares; 
        case 'views':
            return item.statistics.views;
        case 'appearance':
            return item.statistics.appearance; 
        case 'total':
            return (item.statistics.reactions + 
                   item.statistics.comments + item.statistics.shares + item.statistics.views + item.statistics.appearance);
        case 'publishDate':
            return formatKsaDateTime(item.publishDate);
        case 'createdAt':
            return formatKsaDateTime(item.createdAt);
        case 'addedBy':
            return item.addedByData?.name || '';
        case 'tweetType':
            return t(item?.tweetType) || t(TweetTypesEnum.TWEET);
        case 'contentType':
            return t(item?.content?.type) || t(ContentTypesEnum.TEXT);
        case 'isRelated':
            return item.isRelated ? t('internal') : t('external');
        default:
            return '';
    }
};

export const calculateStats = (data: IAnalysis[]): ExportStats => {
    return {
        totalPosts: data.length,
        totalReactions: data.reduce((sum, item) => sum + item.statistics.reactions, 0),
        totalComments: data.reduce((sum, item) => sum + item.statistics.comments, 0),
        totalShares: data.reduce((sum, item) => sum + item.statistics.shares, 0),
        totalViews: data.reduce((sum, item) => sum + item.statistics.views, 0),
        totalAppearance: data.reduce((sum, item) => sum + item.statistics.appearance, 0),
        totalStatistics: data.reduce((sum, item) => 
            sum + item.statistics.reactions + 
            item.statistics.comments + 
            item.statistics.shares + 
            item.statistics.views + 
            item.statistics.appearance, 0
        ),
    };
};

export const sortData = (data: IAnalysis[], sortOrder: SortOrder): IAnalysis[] => {
    if (sortOrder === 'none') return data;

    return [...data].sort((a, b) => {
        const totalA = a.statistics.reactions + 
                      a.statistics.comments + 
                      a.statistics.shares + 
                      a.statistics.appearance + a.statistics.views;
        const totalB = b.statistics.reactions + 
                      b.statistics.comments + 
                      b.statistics.shares + 
                      b.statistics.appearance + b.statistics.views;
        
        return sortOrder === 'asc' ? totalA - totalB : totalB - totalA;
    });
};

export const prepareExportData = (data: IAnalysis[], selectedColumns: Column[], sortOrder: SortOrder): ExportData => {
    const sortedData = sortData(data, sortOrder);
    const stats = calculateStats(data);
    
    return { sortedData, stats };
};

export const createExcelData = (data: IAnalysis[], selectedColumns: Column[], t: (key: string) => string, locale: string = 'en') => {
    const isRTL = locale === 'ar';
    const orderedColumns = selectedColumns;
    
    return data.map(item => {
        const row: any = {};
        orderedColumns.forEach(col => {
            row[t(col.id)] = getCellValue(item, col.id, t);
        });
        return row;
    });
};

export const createStatsData = (stats: ExportStats, selectedColumns: Column[], t: (key: string) => string, locale: string = 'en') => {
    const statsData = [
        { [t("statistic")]: t("totalPosts"), [t("value")]: stats.totalPosts },
        { [t("statistic")]: t("totalStatistics"), [t("value")]: stats.totalStatistics },
        { [t("statistic")]: t("totalReactions"), [t("value")]: selectedColumns.some(col => col.id === 'reactions') ? stats.totalReactions : t("notSelected") },
        { [t("statistic")]: t("totalComments"), [t("value")]: selectedColumns.some(col => col.id === 'comments') ? stats.totalComments : t("notSelected") },
        { [t("statistic")]: t("totalShares"), [t("value")]: selectedColumns.some(col => col.id === 'shares') ? stats.totalShares: t("notSelected") },
        { [t("statistic")]: t("totalViews"), [t("value")]: selectedColumns.some(col => col.id === 'views') ? stats.totalViews : t("notSelected") },
        { [t("statistic")]: t("totalAppearance"), [t("value")]: selectedColumns.some(col => col.id === 'appearance') ? stats.totalAppearance : t("notSelected") }
    ];
    
    // Reverse the order for RTL layout
    return statsData //locale === 'ar' ? statsData.reverse() : statsData;
};

export const calculateColumnWidths = (data: IAnalysis[], selectedColumns: Column[], t: (key: string) => string, locale: string = 'en') => {
    const isRTL = locale === 'ar';
    const orderedColumns = selectedColumns;
    
    return orderedColumns.map((col) => {
        let maxLength = t(col.id).length;

        data.forEach(item => {
            const cellValue = getCellValue(item, col.id, t);
            maxLength = Math.max(maxLength, cellValue.toString().length);
        });

        // Handle URL columns - set maximum width and enable wrapping
        if (col.id === 'url') {
            return { wch: Math.min(maxLength + COLUMN_WIDTHS.padding, 80)}; // Max 50 characters width
        }

        return { wch: Math.max(maxLength + COLUMN_WIDTHS.padding, COLUMN_WIDTHS.default) };
    });
};

/* ---------- Excel look ---------- */

const BRAND = 'FF07555C';        // --color-primary
const BRAND_LIGHT = 'FFE6F0F1';  // light tint of the primary
const ACCENT = 'FFC7B79E';       // --color-secondary
const ZEBRA = 'FFF7FAFA';
const BORDER = 'FFD4DEE0';
const NUMBER_FORMAT = '#,##0';
const NUMBER_COLUMN_IDS = ['reactions', 'comments', 'shares', 'views', 'appearance', 'total'];
const CENTER_COLUMN_IDS = ['platform', 'classify', 'publishDate', 'createdAt', 'tweetType', 'contentType', 'isRelated'];

const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: BORDER } },
    left: { style: 'thin', color: { argb: BORDER } },
    bottom: { style: 'thin', color: { argb: BORDER } },
    right: { style: 'thin', color: { argb: BORDER } },
};

const solid = (argb: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

const toNumber = (v: unknown): number => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

export const generateExcelFile = async (
    data: IAnalysis[],
    selectedColumns: Column[],
    sortOrder: SortOrder,
    t: (key: string) => string,
    locale: string = 'en'
) => {
    const { sortedData, stats } = prepareExportData(data, selectedColumns, sortOrder);
    const isRTL = locale === 'ar';
    const columns = selectedColumns;
    const colCount = Math.max(columns.length, 2);
    const font = 'Calibri';

    const workbook = new ExcelJS.Workbook();
    workbook.created = new Date();
    const worksheet = workbook.addWorksheet(isRTL ? 'بيانات الرصد' : 'Analysis Data', {
        views: [{ rightToLeft: isRTL, state: 'frozen', ySplit: 4, showGridLines: false }],
        pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });

    /* ----- title (row 1) + export date (row 2) + spacer (row 3) ----- */
    worksheet.mergeCells(1, 1, 1, colCount);
    const title = worksheet.getCell(1, 1);
    title.value = isRTL ? 'تقرير رصد منصات التواصل الاجتماعي' : 'Social Media Monitoring Report';
    title.font = { name: font, size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
    title.fill = solid(BRAND);
    title.alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(1).height = 34;

    worksheet.mergeCells(2, 1, 2, colCount);
    const sub = worksheet.getCell(2, 1);
    const exportedAt = new Intl.DateTimeFormat(isRTL ? 'ar-EG-u-nu-latn' : 'en-GB', {
        dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Riyadh',
    }).format(new Date());
    sub.value = `${isRTL ? 'تاريخ التصدير' : 'Exported'}: ${exportedAt}   •   ${isRTL ? 'عدد المنشورات' : 'Posts'}: ${sortedData.length.toLocaleString('en-US')}`;
    sub.font = { name: font, size: 11, italic: true, color: { argb: BRAND } };
    sub.fill = solid(BRAND_LIGHT);
    sub.alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(2).height = 22;
    worksheet.getRow(3).height = 8;

    /* ----- header (row 4) ----- */
    const HEADER_ROW = 4;
    const header = worksheet.getRow(HEADER_ROW);
    columns.forEach((col, i) => {
        const cell = header.getCell(i + 1);
        cell.value = t(col.id);
        cell.font = { name: font, size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = solid(BRAND);
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = { ...thinBorder, bottom: { style: 'medium', color: { argb: ACCENT } } };
    });
    header.height = 30;

    /* ----- data rows ----- */
    sortedData.forEach((item, rowIndex) => {
        const row = worksheet.getRow(HEADER_ROW + 1 + rowIndex);
        const striped = rowIndex % 2 === 1;
        columns.forEach((col, i) => {
            const cell = row.getCell(i + 1);
            const raw = getCellValue(item, col.id, t);
            const isNumber = NUMBER_COLUMN_IDS.includes(col.id);

            cell.font = { name: font, size: 11 };
            cell.border = thinBorder;
            if (striped) cell.fill = solid(ZEBRA);

            if (isNumber) {
                cell.value = toNumber(raw);
                cell.numFmt = NUMBER_FORMAT;
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                if (col.id === 'total') {
                    cell.font = { name: font, size: 11, bold: true, color: { argb: BRAND } };
                    cell.fill = solid(BRAND_LIGHT);
                }
            } else if (col.id === 'url' && typeof raw === 'string' && raw) {
                cell.value = { text: raw, hyperlink: raw };
                cell.font = { name: font, size: 11, color: { argb: 'FF1D4ED8' }, underline: true };
                cell.alignment = { horizontal: isRTL ? 'right' : 'left', vertical: 'middle', wrapText: true };
            } else {
                cell.value = raw;
                cell.alignment = {
                    horizontal: CENTER_COLUMN_IDS.includes(col.id) ? 'center' : (isRTL ? 'right' : 'left'),
                    vertical: 'middle',
                    wrapText: col.id === 'analysis',
                };
            }
        });
        row.height = 22;
    });

    const lastDataRow = HEADER_ROW + sortedData.length;
    if (columns.length > 0) {
        worksheet.autoFilter = {
            from: { row: HEADER_ROW, column: 1 },
            to: { row: Math.max(lastDataRow, HEADER_ROW), column: columns.length },
        };
    }

    /* ----- totals row under the numeric columns ----- */
    const hasNumbers = columns.some(c => NUMBER_COLUMN_IDS.includes(c.id));
    let afterTable = lastDataRow;
    if (hasNumbers && sortedData.length > 0) {
        const totalsRow = worksheet.getRow(lastDataRow + 1);
        const totals: Record<string, number> = {
            reactions: stats.totalReactions,
            comments: stats.totalComments,
            shares: stats.totalShares,
            views: stats.totalViews,
            appearance: stats.totalAppearance,
            total: stats.totalStatistics,
        };
        const firstNumIdx = columns.findIndex(c => NUMBER_COLUMN_IDS.includes(c.id));
        columns.forEach((col, i) => {
            const cell = totalsRow.getCell(i + 1);
            cell.fill = solid(ACCENT);
            cell.border = { ...thinBorder, top: { style: 'medium', color: { argb: BRAND } } };
            cell.font = { name: font, size: 12, bold: true, color: { argb: 'FF1F2937' } };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            if (NUMBER_COLUMN_IDS.includes(col.id)) {
                cell.value = toNumber(totals[col.id]);
                cell.numFmt = NUMBER_FORMAT;
            } else if (i === Math.max(0, firstNumIdx - 1)) {
                cell.value = isRTL ? 'الإجمالي' : 'Total';
            }
        });
        totalsRow.height = 26;
        afterTable = lastDataRow + 1;
    }

    /* ----- summary box ----- */
    const summaryTop = afterTable + 3;
    worksheet.mergeCells(summaryTop, 1, summaryTop, 2);
    const summaryTitle = worksheet.getCell(summaryTop, 1);
    summaryTitle.value = isRTL ? 'ملخص الإحصائيات' : 'Statistics Summary';
    summaryTitle.font = { name: font, size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    summaryTitle.fill = solid(BRAND);
    summaryTitle.alignment = { horizontal: 'center', vertical: 'middle' };
    worksheet.getRow(summaryTop).height = 28;

    const statsHeaderRow = worksheet.getRow(summaryTop + 1);
    [t('statistic'), t('value')].forEach((text, i) => {
        const cell = statsHeaderRow.getCell(i + 1);
        cell.value = text;
        cell.font = { name: font, size: 11, bold: true, color: { argb: BRAND } };
        cell.fill = solid(BRAND_LIGHT);
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = thinBorder;
    });
    statsHeaderRow.height = 22;

    const statsData = createStatsData(stats, selectedColumns, t, locale);
    statsData.forEach((s, i) => {
        const row = worksheet.getRow(summaryTop + 2 + i);
        const label = row.getCell(1);
        const value = row.getCell(2);
        const v = s[t('value')];

        label.value = s[t('statistic')];
        label.font = { name: font, size: 11, bold: true };
        label.alignment = { horizontal: isRTL ? 'right' : 'left', vertical: 'middle', indent: 1 };

        if (typeof v === 'number') {
            value.value = v;
            value.numFmt = NUMBER_FORMAT;
            value.font = { name: font, size: 12, bold: true, color: { argb: BRAND } };
        } else {
            value.value = v;
            value.font = { name: font, size: 10, italic: true, color: { argb: 'FF9CA3AF' } };
        }
        value.alignment = { horizontal: 'center', vertical: 'middle' };

        [label, value].forEach(c => {
            c.border = thinBorder;
            if (i % 2 === 1) c.fill = solid(ZEBRA);
        });
        row.height = 22;
    });

    /* ----- column widths ----- */
    const widths = calculateColumnWidths(sortedData, selectedColumns, t, locale);
    columns.forEach((col, i) => {
        let w = widths[i].wch + 2;
        if (col.id === 'analysis') w = Math.min(w, 60);
        if (NUMBER_COLUMN_IDS.includes(col.id)) w = Math.max(w, 14);
        // the first two columns also hold the summary box
        if (i === 0) w = Math.max(w, 28);
        if (i === 1) w = Math.max(w, 18);
        worksheet.getColumn(i + 1).width = w;
    });
    if (columns.length < 2) {
        worksheet.getColumn(1).width = Math.max(worksheet.getColumn(1).width ?? 0, 28);
        worksheet.getColumn(2).width = 18;
    }

    /* ----- save ----- */
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SocialMedia_Montoring_${formatDate({ locale: 'en', withTime: true, date: (new Date()).toLocaleString() })}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
};

// Template management utilities
export const loadTemplates = (): Template[] => {
    const savedTemplates = localStorage.getItem(LOCAL_STORAGE_KEY);
    return savedTemplates ? JSON.parse(savedTemplates) : [];
};

export const saveTemplates = (templates: Template[]): void => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(templates));
};

export const createTemplate = (name: string, columns: Column[]): Template => {
    return {
        id: Date.now().toString(),
        name,
        columns: columns.map(col => col.id)
    };
}; 