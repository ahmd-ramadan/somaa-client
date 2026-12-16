'use client';

import { RefObject, useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AnalysisClassifyEnum, IAnalysis } from '@/interfaces/analysis.types';
import Link from 'next/link';
import { BarChart, EyeIcon, Heart, Link2, LinkIcon, MessageCircle, Share2, Users, X } from 'lucide-react';
import { formatDistanceToNow } from './utils';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { getPlatformIcon } from '../../../social-media/components/AllAnalysisTable/components/TableRow';
import { PlatformsEnum } from '@/interfaces/analysis.types';
import type { MapStyleName } from './mapStyle';
import XIcon from '@/components/icons/SocialMedia/X';
import FacebookIcon from '@/components/icons/SocialMedia/Facebook';
import YoutubeIcon from '@/components/icons/SocialMedia/Youtube';
import InstagramIcon from '@/components/icons/SocialMedia/Instagram';
import TikTokIcon from '@/components/icons/SocialMedia/TikTok';
import LinkedInIcon from '@/components/icons/SocialMedia/LinkedIn';

export interface MapLocation {
    lat: number;
    lng: number;
}

interface MapComponentProps {
    center: [number, number];
    analyses: IAnalysis[];
    /** Empty element in the layout where Saudi Arabia should sit on the background globe. */
    focusRef?: RefObject<HTMLElement>;
    mapStyle: MapStyleName;
}

const MAP_STYLES: Record<MapStyleName, string> = {
    dark: "https://api.maptiler.com/maps/streets-v2-dark/style.json?key=jjuqtnTn5UotbKbLcuyo",
    /** satellite imagery (real desert, sea and land colours) with borders and place names on top */
    satellite: "https://api.maptiler.com/maps/hybrid-v4/style.json?key=jjuqtnTn5UotbKbLcuyo",
};

const SAUDI_BOUNDS: [[number, number], [number, number]] = [
    [34.4957, 16.3795], // جنوب غرب السعودية
    [55.6667, 28.5], // شمال شرق السعودية (adjusted to exclude Israel)
];

/** Arabic needs MapLibre's RTL plugin to join letters and lay them out right-to-left. Served from /public. */
const RTL_PLUGIN_URL = '/mapbox-gl-rtl-text.js';
const ensureRtlPlugin = () => {
    if (maplibregl.getRTLTextPluginStatus() !== 'unavailable') return;
    maplibregl.setRTLTextPlugin(RTL_PLUGIN_URL, false).catch(() => { /* labels fall back to unshaped text */ });
};

/** Point every text label at the name in the given language, falling back to the default name. */
const setLabelLanguage = (map: maplibregl.Map, lang: string) => {
    const field = ['coalesce', ['get', `name:${lang}`], ['get', `name_${lang}`], ['get', 'name']];
    for (const layer of map.getStyle()?.layers ?? []) {
        if (layer.type !== 'symbol' || !map.getLayoutProperty(layer.id, 'text-field')) continue;
        try {
            map.setLayoutProperty(layer.id, 'text-field', field as any);
        } catch { /* layer does not accept a data expression */ }
    }
};

