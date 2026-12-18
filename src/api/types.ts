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
  description: string | null;
  version: number | null;
}

export interface PortalUser {
  id: number;
  firstName: string | null;
  lastName: string | null;
  middleName: string | null;
  email: string;
}

export interface PortalSettingsResponse {
  users: PortalUser[];
  public: boolean;
}

export interface PortalVisibilityResponse {
  isPublic: boolean;
}

export interface DeleteResult {
  count: number;
  deletedIds: number[];
}

export type PortalTransferStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED';

export interface PortalTransferResponse {
  id: number;
  portalId: number;
  portalName: string;
  initiatorName: string;
  proposedOwnerEmail: string;
  reasonInitiator: string;
  reasonProposed: string | null;
  keepOldOwnerAsMember: boolean;
  status: PortalTransferStatus;
  createdAt: string;
  expiresAt: string;
  decidedAt: string | null;
}

export type PortalHistoryEvent =
  | 'TRANSFER_REQUESTED'
  | 'TRANSFER_ACCEPTED'
  | 'TRANSFER_REJECTED'
  | 'TRANSFER_CANCELLED'
  | 'TRANSFER_EXPIRED'
  | 'NAME_CHANGED'
  | 'DESCRIPTION_CHANGED'
  | 'VISIBILITY_CHANGED'
  | 'USERS_CHANGED'
  | 'PORTAL_DELETED';

export interface PortalHistoryResponse {
  id: number;
  portalId: number;
  event: PortalHistoryEvent | string;
  actorId: number | null;
  actorName: string | null;
  targetUserId: number | null;
  targetName: string | null;
  reason: string | null;
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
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
  version: number | null;
}

export type MessageSenderType = 'USER' | 'AI';

