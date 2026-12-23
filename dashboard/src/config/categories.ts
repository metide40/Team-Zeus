import type { PinType } from '../types/api';

// Provisional categories — update in this single file once API_CONTRACT.md approves final values.
export const PROVISIONAL_CATEGORIES: Record<PinType, string[]> = {
  PROBLEM: ['Roads & Bridges', 'Water & Sanitation', 'Streetlights', 'Waste Management'],
  COMMUNITY_UPDATE: ['Announcement', 'Maintenance Notice', 'Community Event'],
  CULTURAL_PLACE: ['Historical Landmark', 'Cultural Site', 'Local Heritage'],
};
