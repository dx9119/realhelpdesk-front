import { useOutletContext } from 'react-router-dom';

import { Notice, Spinner } from '../../components/ui';
import { PortalTransferPanel } from './PortalTransferPanel';
import type { PortalOutletContext } from './portalContext';

export function PortalTransferTab() {
  const { portalId, access } = useOutletContext<PortalOutletContext>();

  if (access.loading) {
    return <Spinner label="Проверяем права…" />;
  }

  if (!access.isOwner) {
    return <Notice variant="warn">Передача владения доступна только владельцу портала.</Notice>;
  }

  return (
    <PortalTransferPanel
      portalId={portalId}
      isOwner={access.isOwner}
      onResolved={() => access.reload()}
    />
  );
}
