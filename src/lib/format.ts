import type {
  AiActivityOperation,
  AiActivityStatus,
  AiDraftStatus,
  AiKnowledgeScope,
  AiReplyMode,
  AiTicketScope,
  NotificationEvent,
  PortalHistoryEvent,
  PortalTransferStatus,
  TicketAccessStatus,
  TicketPriority,
  TicketStatus,
  UserRole,
  UserStatus,
} from '../api/types';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const dateOnlyFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return dateFormatter.format(date);
}

export function formatDateOnly(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return dateOnlyFormatter.format(date);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 Б';
  }
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const size = bytes / 1024 ** index;
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function initials(...parts: Array<string | null | undefined>): string {
  return parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .map((part) => part.trim()[0]?.toUpperCase())
    .slice(0, 2)
    .join('');
}

export const priorityLabels: Record<TicketPriority, string> = {
  CRITICAL: 'Критический',
  HIGH: 'Высокий',
  MEDIUM: 'Средний',
  LOW: 'Низкий',
  NONE: 'Без приоритета',
};

export const statusLabels: Record<TicketStatus, string> = {
  OPEN: 'Открыта',
  IN_PROGRESS: 'В работе',
  CLOSED: 'Закрыта',
};

export const accessStatusLabels: Record<TicketAccessStatus, string> = {
  ALL_USERS: 'Все пользователи портала',
  CREATOR_AND_PORTAL_USERS: 'Автор и пользователи портала',
};

export const roleLabels: Record<UserRole, string> = {
  ROLE_USER: 'Пользователь',
  ROLE_OPERATOR: 'Оператор',
  ROLE_NONE: 'Без роли',
};

export const userStatusLabels: Record<UserStatus, string> = {
  ACTIVE: 'Активен',
  BLOCKED: 'Заблокирован',
  DISABLED: 'Отключён',
};

export const notificationLabels: Record<NotificationEvent, string> = {
  NEW_TICKET: 'Новая заявка',
  NEW_MESSAGE: 'Новое сообщение',
  NEW_SYSTEM_MESSAGE: 'Системное сообщение',
  NEW_TICKET_OR_MESSAGE: 'Заявка или сообщение',
  NEW_PORTAL: 'Новый портал',
  CHANGE_TICKET: 'Изменение заявки',
  RECOVERY_PASSWORD: 'Восстановление пароля',
  TICKET_DELETED: 'Заявка удалена',
  PORTAL_DELETED: 'Портал удалён',
  PORTAL_TRANSFER_REQUESTED: 'Запрошена передача портала',
  PORTAL_TRANSFER_ACCEPTED: 'Передача портала подтверждена',
  PORTAL_TRANSFER_REJECTED: 'Передача портала отклонена',
  PORTAL_TRANSFER_CANCELLED: 'Передача портала отозвана',
  PORTAL_TRANSFER_EXPIRED: 'Передача портала истекла',
  AI_ANALYSIS_READY: 'Анализ заявки готов',
  AI_REPLY_SUGGESTED: 'ИИ предложил ответ',
  AI_CONDITION_TRIGGERED: 'Сработало правило ИИ',
  AI_AUTO_REPLY_SENT: 'ИИ отправил ответ автоматически',
  AI_ERROR: 'Ошибка ИИ-ассистента',
  AI_LIMIT_REACHED: 'Достигнут лимит ИИ-ассистента',
  AI_KEY_CLEARED: 'API-ключ ИИ очищен',
  NONE: 'Без события',
};

export const portalHistoryLabels: Record<PortalHistoryEvent, string> = {
  TRANSFER_REQUESTED: 'Запрошена передача владения',
  TRANSFER_ACCEPTED: 'Передача владения подтверждена',
  TRANSFER_REJECTED: 'Передача владения отклонена',
  TRANSFER_CANCELLED: 'Передача владения отозвана',
  TRANSFER_EXPIRED: 'Передача владения истекла',
  NAME_CHANGED: 'Изменено название',
  DESCRIPTION_CHANGED: 'Изменено описание',
  VISIBILITY_CHANGED: 'Изменена публичность',
  USERS_CHANGED: 'Изменён состав участников',
  PORTAL_DELETED: 'Портал удалён',
};

export const transferStatusLabels: Record<PortalTransferStatus, string> = {
  PENDING: 'Ожидает решения',
  ACCEPTED: 'Подтверждена',
  REJECTED: 'Отклонена',
  CANCELLED: 'Отозвана',
  EXPIRED: 'Истекла',
};

export const draftStatusLabels: Record<AiDraftStatus, string> = {
  DRAFT: 'Черновик',
  EDITED: 'Отредактирован',
  SENT: 'Отправлен',
  REJECTED: 'Отклонён',
};

export const aiReplyModeLabels: Record<AiReplyMode, string> = {
  DRAFT_ONLY: 'Только черновик (с подтверждением)',
  AUTO_SEND: 'Автоматическая отправка',
};

export const aiKnowledgeScopeLabels: Record<AiKnowledgeScope, string> = {
  PORTAL_ONLY: 'Только статьи портала',
  PORTAL_AND_GLOBAL: 'Портал и глобальные статьи',
};

export const aiTicketScopeLabels: Record<AiTicketScope, string> = {
  ALL: 'Все заявки портала',
  NEW_ONLY: 'Только новые после включения',
  FROM_DATE: 'Начиная с указанной даты',
};

export const activityOperationLabels: Record<AiActivityOperation, string> = {
  SETTINGS_UPDATED: 'Изменение настроек',
  ASSISTANT_ENABLED: 'Ассистент включён',
  ASSISTANT_DISABLED: 'Ассистент отключён',
  KEY_UPDATED: 'Ключ обновлён',
  KEY_CLEARED: 'Ключ очищен',
  ANALYSIS: 'Анализ заявки',
  BATCH_ANALYSIS: 'Пакетный анализ',
  REPLY_GENERATED: 'Генерация черновика',
  CHAT: 'Чат',
  NOTIFICATION: 'Правило оповещения',
  LIMIT_REACHED: 'Достигнут лимит',
  ERROR: 'Ошибка',
};

export const activityStatusLabels: Record<AiActivityStatus, string> = {
  SUCCESS: 'Успешно',
  FAILED: 'Ошибка',
  CANCELLED: 'Отменено',
};

export function historyEventLabel(event: string): string {
  return portalHistoryLabels[event as PortalHistoryEvent] ?? event;
}

export function notificationEventLabel(event: string): string {
  return notificationLabels[event as NotificationEvent] ?? event;
}
