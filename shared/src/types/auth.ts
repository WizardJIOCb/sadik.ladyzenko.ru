import type { OAuthProviderType } from '../constants/providers.js';

export interface AuthResponse {
  user: {
    id: string;
    email: string | null;
    name: string;
    avatarUrl: string | null;
  };
}

export interface OAuthConnection {
  provider: OAuthProviderType;
  providerEmail: string | null;
  connected: boolean;
  createdAt: string | null;
}
