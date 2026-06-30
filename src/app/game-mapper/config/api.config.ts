import { SYSTEM_CONFIG_API_BASE_URL } from '../../system-config/config/api.config';

// The Game Mapper API lives on the same Vercel backend as the rest of the
// console. Reusing the single base URL keeps the auth interceptor (which only
// attaches the bearer token to calls to this host) working for these endpoints.
export const GAME_MAPPER_API_BASE_URL = SYSTEM_CONFIG_API_BASE_URL;
