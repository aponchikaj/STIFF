import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtAuthGuard, SHOP_ACCESS_COOKIE } from './jwt-auth.guard';
import type { UsersService } from '../../users/users.service';
import type { User } from '../../users/user.entity';

const SECRET = 'test-access-secret';

const adminUser = {
  id: 'admin-1',
  role: 'admin',
  isBlocked: false,
} as User;

const shopUser = {
  id: 'user-1',
  role: 'user',
  isBlocked: false,
} as User;

const blockedUser = {
  id: 'user-2',
  role: 'user',
  isBlocked: true,
} as User;

/** Route metadata, keyed the way the real decorators set it. */
type RouteMeta = Partial<Record<string, unknown>>;

function contextFor(
  cookies: Record<string, string>,
  headers: Record<string, string> = {},
): { context: ExecutionContext; request: { user?: User } } {
  const request: Record<string, unknown> & { user?: User } = {
    cookies,
    method: 'GET',
    headers,
    url: '/api/orders',
    originalUrl: '/api/orders',
  };
  const context = {
    getType: () => 'http',
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

function buildGuard(meta: RouteMeta = {}) {
  const reflector = {
    getAllAndOverride: (key: string) => meta[key],
  } as unknown as Reflector;

  const jwtService = new JwtService({});
  const configService = {
    get: (key: string) => ({ JWT_ACCESS_SECRET: SECRET })[key],
  } as unknown as ConfigService;

  const users = [adminUser, shopUser, blockedUser];
  const usersService = {
    findById: (id: string) =>
      Promise.resolve(users.find((u) => u.id === id) ?? null),
  } as unknown as UsersService;

  return new JwtAuthGuard(reflector, jwtService, configService, usersService);
}

function shopToken(sub = shopUser.id, role = 'user'): string {
  return new JwtService({}).sign(
    { sub, role },
    { secret: SECRET, expiresIn: '5m' },
  );
}

/** Shaped like the tokens the removed admin and staff panels minted. */
function foreignToken(audience: string): string {
  return new JwtService({}).sign(
    { sub: adminUser.id, role: 'admin' },
    { secret: SECRET, audience, issuer: audience, expiresIn: '5m' },
  );
}

describe('JwtAuthGuard', () => {
  it('admits a shop session from the cookie', async () => {
    const { context, request } = contextFor({
      [SHOP_ACCESS_COOKIE]: shopToken(),
    });
    await expect(buildGuard().canActivate(context)).resolves.toBe(true);
    expect(request.user).toBe(shopUser);
  });

  it('admits a shop session from the Bearer header', async () => {
    const { context, request } = contextFor(
      {},
      { authorization: `Bearer ${shopToken()}` },
    );
    await expect(buildGuard().canActivate(context)).resolves.toBe(true);
    expect(request.user).toBe(shopUser);
  });

  /** The admin role lives on an ordinary shop account. */
  it('attaches an admin account so @Roles("admin") can judge it', async () => {
    const { context, request } = contextFor({
      [SHOP_ACCESS_COOKIE]: shopToken(adminUser.id, 'admin'),
    });
    await expect(buildGuard().canActivate(context)).resolves.toBe(true);
    expect(request.user).toBe(adminUser);
  });

  it('refuses a request with no session', async () => {
    const { context } = contextFor({});
    await expect(buildGuard().canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuses a token signed with another secret', async () => {
    const forged = new JwtService({}).sign(
      { sub: adminUser.id, role: 'admin' },
      { secret: 'not-the-secret', expiresIn: '5m' },
    );
    const { context } = contextFor({ [SHOP_ACCESS_COOKIE]: forged });
    await expect(buildGuard().canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuses a blocked account', async () => {
    const { context } = contextFor({
      [SHOP_ACCESS_COOKIE]: shopToken(blockedUser.id),
    });
    await expect(buildGuard().canActivate(context)).rejects.toThrow(
      'Account is blocked',
    );
  });

  /**
   * The staff and admin panels are gone, but tokens they minted may still be
   * in a browser. Even with a shared secret, none may pass as a shop session.
   */
  it.each(['stiff-admin', 'stiff-staff'])(
    'refuses a %s token presented as a shop session',
    async (audience) => {
      const { context } = contextFor({
        [SHOP_ACCESS_COOKIE]: foreignToken(audience),
      });
      await expect(buildGuard().canActivate(context)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    },
  );

  describe('on a @Public() route', () => {
    const meta = { [IS_PUBLIC_KEY]: true };

    it('lets an anonymous request through', async () => {
      const { context, request } = contextFor({});
      await expect(buildGuard(meta).canActivate(context)).resolves.toBe(true);
      expect(request.user).toBeUndefined();
    });

    it('personalises when a shop session is present', async () => {
      const { context, request } = contextFor({
        [SHOP_ACCESS_COOKIE]: shopToken(),
      });
      await expect(buildGuard(meta).canActivate(context)).resolves.toBe(true);
      expect(request.user).toBe(shopUser);
    });

    it('ignores an invalid token instead of failing', async () => {
      const { context, request } = contextFor({
        [SHOP_ACCESS_COOKIE]: 'garbage',
      });
      await expect(buildGuard(meta).canActivate(context)).resolves.toBe(true);
      expect(request.user).toBeUndefined();
    });

    it('does not attach a foreign token as the user', async () => {
      const { context, request } = contextFor({
        [SHOP_ACCESS_COOKIE]: foreignToken('stiff-admin'),
      });
      await expect(buildGuard(meta).canActivate(context)).resolves.toBe(true);
      expect(request.user).toBeUndefined();
    });
  });
});
