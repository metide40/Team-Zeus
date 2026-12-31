import type { ApiResponse, OverviewMetrics, PinFlag } from '../types/api';

export const mockOverviewResponse: ApiResponse<OverviewMetrics> = {
  data: {
    totalPins: 42,
    openProblems: 15,
    openFlags: 3,
    pendingHeritage: 2,
  },
};

export const mockFlagsResponse: ApiResponse<PinFlag[]> = {
  data: [
    {
      id: 'flag-1',
      pinId: 'pin-101',
      pinTitle: 'Broken bridge near Kochi',
      pinType: 'PROBLEM',
      reason: 'Duplicate report',
      status: 'OPEN',
      createdAt: '2026-12-21T10:30:00Z',
    },
    {
      id: 'flag-2',
      pinId: 'pin-102',
      pinTitle: 'Water leak near Ginjo',
      pinType: 'PROBLEM',
      reason: 'Location may be inaccurate',
      status: 'UNDER_REVIEW',
      createdAt: '2026-12-22T08:15:00Z',
    },
    {
      id: 'flag-3',
      pinId: 'pin-103',
      pinTitle: 'Blocked drainage near Hermata',
      pinType: 'PROBLEM',
      reason: 'Needs moderator verification',
      status: 'OPEN',
      createdAt: '2026-12-23T14:20:00Z',
    },
  ],
  meta: {
    total: 3,
    cursor: null,
  },
};
export type PinType = 'PROBLEM' | 'COMMUNITY_UPDATE' | 'CULTURAL_PLACE';

export interface MockPin {
  id: string;
  title: string;
  neighborhood: string;
  pinType: PinType;
  administrativeStatus: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ARCHIVED';
  visibility: 'PUBLIC' | 'HIDDEN' | 'REMOVED';
}

export const mockPinsResponse = {
  data: [
    {
      id: 'pin-101',
      title: 'Broken bridge near Kochi',
      neighborhood: 'Kochi',
      pinType: 'PROBLEM',
      administrativeStatus: 'OPEN',
      visibility: 'PUBLIC',
    },
    {
      id: 'pin-102',
      title: 'Water leak near Ginjo',
      neighborhood: 'Ginjo',
      pinType: 'PROBLEM',
      administrativeStatus: 'IN_PROGRESS',
      visibility: 'PUBLIC',
    },
    {
      id: 'pin-103',
      title: 'Blocked drainage near Hermata',
      neighborhood: 'Hermata',
      pinType: 'PROBLEM',
      administrativeStatus: 'OPEN',
      visibility: 'PUBLIC',
    },
    {
      id: 'pin-104',
      title: 'Weekend road cleanup at Merkato',
      neighborhood: 'Merkato',
      pinType: 'COMMUNITY_UPDATE',
      administrativeStatus: 'OPEN',
      visibility: 'PUBLIC',
    },
    {
      id: 'pin-105',
      title: 'Abba Jifar Palace historic site',
      neighborhood: 'Jiren',
      pinType: 'CULTURAL_PLACE',
      administrativeStatus: 'OPEN',
      visibility: 'PUBLIC',
    },
  ] satisfies MockPin[],
};
