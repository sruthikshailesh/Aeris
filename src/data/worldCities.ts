import type { CityLocation } from '../types/weather';

export type WorldRegion =
  | 'Americas'
  | 'Europe'
  | 'Africa'
  | 'Middle East'
  | 'Asia'
  | 'Oceania';

export interface WorldCity extends CityLocation {
  region: WorldRegion;
}

export const WORLD_REGIONS: Array<'All' | WorldRegion> = [
  'All',
  'Americas',
  'Europe',
  'Africa',
  'Middle East',
  'Asia',
  'Oceania',
];

/**
 * Curated global network of 64 major cities spanning every inhabited continent.
 * Used for the live World Weather Board, Explorer global markers, and 3D Globe.
 */
export const WORLD_CITIES: WorldCity[] = [
  // Americas
  { id: '40.7128,-74.0060', name: 'New York', admin1: 'New York', country: 'United States', countryCode: 'US', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York', region: 'Americas' },
  { id: '34.0522,-118.2437', name: 'Los Angeles', admin1: 'California', country: 'United States', countryCode: 'US', latitude: 34.0522, longitude: -118.2437, timezone: 'America/Los_Angeles', region: 'Americas' },
  { id: '41.8781,-87.6298', name: 'Chicago', admin1: 'Illinois', country: 'United States', countryCode: 'US', latitude: 41.8781, longitude: -87.6298, timezone: 'America/Chicago', region: 'Americas' },
  { id: '25.7617,-80.1918', name: 'Miami', admin1: 'Florida', country: 'United States', countryCode: 'US', latitude: 25.7617, longitude: -80.1918, timezone: 'America/New_York', region: 'Americas' },
  { id: '47.6062,-122.3321', name: 'Seattle', admin1: 'Washington', country: 'United States', countryCode: 'US', latitude: 47.6062, longitude: -122.3321, timezone: 'America/Los_Angeles', region: 'Americas' },
  { id: '61.2181,-149.9003', name: 'Anchorage', admin1: 'Alaska', country: 'United States', countryCode: 'US', latitude: 61.2181, longitude: -149.9003, timezone: 'America/Anchorage', region: 'Americas' },
  { id: '43.6532,-79.3832', name: 'Toronto', admin1: 'Ontario', country: 'Canada', countryCode: 'CA', latitude: 43.6532, longitude: -79.3832, timezone: 'America/Toronto', region: 'Americas' },
  { id: '49.2827,-123.1207', name: 'Vancouver', admin1: 'British Columbia', country: 'Canada', countryCode: 'CA', latitude: 49.2827, longitude: -123.1207, timezone: 'America/Vancouver', region: 'Americas' },
  { id: '19.4326,-99.1332', name: 'Mexico City', admin1: 'CDMX', country: 'Mexico', countryCode: 'MX', latitude: 19.4326, longitude: -99.1332, timezone: 'America/Mexico_City', region: 'Americas' },
  { id: '-23.5505,-46.6333', name: 'São Paulo', admin1: 'São Paulo', country: 'Brazil', countryCode: 'BR', latitude: -23.5505, longitude: -46.6333, timezone: 'America/Sao_Paulo', region: 'Americas' },
  { id: '-22.9068,-43.1729', name: 'Rio de Janeiro', admin1: 'Rio de Janeiro', country: 'Brazil', countryCode: 'BR', latitude: -22.9068, longitude: -43.1729, timezone: 'America/Sao_Paulo', region: 'Americas' },
  { id: '-34.6037,-58.3816', name: 'Buenos Aires', admin1: 'Buenos Aires', country: 'Argentina', countryCode: 'AR', latitude: -34.6037, longitude: -58.3816, timezone: 'America/Argentina/Buenos_Aires', region: 'Americas' },
  { id: '4.7110,-74.0721', name: 'Bogotá', admin1: 'Cundinamarca', country: 'Colombia', countryCode: 'CO', latitude: 4.711, longitude: -74.0721, timezone: 'America/Bogota', region: 'Americas' },
  { id: '-12.0464,-77.0428', name: 'Lima', admin1: 'Lima', country: 'Peru', countryCode: 'PE', latitude: -12.0464, longitude: -77.0428, timezone: 'America/Lima', region: 'Americas' },
  { id: '-33.4489,-70.6693', name: 'Santiago', admin1: 'Santiago', country: 'Chile', countryCode: 'CL', latitude: -33.4489, longitude: -70.6693, timezone: 'America/Santiago', region: 'Americas' },

  // Europe
  { id: '51.5074,-0.1278', name: 'London', admin1: 'England', country: 'United Kingdom', countryCode: 'GB', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London', region: 'Europe' },
  { id: '48.8566,2.3522', name: 'Paris', admin1: 'Île-de-France', country: 'France', countryCode: 'FR', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris', region: 'Europe' },
  { id: '52.5200,13.4050', name: 'Berlin', admin1: 'Berlin', country: 'Germany', countryCode: 'DE', latitude: 52.52, longitude: 13.405, timezone: 'Europe/Berlin', region: 'Europe' },
  { id: '40.4168,-3.7038', name: 'Madrid', admin1: 'Madrid', country: 'Spain', countryCode: 'ES', latitude: 40.4168, longitude: -3.7038, timezone: 'Europe/Madrid', region: 'Europe' },
  { id: '41.9028,12.4964', name: 'Rome', admin1: 'Lazio', country: 'Italy', countryCode: 'IT', latitude: 41.9028, longitude: 12.4964, timezone: 'Europe/Rome', region: 'Europe' },
  { id: '52.3676,4.9041', name: 'Amsterdam', admin1: 'North Holland', country: 'Netherlands', countryCode: 'NL', latitude: 52.3676, longitude: 4.9041, timezone: 'Europe/Amsterdam', region: 'Europe' },
  { id: '47.3769,8.5417', name: 'Zurich', admin1: 'Zurich', country: 'Switzerland', countryCode: 'CH', latitude: 47.3769, longitude: 8.5417, timezone: 'Europe/Zurich', region: 'Europe' },
  { id: '59.3293,18.0686', name: 'Stockholm', admin1: 'Stockholm', country: 'Sweden', countryCode: 'SE', latitude: 59.3293, longitude: 18.0686, timezone: 'Europe/Stockholm', region: 'Europe' },
  { id: '64.1466,-21.9426', name: 'Reykjavik', admin1: 'Capital Region', country: 'Iceland', countryCode: 'IS', latitude: 64.1466, longitude: -21.9426, timezone: 'Atlantic/Reykjavik', region: 'Europe' },
  { id: '38.7223,-9.1393', name: 'Lisbon', admin1: 'Lisbon', country: 'Portugal', countryCode: 'PT', latitude: 38.7223, longitude: -9.1393, timezone: 'Europe/Lisbon', region: 'Europe' },
  { id: '48.2082,16.3738', name: 'Vienna', admin1: 'Vienna', country: 'Austria', countryCode: 'AT', latitude: 48.2082, longitude: 16.3738, timezone: 'Europe/Vienna', region: 'Europe' },
  { id: '52.2297,21.0122', name: 'Warsaw', admin1: 'Masovia', country: 'Poland', countryCode: 'PL', latitude: 52.2297, longitude: 21.0122, timezone: 'Europe/Warsaw', region: 'Europe' },
  { id: '37.9838,23.7275', name: 'Athens', admin1: 'Attica', country: 'Greece', countryCode: 'GR', latitude: 37.9838, longitude: 23.7275, timezone: 'Europe/Athens', region: 'Europe' },
  { id: '41.0082,28.9784', name: 'Istanbul', admin1: 'Istanbul', country: 'Turkey', countryCode: 'TR', latitude: 41.0082, longitude: 28.9784, timezone: 'Europe/Istanbul', region: 'Europe' },
  { id: '55.7558,37.6173', name: 'Moscow', admin1: 'Moscow', country: 'Russia', countryCode: 'RU', latitude: 55.7558, longitude: 37.6173, timezone: 'Europe/Moscow', region: 'Europe' },

  // Africa
  { id: '30.0444,31.2357', name: 'Cairo', admin1: 'Cairo', country: 'Egypt', countryCode: 'EG', latitude: 30.0444, longitude: 31.2357, timezone: 'Africa/Cairo', region: 'Africa' },
  { id: '33.5731,-7.5898', name: 'Casablanca', admin1: 'Casablanca-Settat', country: 'Morocco', countryCode: 'MA', latitude: 33.5731, longitude: -7.5898, timezone: 'Africa/Casablanca', region: 'Africa' },
  { id: '6.5244,3.3792', name: 'Lagos', admin1: 'Lagos', country: 'Nigeria', countryCode: 'NG', latitude: 6.5244, longitude: 3.3792, timezone: 'Africa/Lagos', region: 'Africa' },
  { id: '-1.2921,36.8219', name: 'Nairobi', admin1: 'Nairobi', country: 'Kenya', countryCode: 'KE', latitude: -1.2921, longitude: 36.8219, timezone: 'Africa/Nairobi', region: 'Africa' },
  { id: '9.0320,38.7469', name: 'Addis Ababa', admin1: 'Addis Ababa', country: 'Ethiopia', countryCode: 'ET', latitude: 9.032, longitude: 38.7469, timezone: 'Africa/Addis_Ababa', region: 'Africa' },
  { id: '-26.2041,28.0473', name: 'Johannesburg', admin1: 'Gauteng', country: 'South Africa', countryCode: 'ZA', latitude: -26.2041, longitude: 28.0473, timezone: 'Africa/Johannesburg', region: 'Africa' },
  { id: '-33.9249,18.4241', name: 'Cape Town', admin1: 'Western Cape', country: 'South Africa', countryCode: 'ZA', latitude: -33.9249, longitude: 18.4241, timezone: 'Africa/Johannesburg', region: 'Africa' },

  // Middle East
  { id: '25.2048,55.2708', name: 'Dubai', admin1: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai', region: 'Middle East' },
  { id: '24.7136,46.6753', name: 'Riyadh', admin1: 'Riyadh', country: 'Saudi Arabia', countryCode: 'SA', latitude: 24.7136, longitude: 46.6753, timezone: 'Asia/Riyadh', region: 'Middle East' },
  { id: '25.2854,51.5310', name: 'Doha', admin1: 'Doha', country: 'Qatar', countryCode: 'QA', latitude: 25.2854, longitude: 51.531, timezone: 'Asia/Qatar', region: 'Middle East' },
  { id: '32.0853,34.7818', name: 'Tel Aviv', admin1: 'Tel Aviv', country: 'Israel', countryCode: 'IL', latitude: 32.0853, longitude: 34.7818, timezone: 'Asia/Jerusalem', region: 'Middle East' },

  // Asia
  { id: '28.6139,77.2090', name: 'New Delhi', admin1: 'Delhi', country: 'India', countryCode: 'IN', latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata', region: 'Asia' },
  { id: '19.0760,72.8777', name: 'Mumbai', admin1: 'Maharashtra', country: 'India', countryCode: 'IN', latitude: 19.076, longitude: 72.8777, timezone: 'Asia/Kolkata', region: 'Asia' },
  { id: '12.9716,77.5946', name: 'Bengaluru', admin1: 'Karnataka', country: 'India', countryCode: 'IN', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata', region: 'Asia' },
  { id: '13.0827,80.2707', name: 'Chennai', admin1: 'Tamil Nadu', country: 'India', countryCode: 'IN', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata', region: 'Asia' },
  { id: '22.5726,88.3639', name: 'Kolkata', admin1: 'West Bengal', country: 'India', countryCode: 'IN', latitude: 22.5726, longitude: 88.3639, timezone: 'Asia/Kolkata', region: 'Asia' },
  { id: '17.3850,78.4867', name: 'Hyderabad', admin1: 'Telangana', country: 'India', countryCode: 'IN', latitude: 17.385, longitude: 78.4867, timezone: 'Asia/Kolkata', region: 'Asia' },
  { id: '24.8607,67.0011', name: 'Karachi', admin1: 'Sindh', country: 'Pakistan', countryCode: 'PK', latitude: 24.8607, longitude: 67.0011, timezone: 'Asia/Karachi', region: 'Asia' },
  { id: '23.8103,90.4125', name: 'Dhaka', admin1: 'Dhaka', country: 'Bangladesh', countryCode: 'BD', latitude: 23.8103, longitude: 90.4125, timezone: 'Asia/Dhaka', region: 'Asia' },
  { id: '27.7172,85.3240', name: 'Kathmandu', admin1: 'Bagmati', country: 'Nepal', countryCode: 'NP', latitude: 27.7172, longitude: 85.324, timezone: 'Asia/Kathmandu', region: 'Asia' },
  { id: '39.9042,116.4074', name: 'Beijing', admin1: 'Beijing', country: 'China', countryCode: 'CN', latitude: 39.9042, longitude: 116.4074, timezone: 'Asia/Shanghai', region: 'Asia' },
  { id: '31.2304,121.4737', name: 'Shanghai', admin1: 'Shanghai', country: 'China', countryCode: 'CN', latitude: 31.2304, longitude: 121.4737, timezone: 'Asia/Shanghai', region: 'Asia' },
  { id: '22.3193,114.1694', name: 'Hong Kong', admin1: 'Hong Kong', country: 'China', countryCode: 'HK', latitude: 22.3193, longitude: 114.1694, timezone: 'Asia/Hong_Kong', region: 'Asia' },
  { id: '35.6762,139.6503', name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', countryCode: 'JP', latitude: 35.6762, longitude: 139.6503, timezone: 'Asia/Tokyo', region: 'Asia' },
  { id: '37.5665,126.9780', name: 'Seoul', admin1: 'Seoul', country: 'South Korea', countryCode: 'KR', latitude: 37.5665, longitude: 126.978, timezone: 'Asia/Seoul', region: 'Asia' },
  { id: '13.7563,100.5018', name: 'Bangkok', admin1: 'Bangkok', country: 'Thailand', countryCode: 'TH', latitude: 13.7563, longitude: 100.5018, timezone: 'Asia/Bangkok', region: 'Asia' },
  { id: '1.3521,103.8198', name: 'Singapore', admin1: 'Central', country: 'Singapore', countryCode: 'SG', latitude: 1.3521, longitude: 103.8198, timezone: 'Asia/Singapore', region: 'Asia' },
  { id: '3.1390,101.6869', name: 'Kuala Lumpur', admin1: 'Federal Territory', country: 'Malaysia', countryCode: 'MY', latitude: 3.139, longitude: 101.6869, timezone: 'Asia/Kuala_Lumpur', region: 'Asia' },
  { id: '-6.2088,106.8456', name: 'Jakarta', admin1: 'Jakarta', country: 'Indonesia', countryCode: 'ID', latitude: -6.2088, longitude: 106.8456, timezone: 'Asia/Jakarta', region: 'Asia' },
  { id: '14.5995,120.9842', name: 'Manila', admin1: 'Metro Manila', country: 'Philippines', countryCode: 'PH', latitude: 14.5995, longitude: 120.9842, timezone: 'Asia/Manila', region: 'Asia' },

  // Oceania
  { id: '-33.8688,151.2093', name: 'Sydney', admin1: 'New South Wales', country: 'Australia', countryCode: 'AU', latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney', region: 'Oceania' },
  { id: '-37.8136,144.9631', name: 'Melbourne', admin1: 'Victoria', country: 'Australia', countryCode: 'AU', latitude: -37.8136, longitude: 144.9631, timezone: 'Australia/Melbourne', region: 'Oceania' },
  { id: '-31.9505,115.8605', name: 'Perth', admin1: 'Western Australia', country: 'Australia', countryCode: 'AU', latitude: -31.9505, longitude: 115.8605, timezone: 'Australia/Perth', region: 'Oceania' },
  { id: '-36.8485,174.7633', name: 'Auckland', admin1: 'Auckland', country: 'New Zealand', countryCode: 'NZ', latitude: -36.8485, longitude: 174.7633, timezone: 'Pacific/Auckland', region: 'Oceania' },
  { id: '21.3069,-157.8583', name: 'Honolulu', admin1: 'Hawaii', country: 'United States', countryCode: 'US', latitude: 21.3069, longitude: -157.8583, timezone: 'Pacific/Honolulu', region: 'Oceania' },
];
