import crypto from 'crypto';
import { config } from '../../../config.js';

interface VkTokenResponse {
  access_token: string;
  user_id: number;
  email?: string;
}

interface VkUserProfile {
  id: number;
  first_name: string;
  last_name: string;
  photo_200?: string;
}

export function getVkAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: config.VK_CLIENT_ID,
    redirect_uri: config.VK_REDIRECT_URI,
    display: 'page',
    scope: 'email',
    response_type: 'code',
    state,
    v: '5.131',
  });
  return `https://oauth.vk.com/authorize?${params}`;
}

export async function exchangeVkCode(code: string): Promise<VkTokenResponse> {
  const res = await fetch(
    `https://oauth.vk.com/access_token?${new URLSearchParams({
      client_id: config.VK_CLIENT_ID,
      client_secret: config.VK_CLIENT_SECRET,
      redirect_uri: config.VK_REDIRECT_URI,
      code,
    })}`,
  );
  if (!res.ok) throw new Error(`VK token exchange failed: ${res.status}`);
  return res.json() as Promise<VkTokenResponse>;
}

export async function getVkUserProfile(
  accessToken: string,
  userId: number,
): Promise<VkUserProfile> {
  const res = await fetch(
    `https://api.vk.com/method/users.get?${new URLSearchParams({
      user_ids: String(userId),
      fields: 'photo_200',
      access_token: accessToken,
      v: '5.131',
    })}`,
  );
  if (!res.ok) throw new Error(`VK users.get failed: ${res.status}`);
  const data = (await res.json()) as { response: VkUserProfile[] };
  return data.response[0];
}

export function generateOAuthState(): string {
  return crypto.randomBytes(32).toString('hex');
}
