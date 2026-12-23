export interface ApiMeta {
  total: number;
  page: number;
  limit: number;
  source?: 'mock' | 'api';
}

export interface ApiResponse<T> {
  data: T;
  meta: ApiMeta;
}

export type PinCategory =
  | 'road'
  | 'water'
  | 'electricity'
  | 'waste'
  | 'heritage'
  | 'safety';

export type PinStatus =
  | 'pending'
  | 'verified'
  | 'in_progress'
  | 'resolved';

export interface PinItem {
  id: string;
  title: string;
  description: string;
  category: PinCategory;
  status: PinStatus;
  latitude: number;
  longitude: number;
  neighborhood: string;
  confirmations: number;
  createdAt: string;
}

export interface HeritageSite {
  id: string;
  name: string;
  summary: string;
  era: string;
  latitude: number;
  longitude: number;
  locationLabel: string;
}
