import type { ApiResponse, HeritageSite, PinItem } from './apiTypes';

export const mockPinsResponse: ApiResponse<PinItem[]> = {
  data: [
    {
      id: '11111111-1111-4111-8111-111111111101',
      type: 'PROBLEM',
      title: 'Damaged road surface near Merkato',
      description: 'Large potholes slowing traffic and affecting local transit.',
      category: 'ROAD_INFRASTRUCTURE',
      administrativeStatus: 'IN_PROGRESS',
      communityVerificationState: 'VERIFIED',
      latitude: 7.6731,
      longitude: 36.8344,
      neighborhood: 'Merkato',
      confirmations: 14,
      createdAt: '2026-12-20T09:15:00Z',
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      type: 'PROBLEM',
      title: 'Intermittent water supply in Kochi',
      description: 'Residents report low pressure during morning hours.',
      category: 'WATER_SUPPLY',
      administrativeStatus: 'OPEN',
      communityVerificationState: 'VERIFIED',
      latitude: 7.6695,
      longitude: 36.8421,
      neighborhood: 'Kochi',
      confirmations: 9,
      createdAt: '2026-12-21T07:30:00Z',
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      type: 'PROBLEM',
      title: 'Streetlight outage along JIT road',
      description: 'Several poles are unlit in the evening near the main junction.',
      category: 'ELECTRICITY',
      administrativeStatus: 'RESOLVED',
      communityVerificationState: 'UNVERIFIED',
      latitude: 7.6812,
      longitude: 36.8554,
      neighborhood: 'Kito Furdisa',
      confirmations: 6,
      createdAt: '2026-12-18T18:45:00Z',
    },
  ],
  meta: {
    total: 3,
    page: 1,
    limit: 20,
    source: 'mock',
  },
};

export const mockHeritageResponse: ApiResponse<HeritageSite[]> = {
  data: [
    {
      id: '22222222-2222-4222-8222-222222222201',
      name: 'Abba Jifar Palace',
      summary: 'Historic royal residence overlooking Jimma City.',
      era: '19th Century',
      latitude: 7.7211,
      longitude: 36.8355,
      locationLabel: 'Jiren, Jimma',
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      name: 'Jimma Museum',
      summary: 'Cultural museum preserving artifacts of the Kingdom of Jimma.',
      era: '20th Century',
      latitude: 7.6745,
      longitude: 36.8398,
      locationLabel: 'Central Jimma',
    },
  ],
  meta: {
    total: 2,
    page: 1,
    limit: 20,
    source: 'mock',
  },
};
