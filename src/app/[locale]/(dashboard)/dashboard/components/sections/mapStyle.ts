/** dark = the default map; satellite = natural imagery. */
export type MapStyleName = "dark" | "satellite";

const STORAGE_KEY = "dashboard-map-style";

/** The viewer's last choice on this browser; the dark map when there is none. */
export const readMapStyle = (): MapStyleName => {
    try {
        return localStorage.getItem(STORAGE_KEY) === "satellite" ? "satellite" : "dark";
    } catch {
        return "dark"; // server render, or storage blocked
    }
};

export const saveMapStyle = (style: MapStyleName) => {
    try {
        localStorage.setItem(STORAGE_KEY, style);
    } catch { /* storage blocked: the choice just lasts until reload */ }
};

/** Card background opacity: bright imagery needs darker cards for the small text to stay readable. */
export const CARD_ALPHA: Record<MapStyleName, number> = { dark: 0.55, satellite: 0.75 };
