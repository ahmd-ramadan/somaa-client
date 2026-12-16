'use client'

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, Loader2, RefreshCw, Youtube } from "lucide-react";
import { getData } from "@/utils/apiService";
import { IYoutubeChannel, IYoutubeLiveStatus } from "@/interfaces/youtubeChannel.types";
import DashboardCard from "./DashboardCard";

/** Re-check which channels are on air this often, for the red dots in the strip. */
const LIVE_REFRESH_MS = 3 * 60_000;

const fetchLive = async (id: string) => {
    const res: any = await getData<IYoutubeLiveStatus>({ endpoint: `/youtube-channel/${id}/live` });
    return res?.success ? (res.data as IYoutubeLiveStatus) : null;
};

/**
 * Player window on top, the channels strip below it.
 * Channels are managed in Settings → YouTube Channels; only active ones show here.
 */
const YoutubeLiveSection = () => {
    const t = useTranslations("DashboardPage.youtube");

    const [channels, setChannels] = useState<IYoutubeChannel[]>([]);
    const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [live, setLive] = useState<Record<string, IYoutubeLiveStatus | null>>({});
    const [checkingId, setCheckingId] = useState<string | null>(null);

    // load the active channels and pick the first one
    useEffect(() => {
        let cancelled = false;
        getData<IYoutubeChannel[]>({ endpoint: `/youtube-channel?active=true` }).then((res: any) => {
            if (cancelled) return;
            if (!res?.success) return setLoadState('failed');
            setChannels(res.data);
            setSelectedId((cur) => cur ?? res.data[0]?._id ?? null);
            setLoadState('ready');
        });
        return () => { cancelled = true; };
    }, []);

    // live dots for the whole strip, refreshed every few minutes (the server caches each answer for a minute).
    // Paused while the tab is hidden, so a tab left open in the background spends no YouTube quota.
    useEffect(() => {
        if (!channels.length) return;
        let timer: ReturnType<typeof setInterval> | undefined;
        let lastRefresh = 0;
        const refreshAll = () => {
            lastRefresh = Date.now();
            channels.forEach((c) =>
                fetchLive(c._id).then((s) => setLive((prev) => ({ ...prev, [c._id]: s }))));
        };
        const stop = () => { clearInterval(timer); timer = undefined; };
        const start = () => {
            if (timer) return;
            // back after a long while: refresh at once; back after a moment: wait for the next tick
            if (Date.now() - lastRefresh >= LIVE_REFRESH_MS) refreshAll();
            timer = setInterval(refreshAll, LIVE_REFRESH_MS);
        };
        const onVisibility = () => (document.hidden ? stop() : start());

        if (!document.hidden) start();
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            stop();
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [channels]);

    const checkSelected = useCallback(async (id: string) => {
        setCheckingId(id);
        const status = await fetchLive(id);
        setLive((prev) => ({ ...prev, [id]: status }));
        setCheckingId((cur) => (cur === id ? null : cur));
    }, []);

    const select = (id: string) => {
        setSelectedId(id);
        // ask again on every click, so a stream that just started is picked up
        checkSelected(id);
    };

    const selected = channels.find((c) => c._id === selectedId);
    const status = selectedId ? live[selectedId] : undefined;
    const isChecking = checkingId === selectedId || (selectedId != null && status === undefined);

    return (
        <DashboardCard
            title={t("title")}
            icon={<Youtube className="h-4 w-4" />}
            meta={status?.isLive && (
                <span className="inline-flex items-center gap-1 font-semibold text-red-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                    {t("live")}
                </span>
            )}
            className="shrink-0 lg:min-h-[210px] lg:shrink"
        >
            {/* container query: the player stays 16:9 of the column width, at most ~a quarter of the screen,
                and on lg+ it gives up height first, so the column fits without scrolling */}
            <div className="flex h-full min-h-0 flex-col gap-2" style={{ containerType: 'inline-size' }}>
                {/* ── Player window ── */}
                <div
                    className="relative min-h-[100px] w-full shrink overflow-hidden rounded-md border border-gray-700/50 bg-black/60"
                    style={{ height: 'clamp(110px, min(56.25cqw, 24vh), 320px)' }}
                >
                    {loadState === 'loading' && <Centered><Loader2 className="h-5 w-5 animate-spin text-gray-400" /></Centered>}
                    {loadState === 'failed' && <Centered><span className="text-xs text-gray-400">{t("loadFailed")}</span></Centered>}
                    {loadState === 'ready' && !channels.length && (
                        <Centered><span className="px-4 text-center text-xs text-gray-400">{t("noChannels")}</span></Centered>
                    )}

                    {selected && isChecking && !status?.isLive && (
                        <Centered>
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                            <span className="text-xs text-gray-400">{t("checking")}</span>
                        </Centered>
                    )}

                    {selected && status?.isLive && status.videoId && (
                        <iframe
                            key={status.videoId}
                            className="absolute inset-0 h-full w-full"
                            src={`https://www.youtube-nocookie.com/embed/${status.videoId}?autoplay=1&mute=1&rel=0&playsinline=1`}
                            title={status.title || selected.name}
                            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                            allowFullScreen
                            referrerPolicy="strict-origin-when-cross-origin"
                        />
                    )}

                    {selected && !isChecking && !status?.isLive && (
                        <Centered>
                            {selected.avatar && <img src={selected.avatar} alt="" className="h-10 w-10 rounded-full opacity-80" />}
                            <span className="text-xs text-gray-300">{t("notLive")}</span>
                            <div className="flex items-center gap-3 text-[11px]">
                                <button onClick={() => checkSelected(selected._id)} className="inline-flex items-center gap-1 text-secondary hover:underline">
                                    <RefreshCw className="h-3 w-3" />
                                    {t("retry")}
                                </button>
                                <a href={selected.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-gray-400 hover:text-white">
                                    <ExternalLink className="h-3 w-3" />
                                    {t("openChannel")}
                                </a>
                            </div>
                        </Centered>
                    )}
                </div>

                {/* ── Channels strip ── */}
                {channels.length > 0 && (
                    <div className="custom-scrollbar flex shrink-0 gap-2 overflow-x-auto pb-1">
                        {channels.map((c) => {
                            const isSelected = c._id === selectedId;
                            const isLive = live[c._id]?.isLive;
                            return (
                                <button
                                    key={c._id}
                                    onClick={() => select(c._id)}
                                    title={c.name}
                                    className={`flex w-9 shrink-0 flex-col items-center gap-1 rounded-md p-1 transition ${isSelected ? 'bg-white/10' : 'hover:bg-white/5'}`}
                                >
                                    <span className={`relative rounded-full p-[2px] ${isSelected ? 'ring-2 ring-secondary' : isLive ? 'ring-2 ring-red-500' : 'ring-1 ring-gray-600'}`}>
                                        {c.avatar
                                            ? <img src={c.avatar} alt="" className="h-6 w-6 rounded-full object-cover" />
                                            : <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-800"><Youtube className="h-4 w-4 text-red-500" /></span>}
                                        {isLive && (
                                            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-red-600 px-1 text-[8px] font-bold leading-3 text-white">
                                                {t("live")}
                                            </span>
                                        )}
                                    </span>
                                    {/* <span className={`w-full truncate text-center text-[8px] ${isSelected ? 'text-white' : 'text-gray-400'}`}>{c.name}</span> */}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </DashboardCard>
    );
};

const Centered = ({ children }: { children: React.ReactNode }) => (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">{children}</div>
);

export default YoutubeLiveSection;
