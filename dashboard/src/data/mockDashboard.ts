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