export interface DistrictPreset {
  state: string;
  district: string;
  lat: number;
  lon: number;
}

/**
 * Approximate district HQ coordinates (city centroids) for key Indian farming regions.
 * Used only as manual fallback when farmer declines GPS permission.
 */
export const DISTRICT_PRESETS: DistrictPreset[] = [
  { state: 'Maharashtra', district: 'Pune', lat: 18.52, lon: 73.86 },
  { state: 'Maharashtra', district: 'Nashik', lat: 19.99, lon: 73.79 },
  { state: 'Maharashtra', district: 'Ahmednagar (Ahilyanagar)', lat: 19.09, lon: 74.74 },
  { state: 'Maharashtra', district: 'Nagpur', lat: 21.15, lon: 79.09 },
  { state: 'Maharashtra', district: 'Amravati', lat: 20.93, lon: 77.75 },
  { state: 'Maharashtra', district: 'Akola', lat: 20.71, lon: 77.0 },
  { state: 'Maharashtra', district: 'Latur', lat: 18.4, lon: 76.56 },
  { state: 'Maharashtra', district: 'Chhatrapati Sambhajinagar', lat: 19.88, lon: 75.34 },
  { state: 'Maharashtra', district: 'Kolhapur', lat: 16.7, lon: 74.24 },
  { state: 'Maharashtra', district: 'Solapur', lat: 17.66, lon: 75.91 },
  { state: 'Maharashtra', district: 'Jalgaon', lat: 21.0, lon: 75.56 },
  { state: 'Maharashtra', district: 'Wardha', lat: 20.75, lon: 78.6 },
  { state: 'Madhya Pradesh', district: 'Indore', lat: 22.72, lon: 75.86 },
  { state: 'Madhya Pradesh', district: 'Ujjain', lat: 23.18, lon: 75.78 },
  { state: 'Gujarat', district: 'Rajkot', lat: 22.3, lon: 70.8 },
  { state: 'Punjab', district: 'Ludhiana', lat: 30.9, lon: 75.86 },
  { state: 'Uttar Pradesh', district: 'Varanasi', lat: 25.32, lon: 82.97 },
  { state: 'Rajasthan', district: 'Jaipur', lat: 26.91, lon: 75.79 },
  { state: 'Karnataka', district: 'Belagavi', lat: 15.85, lon: 74.5 },
  { state: 'Telangana', district: 'Warangal', lat: 17.97, lon: 79.59 },
  { state: 'Bihar', district: 'Patna', lat: 25.59, lon: 85.14 },
  { state: 'West Bengal', district: 'Bardhaman', lat: 23.23, lon: 87.86 },
  { state: 'Tamil Nadu', district: 'Coimbatore', lat: 11.02, lon: 76.96 },
];

export const STATES = Array.from(new Set(DISTRICT_PRESETS.map((d) => d.state)));
