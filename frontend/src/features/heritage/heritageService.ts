import { apiGet, USE_MOCK_API } from '../../services/apiClient';
import type { ApiResponse, HeritageSite } from '../../services/apiTypes';
import { mockHeritageResponse } from '../../services/mockData';

export async function fetchHeritageSites(): Promise<ApiResponse<HeritageSite[]>> {
  if (!USE_MOCK_API) {
    return apiGet<HeritageSite[]>('/heritage/places');
  }
  return mockHeritageResponse;
}
