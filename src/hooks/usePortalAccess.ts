import { ApiError, apiGet } from '../api/client';
import type { PortalSettingsResponse, PortalVisibilityResponse } from '../api/types';
import { useApiPage } from './useApiPage';

export interface PortalAccess {
  canManage: boolean;
  isOwner: boolean;
  settings: PortalSettingsResponse | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Определяет права текущего пользователя в портале по доступности
 * управленческих эндпоинтов: настройки открыты владельцу, доверенному и
 * оператору, видимость — только владельцу. 403/404 — это «нет права»,
 * а не ошибка загрузки страницы.
 */
export function usePortalAccess(portalId: number | null): PortalAccess {
  const settingsState = useApiPage<{ settings: PortalSettingsResponse | null; canManage: boolean }>(
    async () => {
      if (portalId === null) {
        return { settings: null, canManage: false };
      }
      try {
        const { data } = await apiGet<PortalSettingsResponse>(`/portals/${portalId}/settings`);
        return { settings: data, canManage: true };
      } catch (cause) {
        if (cause instanceof ApiError && (cause.status === 403 || cause.status === 404)) {
          return { settings: null, canManage: false };
        }
        throw cause;
      }
    },
    [portalId],
  );

  const ownerState = useApiPage<boolean>(
    async () => {
      if (portalId === null) {
        return false;
      }
      try {
        await apiGet<PortalVisibilityResponse>(`/portals/${portalId}/settings/visibility`);
        return true;
      } catch (cause) {
        if (cause instanceof ApiError && (cause.status === 403 || cause.status === 404)) {
          return false;
        }
        throw cause;
      }
    },
    [portalId],
  );

  const reload = () => {
    settingsState.reload();
    ownerState.reload();
  };

  return {
    canManage: settingsState.data?.canManage ?? false,
    isOwner: ownerState.data ?? false,
    settings: settingsState.data?.settings ?? null,
    loading: settingsState.loading || ownerState.loading,
    error: settingsState.error,
    reload,
  };
}
