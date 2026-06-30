import { SYSTEM_CONFIG_API_BASE_URL } from '../../system-config/config/api.config';

// Publishing reuses the shared backend host. The OAuth code-for-token exchange
// runs server-side there (POST /api/oauth/token) so the client secret never
// reaches the browser bundle.
export const PUBLISHING_API_BASE_URL = SYSTEM_CONFIG_API_BASE_URL;
