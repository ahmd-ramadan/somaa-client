export interface IYoutubeChannel {
    _id: string;
    name: string;
    channelId: string;
    url: string;
    avatar?: string;
    order: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface IYoutubeLiveStatus {
    channelId: string;
    isLive: boolean;
    videoId: string | null;
    title: string | null;
    checkedAt: string;
}