const MapComponent = ({ center, analyses, focusRef, mapStyle }: MapComponentProps) => {
    const t = useTranslations("DashboardPage")
    const locale = useLocale()

    const mapContainer = useRef<HTMLDivElement>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    /** the style the map is showing, so the switch effect skips the one it was created with */
    const shownStyle = useRef<MapStyleName>(mapStyle);
    const [selectedAnalysis, setSelectedAnalysis] = useState<IAnalysis | null>(null);
    const markerRefs = useRef<maplibregl.Marker[]>([]);
    const [imageError, setImageError] = useState<Map<string, boolean>>(new Map());

    useEffect(() => {
        if (!mapContainer.current) return;
        if (mapRef.current) return;

        ensureRtlPlugin();
        const map = new maplibregl.Map({
            container: mapContainer.current,
            style: MAP_STYLES[mapStyle],
            center: [center[1], center[0]],
            zoom: 1.3, // start on the whole globe, then fly into Saudi Arabia
            attributionControl: false,
        });
        mapRef.current = map;
        shownStyle.current = mapStyle;
        // the map/imagery credit is required by the provider; placeCredit keeps it out from under the cards
        map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
        const placeCredit = (right: number, bottom: number) => {
            const corner = mapContainer.current?.querySelector<HTMLElement>('.maplibregl-ctrl-bottom-right');
            if (corner) Object.assign(corner.style, { right: `${right}px`, bottom: `${bottom}px` });
        };

        /** Fit Saudi Arabia inside the focus slot (the gap left for it in the layout). */
        const fitToSlot = (duration: number) => {
            const box = mapContainer.current?.getBoundingClientRect();
            const slot = focusRef?.current?.getBoundingClientRect();
            let padding: number | { top: number; bottom: number; left: number; right: number } = 40;
            if (box && slot && slot.width > 80 && slot.height > 80) {
                const gap = 12;
                padding = {
                    top: Math.max(0, slot.top - box.top) + gap,
                    bottom: Math.max(0, box.bottom - slot.bottom) + gap,
                    left: Math.max(0, slot.left - box.left) + gap,
                    right: Math.max(0, box.right - slot.right) + gap,
                };
                placeCredit(padding.right - gap, padding.bottom - gap);
            }
            try {
                map.fitBounds(SAUDI_BOUNDS, { padding, duration });
            } catch {
                map.fitBounds(SAUDI_BOUNDS, { padding: 20, duration });
            }
        };

        map.on('style.load', () => {
            map.setProjection({ type: 'globe' });
            setLabelLanguage(map, 'ar');
            try {
                map.setSky({ 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] } as any);
            } catch { /* atmosphere is optional */ }
        });
        map.once('load', () => setTimeout(() => fitToSlot(3500), 400));

        // keep Saudi in its slot when the layout changes size
        let resizeTimer: ReturnType<typeof setTimeout> | undefined;
        const observer = new ResizeObserver(() => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                map.resize();
                if (map.loaded()) fitToSlot(600);
            }, 200);
        });
        observer.observe(mapContainer.current);
        if (focusRef?.current) observer.observe(focusRef.current);

        return () => {
            clearTimeout(resizeTimer);
            observer.disconnect();
            map.remove();
            mapRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switch style in place: camera and markers stay. diff:false makes 'style.load' fire again,
    // which re-applies the globe, the Arabic labels and the atmosphere.
    useEffect(() => {
        if (!mapRef.current || shownStyle.current === mapStyle) return;
        shownStyle.current = mapStyle;
        mapRef.current.setStyle(MAP_STYLES[mapStyle], { diff: false });
    }, [mapStyle]);

    useEffect(() => {
        if (!mapRef.current) return;
        // Remove old markers
        markerRefs.current.forEach(marker => marker.remove());
        markerRefs.current = [];

        analyses.forEach((analysis, idx) => {
            if (!analysis.location || typeof analysis.location.lat !== 'number' || typeof analysis.location.lng !== 'number') return;

            // Create a custom marker container
            const el = document.createElement('div');
            el.style.width = '40px';
            el.style.height = '40px';
            el.style.borderRadius = '50%';
            el.style.overflow = 'hidden';
            el.style.border = '2px solid #fff';
            el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';
            el.style.background = '#222';
            el.style.display = 'flex';
            el.style.alignItems = 'center';
            el.style.justifyContent = 'center';
            el.style.cursor = 'pointer';

            // Create the marker content
            const createMarkerContent = () => {
                if (analysis?.publisher?.avatar) {
                    const img = document.createElement('img');
                    img.src = analysis.publisher.avatar;
                    img.alt = analysis.publisher.name || 'Publisher avatar';
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '50%';

                    // Handle image load error
                    img.onerror = () => {
                        el.innerHTML = '';
                        createPlatformIcon();
                    };

                    return img;
                } else {
                    return createPlatformIcon();
                }
            };

            // Create platform icon fallback
            const createPlatformIcon = () => {
                const iconContainer = document.createElement('div');
                iconContainer.style.width = '24px';
                iconContainer.style.height = '24px';
                iconContainer.style.display = 'flex';
                iconContainer.style.alignItems = 'center';
                iconContainer.style.justifyContent = 'center';
                iconContainer.style.color = '#3b82f6'; // text-primary color

                // Create SVG icon based on platform
                const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                svg.setAttribute('width', '24');
                svg.setAttribute('height', '24');
                svg.setAttribute('viewBox', '0 0 24 24');
                svg.setAttribute('fill', 'currentColor');

                const getPlatformSVG = () => {
                    switch (analysis.platform) {
                        case PlatformsEnum.X:
                            return <XIcon className='w-8 h-8 text-secondary' />
                        case PlatformsEnum.FACEBOOK:
                            return <FacebookIcon className='w-8 h-8 text-secondary' />
                        case PlatformsEnum.YOUTUBE:
                            return <YoutubeIcon className='w-8 h-8 text-secondary' />
                        case PlatformsEnum.INSTAGRAM:
                            return <InstagramIcon className='w-8 h-8 text-secondary' />
                        case PlatformsEnum.TIKTOK:
                            return <TikTokIcon className='w-8 h-8 text-secondary' />
                        case PlatformsEnum.LINKEDIN:
                            return <LinkedInIcon className='w-8 h-8 text-secondary' />
                    };
                }

                svg.innerHTML = getPlatformSVG() as any;
                iconContainer.appendChild(svg);
                return iconContainer;
            };

            // Add the marker content
            const markerContent = createMarkerContent();
            el.appendChild(markerContent);

            // Add click handler
            el.onclick = () => setSelectedAnalysis(analysis);

            // Create and add marker to map
            const marker = new maplibregl.Marker({ element: el })
                .setLngLat([analysis.location.lng, analysis.location.lat])
                .addTo(mapRef.current!);

            markerRefs.current.push(marker);
        });
    }, [analyses]);

    return (
        <div className="absolute inset-0 overflow-hidden">
            <div ref={mapContainer} className="absolute inset-0 h-full w-full" />
            {selectedAnalysis && (
                <motion.div
                    className="absolute left-1/2 top-1/2 z-30 min-w-[250px] max-w-[90vw] rounded-lg bg-white/90 p-4 shadow-lg"
                    initial={{ x: "-50%", y: "-50%", scale: 0.95, opacity: 0 }}
                    animate={{ x: "-50%", y: "-50%", scale: 1, opacity: 1 }}
                    transition={{ delay: 1 * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                >
                    <div className="flex flex-col gap-1">
                        <div className="flex justify-between">
                            {/* UserInfo */}
                            <div className="flex gap-1">
                                <Link
                                    href={selectedAnalysis.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {selectedAnalysis?.publisher?.avatar && !imageError.has(selectedAnalysis._id) ? (
                                        <img
                                            src={selectedAnalysis.publisher.avatar}
                                            onError={() => setImageError(prev => new Map(prev).set(selectedAnalysis._id, true))}
                                            alt="Publisher avatar"
                                            className="h-10 w-10 rounded-md cursor-pointer transition-transform duration-200 group-hover:scale-105 text-xs"
                                        />
                                    ) : (
                                        <div className='bg-gray-100 w-10 h-10 flex items-center justify-center rounded-md'>
                                            {getPlatformIcon(selectedAnalysis.platform)}
                                        </div>
                                    )
                                    }
                                </Link>
                                <div className="flex flex-col justify-start items-start gap-1 mb-1">
                                    <span className="text-xs font-medium text-gray-800">
                                        {selectedAnalysis.publisher?.name || 'Unknown Publisher'}
                                    </span>
                                    <div className="flex gap-2">
                                        <div className="flex items-center gap-1">
                                            <Users className="w-3 h-3 text-blue-500" />
                                            <span className="text-xs font-medium text-gray-800">{selectedAnalysis?.publisher?.followers?.toLocaleString() || 0}</span>
                                        </div>
                                        <span className="text-xs text-gray-800">
                                            {formatDistanceToNow({ locale, date: selectedAnalysis.publishDate as string || selectedAnalysis.createdAt })}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Classification Badge */}
                            <div className={`h-fit w-fit p-1 rounded-md text-xs ${selectedAnalysis.classify === AnalysisClassifyEnum.POSITIVE
                                ? 'bg-green-500/20 text-green-400'
                                : selectedAnalysis.classify === AnalysisClassifyEnum.NEUTRAL
                                    ? 'bg-gray-500/20 text-gray-600'
                                    : 'bg-red-500/20 text-red-400'
                                }`}>
                                {t(selectedAnalysis.classify)}
                            </div>
                        </div>

                        {/* Content */}
                        <div className="">
                            <p className="text-xs text-gray-800 my-2 px-2 line-clamp-2">
                                {selectedAnalysis.content?.body || selectedAnalysis.subAnalysisData?.body || 'No content available'}
                            </p>

                            {/* Statistics */}
                            <div className="flex items-center justify-around text-xs text-gray-800">
                                <div className="flex items-center gap-1">
                                    <EyeIcon className="w-3 h-3 text-blue-500" />
                                    {selectedAnalysis.statistics?.views.toLocaleString() || 0}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Share2 className="w-3 h-3 text-blue-500" />
                                    {selectedAnalysis.statistics?.shares.toLocaleString() || 0}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Heart className="w-3 h-3 text-blue-500" />
                                    {selectedAnalysis.statistics?.reactions.toLocaleString() || 0}
                                </div>
                                <div className="flex items-center gap-1">
                                    <MessageCircle className="w-3 h-3 text-blue-500" />
                                    {selectedAnalysis.statistics?.comments.toLocaleString() || 0}
                                </div>
                                <div className="flex items-center gap-1">
                                    <BarChart className="w-3 h-3 text-blue-500" />
                                    {selectedAnalysis.statistics?.appearance.toLocaleString() || 0}
                                </div>
                            </div>
                        </div>

                        <div className="mt-2 flex justify-start gap-1 items-center text-xs">
                            <button className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 flex items-center gap-1" onClick={() => setSelectedAnalysis(null)}>
                                <X className='w-4 h-4' />
                                {t("cancelBtn")}
                            </button>
                            <Link
                                href={selectedAnalysis.url}
                                className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1"
                                target="_blank"
                            >
                                <LinkIcon className='w-4 h-4' />
                                {t("showBtn")}
                            </Link>
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    );
};

export default MapComponent;