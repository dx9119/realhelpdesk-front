import Keycloak from 'keycloak-js';

export const keycloak = new Keycloak({
  url: (import.meta.env.VITE_KEYCLOAK_URL as string | undefined) || 'http://localhost:8180',
  realm: (import.meta.env.VITE_KEYCLOAK_REALM as string | undefined) || 'realhelpdesk',
  clientId: (import.meta.env.VITE_KEYCLOAK_CLIENT_ID as string | undefined) || 'realhelpdesk-api',
});
