/** The 14 districts of Kerala (saved in the database exactly like this). */
export const KERALA_DISTRICTS = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
] as const;

export type KeralaDistrict = (typeof KERALA_DISTRICTS)[number];

/**
 * A box around Kerala on the map (with a little extra at the edges).
 * A location outside this box is surely a mistake.
 */
export const KERALA_MAP_BOX = {
  minLat: 8.0,
  maxLat: 13.0,
  minLng: 74.7,
  maxLng: 77.6,
} as const;
