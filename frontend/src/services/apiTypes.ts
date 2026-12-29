export interface ApiMeta {
  total?: number;
  limit?: number;
  cursor?: string;
  source?: 'mock' | 'api';
}

export interface ApiResponse<T> {
  data: T;
  meta?: ApiMeta;
}

export type PinType =
  | 'PROBLEM'
  | 'COMMUNITY_UPDATE'
  | 'CULTURAL_PLACE';

/**
 * Category code returned by the API DTO (separate from DB category_id UUIDs).
 * Provisional until backend pin_categories seed data is finalized (Q-12).
 */
export type PinCategoryCode = string;

export interface PinCategoryOption {
  code: PinCategoryCode;
  label: string;
}

export type AdministrativeStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'ARCHIVED';

export type CommunityVerificationState =
  | 'UNCONFIRMED'
  | 'COMMUNITY_CONFIRMED';

export interface PinItem {
  id: string;
  type: PinType;
  title: string;
  description: string;
  category: PinCategoryCode;
  administrativeStatus: AdministrativeStatus;
  communityVerificationState: CommunityVerificationState;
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
