import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';

import { ApiError, apiGet } from '../../api/client';
import type { PortalInfoResponse, PortalTransferResponse } from '../../api/types';
import { ErrorBanner, PageHeader, Spinner } from '../../components/ui';
import { useApiPage } from '../../hooks/useApiPage';
import { usePortalAccess } from '../../hooks/usePortalAccess';
import { useResource } from '../../hooks/useResource';
import { parseRouteId } from '../../lib/routeId';
import { PortalTransferPanel } from './PortalTransferPanel';
import type { PortalOutletContext } from './portalContext';

function PortalUnavailable({
  portalId,
  message,
  onRetry,
}: {
  portalId: number;
  message: string;
  onRetry: () => void;
}) {
  const navigate = useNavigate();
  const pending = useApiPage<PortalTransferResponse | null>(async () => {
    try {
      const { data } = await apiGet<PortalTransferResponse>(`/portals/${portalId}/owner-transfer`);
      return data;
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 404 || cause.status === 403)) {
        return null;
      }
      throw cause;
    }
  }, [portalId]);

  if (pending.loading) {
    return (
      <div className="page">
        <Spinner label="Проверяем доступ к порталу…" />
      </div>
    );
  }

  if (pending.data) {
    return (
      <div className="page">
        <Link to="/" className="back-link">
          ← Все порталы
        </Link>
        <PageHeader
          title="Передача владения порталом"
          subtitle={`Портал «${pending.data.portalName}» предлагается вам`}
        />
        <PortalTransferPanel
          portalId={portalId}
          isOwner={false}
          onResolved={(accepted) => {
            if (accepted) {
              window.location.assign(`/portals/${portalId}`);
            } else {
              navigate('/');
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <Link to="/" className="back-link">
        ← Все порталы
      </Link>
      <ErrorBanner message={message} onRetry={onRetry} />
    </div>
  );
}

export function PortalLayout() {
  const params = useParams();
  const portalId = parseRouteId(params.portalId);

  const info = useResource<PortalInfoResponse>(
    () =>
      portalId === null
        ? Promise.resolve({ data: null as unknown as PortalInfoResponse, etag: null })
        : apiGet<PortalInfoResponse>(`/portals/${portalId}`),
    [portalId],
  );
  const access = usePortalAccess(portalId);

  if (portalId === null) {
    return (
      <div className="page">
        <Link to="/" className="back-link">
          ← Все порталы
        </Link>
        <ErrorBanner message="Некорректный идентификатор портала" />
      </div>
    );
  }

  if (info.loading) {
    return (
      <div className="page">
        <Spinner label="Загружаем портал…" />
      </div>
    );
  }

  if (info.error || !info.data) {
    return <PortalUnavailable portalId={portalId} message={info.error ?? 'Портал недоступен'} onRetry={info.reload} />;
  }

  const context: PortalOutletContext = {
    portalId,
    info: info.data,
    infoEtag: info.etag,
    reloadInfo: info.reload,
    updateInfoEtag: info.updateEtag,
    access,
  };

  const tabClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'portal-tab active' : 'portal-tab');

  return (
    <div className="page">
      <Link to="/" className="back-link">
        ← Все порталы
      </Link>

      <div className="portal-head">
        <div>
          <h1>{info.data.namePortal}</h1>
          <p className="muted">{info.data.description || 'Без описания'}</p>
        </div>
        {access.settings?.public ? <span className="badge badge-ok">Публичный</span> : null}
      </div>

      <nav className="portal-tabs" aria-label="Разделы портала">
        <NavLink to={`/portals/${portalId}`} end className={tabClass}>
          Заявки
        </NavLink>
        {access.canManage ? (
          <>
            <NavLink to={`/portals/${portalId}/settings`} className={tabClass}>
              Настройки
            </NavLink>
            {access.isOwner ? (
              <NavLink to={`/portals/${portalId}/transfer`} className={tabClass}>
                Передача владения
              </NavLink>
            ) : null}
            <NavLink to={`/portals/${portalId}/history`} className={tabClass}>
              История
            </NavLink>
            <NavLink to={`/portals/${portalId}/knowledge`} className={tabClass}>
              База знаний
            </NavLink>
            <NavLink to={`/portals/${portalId}/ai`} className={tabClass}>
              ИИ-ассистент
            </NavLink>
          </>
        ) : null}
      </nav>

      <Outlet context={context} />
    </div>
  );
}
