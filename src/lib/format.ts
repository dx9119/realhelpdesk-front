import type { NotificationEvent, TicketPriority, TicketStatus } from '../api/types';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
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
  PORTAL_TRANSFER_CONFIRMED: 'Передача портала подтверждена',
  PORTAL_TRANSFER_REJECTED: 'Передача портала отклонена',
  PORTAL_TRANSFER_CANCELLED: 'Передача портала отозвана',
  PORTAL_TRANSFER_EXPIRED: 'Передача портала истекла',
  NONE: 'Без события',
};
