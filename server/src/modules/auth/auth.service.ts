import { eq, and } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { users } from '../../db/schema/users.js';
import { refreshTokens } from '../../db/schema/refresh-tokens.js';
import { userSettings } from '../../db/schema/user-settings.js';
import { oauthAccounts } from '../../db/schema/oauth-accounts.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { signAccessToken, signRefreshToken, hashToken } from './jwt.service.js';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../utils/errors.js';

export async function signup(email: string, password: string, name: string) {
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    throw new ConflictError('Пользователь с таким email уже существует');
  }

  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(users)
    .values({ email, passwordHash, name })
    .returning({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl });

  await db.insert(userSettings).values({ userId: user.id });

  const accessToken = signAccessToken(user.id);
  const refresh = signRefreshToken(user.id);
  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: refresh.hash,
    expiresAt: refresh.expiresAt,
  });

  return { user, accessToken, refreshToken: refresh.token };
}

export async function login(email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user || !user.passwordHash) {
    throw new UnauthorizedError('Неверный email или пароль');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Неверный email или пароль');
  }

  const accessToken = signAccessToken(user.id);
  const refresh = signRefreshToken(user.id);
  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: refresh.hash,
    expiresAt: refresh.expiresAt,
  });

  return {
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl },
    accessToken,
    refreshToken: refresh.token,
  };
}

export async function logout(refreshTokenValue: string | undefined) {
  if (refreshTokenValue) {
    const hash = hashToken(refreshTokenValue);
    await db.delete(refreshTokens).where(eq(refreshTokens.tokenHash, hash));
  }
}

export async function refreshSession(refreshTokenValue: string) {
  const hash = hashToken(refreshTokenValue);
  const [stored] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hash))
    .limit(1);

  if (!stored || stored.expiresAt < new Date()) {
    if (stored) {
      await db.delete(refreshTokens).where(eq(refreshTokens.id, stored.id));
    }
    throw new UnauthorizedError('Refresh token недействителен');
  }

  // Rotate: delete old, create new
  await db.delete(refreshTokens).where(eq(refreshTokens.id, stored.id));

  const [user] = await db
    .select({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, stored.userId))
    .limit(1);

  if (!user) {
    throw new NotFoundError('Пользователь не найден');
  }

  const accessToken = signAccessToken(user.id);
  const newRefresh = signRefreshToken(user.id);
  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: newRefresh.hash,
    expiresAt: newRefresh.expiresAt,
  });

  return { user, accessToken, refreshToken: newRefresh.token };
}

export async function getMe(userId: string) {
  const [user] = await db
    .select({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw new NotFoundError('Пользователь не найден');
  }
  return user;
}

export async function findOrCreateOAuthUser(
  provider: string,
  providerUserId: string,
  providerEmail: string | null,
  providerName: string,
  providerAvatar: string | null,
) {
  // Check if oauth account already linked
  const [existingOAuth] = await db
    .select()
    .from(oauthAccounts)
    .where(
      and(
        eq(oauthAccounts.provider, provider),
        eq(oauthAccounts.providerUserId, providerUserId),
      ),
    )
    .limit(1);

  if (existingOAuth) {
    // Login existing user
    const [user] = await db
      .select({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl })
      .from(users)
      .where(eq(users.id, existingOAuth.userId))
      .limit(1);

    if (!user) throw new NotFoundError('Пользователь не найден');

    const accessToken = signAccessToken(user.id);
    const refresh = signRefreshToken(user.id);
    await db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: refresh.hash,
      expiresAt: refresh.expiresAt,
    });

    return { user, accessToken, refreshToken: refresh.token, isNew: false };
  }

  // Check if email matches an existing user → suggest link
  if (providerEmail) {
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, providerEmail))
      .limit(1);

    if (existingUser) {
      // Auto-link: create oauth_account for existing user
      await db.insert(oauthAccounts).values({
        userId: existingUser.id,
        provider,
        providerUserId,
        providerEmail,
      });

      const user = {
        id: existingUser.id,
        email: existingUser.email,
        name: existingUser.name,
        avatarUrl: existingUser.avatarUrl,
      };

      const accessToken = signAccessToken(user.id);
      const refresh = signRefreshToken(user.id);
      await db.insert(refreshTokens).values({
        userId: user.id,
        tokenHash: refresh.hash,
        expiresAt: refresh.expiresAt,
      });

      return { user, accessToken, refreshToken: refresh.token, isNew: false };
    }
  }

  // Create new user
  const [user] = await db
    .insert(users)
    .values({
      email: providerEmail,
      name: providerName,
      avatarUrl: providerAvatar,
    })
    .returning({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl });

  await db.insert(userSettings).values({ userId: user.id });

  await db.insert(oauthAccounts).values({
    userId: user.id,
    provider,
    providerUserId,
    providerEmail,
  });

  const accessToken = signAccessToken(user.id);
  const refresh = signRefreshToken(user.id);
  await db.insert(refreshTokens).values({
    userId: user.id,
    tokenHash: refresh.hash,
    expiresAt: refresh.expiresAt,
  });

  return { user, accessToken, refreshToken: refresh.token, isNew: true };
}
