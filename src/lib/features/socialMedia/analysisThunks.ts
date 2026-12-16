import { toQueryDate } from '@/utils/ksaTime';
import { IAnalysis, ICreateAnalysisQuery, PlatformsEnum } from "@/interfaces/analysis.types";
import { deleteData, getData, patchData, postData } from "@/utils/apiService";
import { createAsyncThunk } from "@reduxjs/toolkit";

/** The server's largest page. */
const MAX_PAGE_SIZE = 500;
/** Pages requested at the same time when a whole range is loaded. */
const PARALLEL_PAGES = 4;

/**
 * EVERY analysis recorded (createdAt) in the range, not just the first page. The dashboard computes its totals
 * from this list, so a partial answer would show wrong numbers: if any page fails, the whole request fails.
 */
export const fetchDashboardAnalysis = createAsyncThunk(
    'analysisSlice/fetchDashboardAnalysis',
    async ({ startDate, endDate }: { startDate: Date; endDate: Date }) => {
        const fetchPage = async (page: number): Promise<{ data: IAnalysis[]; totalPages: number }> => {
            const res: any = await getData({
                endpoint: `/analysis/?startDate=${toQueryDate(startDate)}&endDate=${toQueryDate(endDate)}&page=${page}&size=${MAX_PAGE_SIZE}`,
            });
            // getData reports a failure as { success: false } instead of throwing
            if (!res?.success) throw new Error(res?.message || 'تعذر تحميل البيانات');
            return { data: res.data.data, totalPages: res.data.pagenation.totalPages };
        };

        const first = await fetchPage(1);
        const pages = [first.data];
        for (let next = 2; next <= first.totalPages; next += PARALLEL_PAGES) {
            const count = Math.min(PARALLEL_PAGES, first.totalPages - next + 1);
            const batch = await Promise.all(Array.from({ length: count }, (_, i) => fetchPage(next + i)));
            pages.push(...batch.map((p) => p.data));
        }
        // a post added while the pages load shifts the rest, so the same one can arrive twice
        return Array.from(new Map(pages.flat().map((a) => [a._id, a])).values());
    }
);

// Fetch all Analysis
export const fetchAllAnalysis = createAsyncThunk(
    'analysisSlice/fetchAnalysis',
    async(
        { startDate, endDate, publishStartDate, publishEndDate, matchAnyDate, pagenationQuery }: 
        { startDate?: Date, endDate?: Date, publishStartDate?: Date, publishEndDate?: Date, matchAnyDate?: boolean, pagenationQuery?: { page?: number, size?: number } }
    ) => {
        let query: any = "?"
        if(startDate) query+= `startDate=${toQueryDate(startDate)}`;
        if(endDate) query+= `&endDate=${toQueryDate(endDate)}`;
        if(publishStartDate) query+= `&publishStartDate=${toQueryDate(publishStartDate)}`;
        if(publishEndDate) query+= `&publishEndDate=${toQueryDate(publishEndDate)}`;
        if(matchAnyDate) query+= `&matchAnyDate=true`;
        if(pagenationQuery) query+= `&page=${pagenationQuery.page}`;
        const response = await getData<IAnalysis[]>({
            endpoint: `/analysis/${query}`,
        });
        return response;
    }
);

// Create Analysis 
export const addAnalysis = createAsyncThunk(
    'analysisSlice/addAnalysis',
    async ({ token, data }: { token: string; data: ICreateAnalysisQuery }) => {
        const response = await postData<IAnalysis>({
            endpoint: `/analysis`,
            token,
            data
        });
        return response;
    }
);

// Update Analysis
export const updateAnalysis = createAsyncThunk(
    'analysisSlice/updateAnalysis',
    async ({ token, analysisId, data }: { token: string; analysisId: string; data: Partial<ICreateAnalysisQuery> }) => {
        const response = await patchData<IAnalysis>({
            endpoint: `/analysis/${analysisId}`,
            token,
            data
        });
        return response;
    }
);


// Delete Analysis
export const deleteAnalysis = createAsyncThunk(
    'analysisSlice/deleteAnalysis',
    async ({ token, analysisId }: { token: string; analysisId: string; }) => {
        const response = await deleteData<IAnalysis | null>({
            endpoint: `/analysis/${analysisId}`,
            token
        });
        return response;
    }
);

// Update Group Of Analysis
export const updateGroupOfAnalysis = createAsyncThunk(
    'analysisSlice/updateGroupOfAnalysis',
    async ({ token, groupOfAnalysis }: { token: string;  groupOfAnalysis: { analysisId: string, url: string, platform: PlatformsEnum}[] }) => {
        const response = await patchData<IAnalysis[]>({
            endpoint: `/analysis`,
            token,
            data: { groupOfAnalysis }
        });
        return response;
    }
);

