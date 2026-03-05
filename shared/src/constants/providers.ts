export const OAuthProvider = {
  GOOGLE: 'google',
  VKID: 'vkid',
} as const;

export type OAuthProviderType = (typeof OAuthProvider)[keyof typeof OAuthProvider];

export const OAUTH_PROVIDERS = [OAuthProvider.GOOGLE, OAuthProvider.VKID] as const;
