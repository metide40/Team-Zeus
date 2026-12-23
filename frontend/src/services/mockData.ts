import type { ApiResponse, HeritageSite, PinItem } from './apiTypes';

export const mockPinsResponse: ApiResponse<PinItem[]> = {
  data: [
    {
      id: 'pin-001',
      title: 'Streetlight out near Jimma University Main Gate',
      description: 'Three poles have been dark for four nights along the pedestrian crossing.',
      category: 'electricity',
      status: 'verified',
      latitude: 7.6812,
      longitude: 36.8548,
      neighborhood: 'JIT / Main Gate',
      confirmations: 14,
      createdAt: '2026-12-20T09:15:00Z',
    },
    {
      id: 'pin-002',
      title: 'Blocked drainage channel at Kochi',
      description: 'Water accumulates across the walkway after afternoon rain.',
      category: 'water',
      status: 'in_progress',
      latitude: 7.6745,
      longitude: 36.8361,
      neighborhood: 'Kochi',
      confirmations: 9,
      createdAt: '2026-12-21T14:30:00Z',
    },
    {
      id: 'pin-003',
      title: 'Waste collection delay near Merkato',
      description: 'Community bin is overflowing and needs scheduled pickup.',
      category: 'waste',
      status: 'pending',
      latitude: 7.6698,
      longitude: 36.8312,
      neighborhood: 'Merkato',
      confirmations: 6,
      createdAt: '2026-12-22T07:45:00Z',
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
      id: 'her-001',
      name: 'Abba Jifar II Palace',
      summary: 'Historic wooden palace overlooking Jimma, symbolizing Oromo royal heritage.',
      era: '19th Century',
      latitude: 7.7064,
      longitude: 36.8439,
      locationLabel: 'Jiren, Jimma',
    },
    {
      id: 'her-002',
      name: 'Jimma Museum',
      summary: 'Cultural museum preserving historical artifacts, royal items, and local history.',
      era: '20th Century',
      latitude: 7.6752,
      longitude: 36.8355,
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
