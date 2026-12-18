import type { PortalInfoResponse } from '../../api/types';
import type { PortalAccess } from '../../hooks/usePortalAccess';

export interface PortalOutletContext {
  portalId: number;
  info: PortalInfoResponse | null;
  infoEtag: string | null;
  reloadInfo: () => void;
  updateInfoEtag: (etag: string | null) => void;
  access: PortalAccess;
}
