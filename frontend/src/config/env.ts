const normalizeUrl = (value: string | undefined, fallback: string) => {
  const url = value?.trim() || fallback;
  return url.endsWith('/') ? url.slice(0, -1) : url;
};

export const APP_CONFIG = Object.freeze({
  apiBaseUrl: normalizeUrl(process.env.NEXT_PUBLIC_API_URL, 'https://blockdigit.io/api/v1'),
  appUrl: normalizeUrl(process.env.NEXT_PUBLIC_APP_URL, 'https://blockdigit.io'),
  frontendUrl: normalizeUrl(process.env.NEXT_PUBLIC_FRONTEND_URL, 'https://blockdigit.io'),
});

export const buildApiPath = (path: string): string => {
  const formattedPath = path.startsWith('/') ? path : `/${path}`;
  return `${APP_CONFIG.apiBaseUrl}${formattedPath}`;
};

export default APP_CONFIG;
