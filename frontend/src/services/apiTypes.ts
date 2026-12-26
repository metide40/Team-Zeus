export interface ApiMeta {
  total?: number;
  page?: number;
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

export type PinCategory =
  | 'ROAD_INFRASTRUCTURE'
  | 'WATER_SUPPLY'
  | 'ELECTRICITY'
  | 'WASTE_MANAGEMENT'
  | 'CULTURAL_HERITAGE'
  | 'PUBLIC_SAFETY';

export type AdministrativeStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'RESOLVED';

export type CommunityVerificationState =
  | 'UNVERIFIED'
  | 'VERIFIED'
  | 'DISPUTED';

export interface PinItem {
  id: string;
  type?: PinType;
  title: string;
  description: string;
  category: PinCategory;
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
