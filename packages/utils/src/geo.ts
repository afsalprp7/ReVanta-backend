import type { GeoPoint } from "@revanta/types";

/** Rough bounding box for Kerala, used to sanity-check coordinates. */
export const KERALA_BOUNDS = { minLat: 8.0, maxLat: 12.9, minLng: 74.8, maxLng: 77.5 } as const;

export const isValidLatLng = ({ lat, lng }: GeoPoint): boolean =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

export const kmToMeters = (km: number): number => km * 1000;
