'use client'

import { IAnalysis } from "@/interfaces/analysis.types"
import dynamic from 'next/dynamic';
import { RefObject, useEffect, useMemo, useState } from "react";
import type { MapStyleName } from "./mapStyle";

interface IMapSectionProps {
    allAnalysis: IAnalysis[]
    /** Empty element in the layout where Saudi Arabia should sit on the globe. */
    focusRef?: RefObject<HTMLElement>
    mapStyle: MapStyleName
}

// Dynamically import the map component with no SSR
const MapWithNoSSR = dynamic(
    () => import('./MapComponent').then((mod) => mod.default),
    { ssr: false, loading: () => null }
);

const SAUDI_CENTER: [number, number] = [23.8859, 45.0792];

/** The globe that fills the whole dashboard background, with the monitoring markers on it. */
const MapSection = ({ allAnalysis, focusRef, mapStyle }: IMapSectionProps) => {
    const [isMounted, setIsMounted] = useState(false);
    const located = useMemo(() => allAnalysis
        .filter(a => a.location && typeof a.location.lat === 'number' && typeof a.location.lng === 'number')
    , [allAnalysis]);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    return (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#13233a_0%,#070b14_70%)]">
            {isMounted && (
                <MapWithNoSSR
                    center={SAUDI_CENTER}
                    analyses={located}
                    focusRef={focusRef}
                    mapStyle={mapStyle}
                    key="dashboard-map"
                />
            )}
        </div>
    )
}

export default MapSection
