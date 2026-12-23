import { apiGet, USE_MOCK_API } from '../../services/apiClient';
import type { ApiResponse, PinCategory, PinItem, PinStatus } from '../../services/apiTypes';
import { mockPinsResponse } from '../../services/mockData';

export async function fetchPins(filters?: {
  category?: PinCategory | 'all';
  status?: PinStatus | 'all';
  query?: string;
}): Promise<ApiResponse<PinItem[]>> {
  if (!USE_MOCK_API) {
    return apiGet<PinItem[]>('/pins');
  }

  let items = [...mockPinsResponse.data];

  if (filters?.category && filters.category !== 'all') {
    items = items.filter((p) => p.category === filters.category);
  }
  if (filters?.status && filters.status !== 'all') {
    items = items.filter((p) => p.status === filters.status);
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