export interface MessageResponse {
  id: number;
  messageText: string;
  authorId: number | null;
  authorFullName: string;
  senderType?: MessageSenderType;
  aiGenerated?: boolean;
  aiAssistantName?: string | null;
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
export type UserStatus = 'ACTIVE' | 'BLOCKED' | 'DISABLED';
export type UserPlatformSource = 'LOCAL' | 'TELEGRAM' | 'KEYCLOAK';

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
  userStatus: UserStatus;
  userPlatformSource: UserPlatformSource;
  createdAt: string;
  version: number | null;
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
  | 'PORTAL_TRANSFER_ACCEPTED'
  | 'PORTAL_TRANSFER_REJECTED'
  | 'PORTAL_TRANSFER_CANCELLED'
  | 'PORTAL_TRANSFER_EXPIRED'
  | 'AI_ANALYSIS_READY'
  | 'AI_REPLY_SUGGESTED'
  | 'AI_CONDITION_TRIGGERED'
  | 'AI_AUTO_REPLY_SENT'
  | 'AI_ERROR'
  | 'AI_LIMIT_REACHED'
  | 'AI_KEY_CLEARED'
  | 'NONE';

/** События, которые можно включать в общих настройках in-app оповещений. */
export const NOTIFICATION_EVENTS: NotificationEvent[] = [
  'NEW_TICKET',
  'NEW_MESSAGE',
  'NEW_SYSTEM_MESSAGE',
  'CHANGE_TICKET',
  'TICKET_DELETED',
  'NEW_PORTAL',
  'PORTAL_DELETED',
  'PORTAL_TRANSFER_REQUESTED',
  'PORTAL_TRANSFER_ACCEPTED',
  'PORTAL_TRANSFER_REJECTED',
  'PORTAL_TRANSFER_CANCELLED',
  'PORTAL_TRANSFER_EXPIRED',
];

/** События ИИ-ассистента с персональными настройками каналов. */
export const AI_NOTIFICATION_EVENTS: NotificationEvent[] = [
  'AI_ANALYSIS_READY',
  'AI_REPLY_SUGGESTED',
  'AI_CONDITION_TRIGGERED',
  'AI_AUTO_REPLY_SENT',
  'AI_ERROR',
  'AI_LIMIT_REACHED',
  'AI_KEY_CLEARED',
];

export interface NotificationResponse {
  id: number;
  event: NotificationEvent;
  ticketId: number | null;
  portalId: number | null;
  title: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationPreferencesResponse {
  events: NotificationEvent[];
  repeatEnabled: boolean;
  repeatIntervalMinutes: number;
}

export interface EmailInfoResponse {
  muteLevel: NotificationEvent;
}

export interface CategoryResponse {
  id: number;
  name: string;
  description: string | null;
  version: number | null;
}

export interface ArticleResponse {
  id: number;
  question: string;
  answer: string;
  categoryId: number;
  categoryName: string;
  portalId: number | null;
  createdAt: string;
  version: number | null;
}

export type AiReplyMode = 'DRAFT_ONLY' | 'AUTO_SEND';
export type AiKnowledgeScope = 'PORTAL_ONLY' | 'PORTAL_AND_GLOBAL';
export type AiTicketScope = 'ALL' | 'NEW_ONLY' | 'FROM_DATE';
export type AiDraftStatus = 'DRAFT' | 'EDITED' | 'SENT' | 'REJECTED';
export type AiChatRole = 'USER' | 'ASSISTANT';
export type AiActivityOperation =
  | 'SETTINGS_UPDATED'
  | 'ASSISTANT_ENABLED'
  | 'ASSISTANT_DISABLED'
  | 'KEY_UPDATED'
  | 'KEY_CLEARED'
  | 'ANALYSIS'
  | 'BATCH_ANALYSIS'
  | 'REPLY_GENERATED'
  | 'CHAT'
  | 'NOTIFICATION'
  | 'LIMIT_REACHED'
  | 'ERROR';
export type AiActivityStatus = 'SUCCESS' | 'FAILED' | 'CANCELLED';

export interface AiAssistantResponse {
  portalId: number;
  enabled: boolean;
  displayName: string | null;
  baseUrl: string | null;
  model: string | null;
  temperature: number;
  maxTokens: number;
  timeoutSeconds: number;
  apiKeySet: boolean;
  systemPrompt: string | null;
  analysisPrompt: string | null;
  replyPrompt: string | null;
  notificationPrompt: string | null;
  chatPrompt: string | null;
  replyMode: AiReplyMode;
  knowledgeScope: AiKnowledgeScope;
  ticketScope: AiTicketScope;
  ticketsFrom: string | null;
  enabledAt: string | null;
  analyzeAttachments: boolean;
  maskPii: boolean;
  allowStatusChange: boolean;
  allowPriorityChange: boolean;
  allowChat: boolean;
  autoAnalyzeOnCreate: boolean;
  autoAnalyzeOnMessage: boolean;
  maxArticles: number;
  maxKnowledgeChars: number;
  maxInputChars: number;
  maxAttachmentChars: number;
  maxAttachmentBytes: number;
  dailyRequests: number;
  dailyTokens: number;
  monthlyTokens: number;
  chatDailyRequests: number;
  batchDailyRequests: number;
  maxBatchSize: number;
  maxVariants: number;
  version: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AiSettingsHistoryResponse {
  id: number;
  actorId: number | null;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  changedAt: string;
}

export interface AiActivityLogResponse {
  id: number;
  actorId: number | null;
  operation: AiActivityOperation;
  status: AiActivityStatus;
  ticketId: number | null;
  draftId: number | null;
  chatMessageId: number | null;
  model: string | null;
  prompt: string | null;
  response: string | null;
  callParams: string | null;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  durationMs: number | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface AiNotificationRuleResponse {
  id: number;
  name: string;
  conditionPrompt: string;
  enabled: boolean;
  updatedAt: string;
}

export interface AiNotificationRuleRequest {
  name: string;
  conditionPrompt: string;
  enabled: boolean;
}

export interface AiNotificationPreferenceResponse {
  event: NotificationEvent;
  inAppEnabled: boolean;
  emailEnabled: boolean;
}

export interface AiNotificationPreferenceItem {
  event: NotificationEvent;
  inAppEnabled: boolean;
  emailEnabled: boolean;
}

export interface AiAnalysisResponse {
  id: number;
  ticketId: number;
  analysisText: string;
  prompt: string | null;
  createdBy: number | null;
  createdAt: string;
}

export interface AiBatchAnalysisResponse {
  analyzed: number;
  results: AiAnalysisResponse[];
  skippedTicketIds: number[];
}

export interface AiReplyDraftResponse {
  id: number;
  ticketId: number;
  analysisId: number | null;
  originalText: string;
  editedText: string | null;
  status: AiDraftStatus;
  createdBy: number | null;
  editedBy: number | null;
  sentMessageId: number | null;
  version: number | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface AiChatMessageResponse {
  id: number;
  ticketId: number | null;
  role: AiChatRole;
  authorUserId: number | null;
  content: string;
  activityLogId: number | null;
  createdAt: string;
}

export interface AiChatResponse {
  userMessageId: number;
  assistantMessageId: number;
  answer: string;
  createdAt: string;
}
