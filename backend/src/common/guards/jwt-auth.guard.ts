import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { AuthenticatedRequest } from '../types/authenticated-request';
import { UsersService } from '../../users/users.service';

export const SHOP_ACCESS_COOKIE = 'stiff_access';

export interface AccessTokenPayload {
  sub: string;
  role: string;
  aud?: string | string[];
  iss?: string;
}

/**
 * Shop tokens carry no audience. Anything that does was minted for some other
 * origin (the removed staff and admin panels used `stiff-staff` and
 * `stiff-admin`) and must never pass as a shop session, even if the signing
 * secrets happen to match.
 */
function isForeignToken(payload: AccessTokenPayload): boolean {
  const aud = payload.aud;
  return (
    (aud !== undefined && (!Array.isArray(aud) || aud.length > 0)) ||
    payload.iss !== undefined
  );
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;

    // Cookie first (same-site deployments); Authorization: Bearer as the
    // fallback for cross-domain setups where third-party cookies are blocked.
    const token = request.cookies?.[SHOP_ACCESS_COOKIE] ?? bearer;

    if (isPublic) {
      // Best-effort attach so public endpoints can personalize (e.g. myReaction).
      if (token) {
        try {
          const payload = await this.verifyShop(token);
          if (!isForeignToken(payload)) {
            const user = await this.usersService.findById(payload.sub);
            if (user && !user.isBlocked) request.user = user;
          }
        } catch {
          // ignore — route is public
        }
      }
      return true;
    }

    if (!token) throw new UnauthorizedException('Not authenticated');

    let payload: AccessTokenPayload;
    try {
      payload = await this.verifyShop(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (isForeignToken(payload)) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Role comes from the database, never from the token, so a demotion ends
    // an admin's powers at once rather than when the token expires.
    const user = await this.usersService.findById(payload.sub);
    if (!user) throw new UnauthorizedException('User no longer exists');
    if (user.isBlocked) throw new ForbiddenException('Account is blocked');

    request.user = user;
    return true;
  }

  private verifyShop(token: string): Promise<AccessTokenPayload> {
    return this.jwtService.verifyAsync<AccessTokenPayload>(token, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
    });
  }
}
