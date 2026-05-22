import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const SPOTIFY_CLIENT_ID = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID ?? '';

const SCOPES = [
  'user-read-recently-played',
  'user-top-read',
  'user-read-currently-playing',
  'user-read-private',
  'user-read-email',
  'playlist-modify-public',
  'playlist-modify-private',
].join(' ');

const discovery = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: 'https://accounts.spotify.com/api/token',
};

const STORAGE_KEYS = {
  accessToken: 'spotify_access_token',
  refreshToken: 'spotify_refresh_token',
  expiresAt: 'spotify_expires_at',
};

export function useSpotifyAuth() {
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'aidj' });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: SPOTIFY_CLIENT_ID,
      scopes: SCOPES.split(' '),
      usePKCE: true,
      redirectUri,
    },
    discovery
  );

  return { request, response, promptAsync, redirectUri };
}

export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<{ accessToken: string; refreshToken: string; expiresAt: number }> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: SPOTIFY_CLIENT_ID,
    code_verifier: codeVerifier,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Token exchange failed: ${err}`);
  }

  const data = await res.json();
  const expiresAt = Date.now() + data.expires_in * 1000;

  await SecureStore.setItemAsync(STORAGE_KEYS.accessToken, data.access_token);
  await SecureStore.setItemAsync(STORAGE_KEYS.refreshToken, data.refresh_token);
  await SecureStore.setItemAsync(STORAGE_KEYS.expiresAt, String(expiresAt));

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt,
  };
}

export async function getValidAccessToken(): Promise<string | null> {
  const accessToken = await SecureStore.getItemAsync(STORAGE_KEYS.accessToken);
  const refreshToken = await SecureStore.getItemAsync(STORAGE_KEYS.refreshToken);
  const expiresAtStr = await SecureStore.getItemAsync(STORAGE_KEYS.expiresAt);

  if (!accessToken || !refreshToken || !expiresAtStr) return null;

  const expiresAt = Number(expiresAtStr);
  // Refresh if within 5 minutes of expiry
  if (Date.now() < expiresAt - 5 * 60 * 1000) {
    return accessToken;
  }

  return refreshAccessToken(refreshToken);
}

async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: SPOTIFY_CLIENT_ID,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    await clearTokens();
    return null;
  }

  const data = await res.json();
  const expiresAt = Date.now() + data.expires_in * 1000;

  await SecureStore.setItemAsync(STORAGE_KEYS.accessToken, data.access_token);
  await SecureStore.setItemAsync(STORAGE_KEYS.expiresAt, String(expiresAt));
  if (data.refresh_token) {
    await SecureStore.setItemAsync(STORAGE_KEYS.refreshToken, data.refresh_token);
  }

  return data.access_token;
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEYS.accessToken);
  await SecureStore.deleteItemAsync(STORAGE_KEYS.refreshToken);
  await SecureStore.deleteItemAsync(STORAGE_KEYS.expiresAt);
}

export async function isLoggedIn(): Promise<boolean> {
  const token = await getValidAccessToken();
  return token !== null;
}
