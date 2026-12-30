export type UserRole = 'RESIDENT' | 'MODERATOR' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export type PinType = 'PROBLEM' | 'COMMUNITY_UPDATE' | 'CULTURAL_PLACE';
export type CommunityVerificationState = 'UNCONFIRMED' | 'COMMUNITY_CONFIRMED';
export type AdminStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ARCHIVED';
export type PinVisibility = 'PUBLIC' | 'HIDDEN' | 'REMOVED';

export type FlagStatus = 'OPEN' | 'UNDER_REVIEW' | 'DISMISSED' | 'ACTIONED';
export type HeritageStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type DashboardPage =
  | 'overview'
  | 'moderation' | 'pins'
  | 'heritage'
  | 'users'
  | 'audit-logs' | 'settings';

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  preferredLanguage?: string;
  createdAt: string;
}

export interface PinSummary {
  id: string;
  title: string;
  type: PinType;
  category: string;
  communityVerificationState: CommunityVerificationState;
  administrativeStatus: AdminStatus;
  visibility: PinVisibility;
  createdAt: string;
}

export interface PinFlag {
  id: string;
  pinId: string;
  pinTitle: string;
  pinType: PinType;
  reason: string;
  details?: string;
  status: FlagStatus;
  createdAt: string;
}

export interface OverviewMetrics {
  totalPins: number;
  openProblems: number;
  openFlags: number;
  pendingHeritage: number;
}

export interface ApiResponse<T> {
  data: T;
  meta?: {
    total?: number;
    cursor?: string | null;
  };
}
