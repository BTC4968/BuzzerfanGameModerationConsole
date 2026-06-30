import { SYSTEM_CONFIG_API_BASE_URL } from '../../system-config/config/api.config';

// The Organisation panel API lives on the same Vercel backend as the rest of
// the console. Reusing the single base URL keeps the auth interceptor (which
// only attaches the bearer token to calls to this host) working here too.
export const ORGANISATION_API_BASE_URL = SYSTEM_CONFIG_API_BASE_URL;
