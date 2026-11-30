import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AnalyticsService } from '../analytics/analytics.service';
import { AuthService } from '../auth/auth.service';
import { TokenService } from '../auth/token.service';
import { CartItem } from '../cart/cart-item.entity';
import { CartService } from '../cart/cart.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ProductsService } from '../products/products.service';
import { UsersService } from '../users/users.service';
import { TasksService } from './tasks.service';

/**
 * Scheduled jobs.
 *
 * `@nestjs/schedule` fires every `@Cron` on every process that boots, so the
 * API runs as exactly one instance (see `fly.toml`). What these tests hold is
 * that each job does its work and never throws into the scheduler.
 */
describe('TasksService scheduling', () => {
  let service: TasksService;
  let tokenService: { purgeStale: jest.Mock };
  let productsService: { openScheduledDrops: jest.Mock };

  beforeEach(async () => {
    tokenService = { purgeStale: jest.fn().mockResolvedValue(0) };
    productsService = { openScheduledDrops: jest.fn().mockResolvedValue(0) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: TokenService, useValue: tokenService },
        {
          provide: AuthService,
          useValue: { purgeStaleEmailTokens: jest.fn().mockResolvedValue(0) },
        },
        {
          provide: UsersService,
          useValue: { deleteStaleUnverified: jest.fn().mockResolvedValue(0) },
        },
        {
          provide: AnalyticsService,
          useValue: {
            snapshotDay: jest.fn().mockResolvedValue({ date: '2026-09-05' }),
          },
        },
        {
          provide: NotificationsService,
          useValue: {
            notify: jest.fn(),
            recentlyNotifiedUserIds: jest.fn().mockResolvedValue(new Set()),
          },
        },
        {
          provide: getRepositoryToken(CartItem),
          useValue: {
            createQueryBuilder: jest.fn(() => {
              const qb: Record<string, jest.Mock> = {};
              for (const m of [
                'select',
                'addSelect',
                'where',
                'groupBy',
                'having',
              ]) {
                qb[m] = jest.fn(() => qb);
              }
              qb.getRawMany = jest.fn().mockResolvedValue([]);
              return qb;
            }),
          },
        },
        {
          provide: CartService,
          useValue: { purgeStaleGuestCarts: jest.fn().mockResolvedValue(0) },
        },
        { provide: ProductsService, useValue: productsService },
      ],
    }).compile();

    service = module.get(TasksService);
  });

  const jobs: [string, () => Promise<void>][] = [];

  beforeEach(() => {
    jobs.length = 0;
    jobs.push(
      ['purgeStaleTokens', () => service.purgeStaleTokens()],
      ['openScheduledDrops', () => service.openScheduledDrops()],
      ['deleteStaleUnverified', () => service.deleteStaleUnverified()],
      ['purgeStaleGuestCarts', () => service.purgeStaleGuestCarts()],
      ['abandonedCartReminders', () => service.abandonedCartReminders()],
      ['snapshotYesterday', () => service.snapshotYesterday()],
    );
  });

  it('does the work', async () => {
    await service.purgeStaleTokens();
    expect(tokenService.purgeStale).toHaveBeenCalled();

    await service.openScheduledDrops();
    expect(productsService.openScheduledDrops).toHaveBeenCalled();
  });

  /**
   * An unhandled rejection inside a `@Cron` handler takes the process down.
   * Every job has to swallow its own failure and log it instead.
   */
  it('never lets a job throw into the scheduler', async () => {
    tokenService.purgeStale.mockRejectedValue(new Error('database gone'));
    productsService.openScheduledDrops.mockRejectedValue(
      new Error('database gone'),
    );
    for (const [, run] of jobs) {
      await expect(run()).resolves.toBeUndefined();
    }
  });
});
