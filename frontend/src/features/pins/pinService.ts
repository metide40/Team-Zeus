import { apiGet, USE_MOCK_API } from '../../services/apiClient';
import type {
  AdministrativeStatus,
  ApiResponse,
  CommunityVerificationState,
  PinCategoryCode,
  PinItem,
} from '../../services/apiTypes';
import { mockPinsResponse } from '../../services/mockData';

export async function fetchPins(filters?: {
  category?: PinCategoryCode | 'all';
  administrativeStatus?: AdministrativeStatus | 'all';
  communityVerificationState?: CommunityVerificationState | 'all';
  query?: string;
}): Promise<ApiResponse<PinItem[]>> {
  if (!USE_MOCK_API) {
    const params = new URLSearchParams();

    if (filters?.category && filters.category !== 'all') {
      params.set('category', filters.category);
    }
    if (
      filters?.administrativeStatus &&
      filters.administrativeStatus !== 'all'
    ) {
      params.set('administrativeStatus', filters.administrativeStatus);
    }
    if (
      filters?.communityVerificationState &&
      filters.communityVerificationState !== 'all'
    ) {
      params.set(
        'communityVerificationState',
        filters.communityVerificationState
      );
    }
    if (filters?.query?.trim()) {
      params.set('q', filters.query.trim());
    }

    const queryString = params.toString();
    const path = queryString ? `/pins?${queryString}` : '/pins';

    return apiGet<PinItem[]>(path);
  }

  let items = [...mockPinsResponse.data];

  if (filters?.category && filters.category !== 'all') {
    items = items.filter((p) => p.category === filters.category);
  }
  if (
    filters?.administrativeStatus &&
    filters.administrativeStatus !== 'all'
  ) {
    items = items.filter(
      (p) => p.administrativeStatus === filters.administrativeStatus
    );
  }
  if (
    filters?.communityVerificationState &&
    filters.communityVerificationState !== 'all'
  ) {
    items = items.filter(
      (p) =>
        p.communityVerificationState === filters.communityVerificationState
    );
  }
  if (filters?.query?.trim()) {
    const q = filters.query.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q)
    );
  }

  return {
    data: items,
    meta: {
      ...mockPinsResponse.meta,
      total: items.length,
    },
  };
}
