export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface ItemsResponse<T> {
  items: T[];
  total: number;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  timestamp?: string;
  code?: string;
  errors?: Record<string, string>;
}

export type TicketPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
export type TicketStatus = 'OPEN' | 'CLOSED' | 'IN_PROGRESS';
export type TicketAccessStatus = 'ALL_USERS' | 'CREATOR_AND_PORTAL_USERS';

export interface PortalResponse {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface PortalInfoResponse {
  id: number;
  namePortal: string;
  description: string;
  version: number;
}

export interface TicketResponse {
  id: number;
  title: string;
  body: string | null;
  authorId: number;
  authorFullName: string;
  portalName: string;
  portalId: number;
  ticketPriority: TicketPriority;
  ticketStatus: TicketStatus;
  ticketAccessStatus: TicketAccessStatus;
  createdAt: string;
  version: number;
}

export interface MessageResponse {
  id: number;
  messageText: string;
  authorId: number;
  authorFullName: string;
  ticketId: number;
  createdAt: string;
}

export interface AttachmentResponse {
  id: number;
  messageId: number;
  ticketId: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedById: number;
  uploadedByFullName: string;
  createdAt: string;
  downloadUrl: string;
}

export type UserRole = 'ROLE_USER' | 'ROLE_OPERATOR' | 'ROLE_NONE';

export interface UserInfoResponse {
  id: number;
  externalId: number;
  firstName: string;
  lastName: string;
  middleName: string | null;
  additionalInfo: string | null;
  email: string;
  emailVerified: boolean;
  userRole: UserRole;
  userStatus: string;
  userPlatformSource: string;
  createdAt: string;
  version: number;
}

export type NotificationEvent =
  | 'NEW_TICKET'
  | 'NEW_MESSAGE'
  | 'NEW_SYSTEM_MESSAGE'
  | 'NEW_TICKET_OR_MESSAGE'
  | 'NEW_PORTAL'
  | 'CHANGE_TICKET'
  | 'RECOVERY_PASSWORD'
  | 'TICKET_DELETED'
  | 'PORTAL_DELETED'
  | 'PORTAL_TRANSFER_REQUESTED'
  | 'PORTAL_TRANSFER_CONFIRMED'
  | 'PORTAL_TRANSFER_REJECTED'
  | 'PORTAL_TRANSFER_CANCELLED'
  | 'PORTAL_TRANSFER_EXPIRED'
  | 'NONE';

export interface NotificationResponse {
  id: number;
  event: NotificationEvent;
  ticketId: number | null;
  portalId: number | null;
  title: string | null;
  read: boolean;
  createdAt: string;
}
