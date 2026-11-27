import { corsOrigins } from './configure-app';

/**
 * The CORS list is an allowlist, and this pins it.
 *
 * The set of origins that may present a session cookie at all is a security
 * boundary rather than a convenience. Widening it should be a deliberate edit
 * that fails a test, not something that arrives in a diff about something else.
 */
describe('corsOrigins', () => {
  const saved = { ...process.env };

  afterEach(() => {
    process.env = { ...saved };
  });

  it('allows each stiff.ge site that actually exists', () => {
    const origins = corsOrigins();
    expect(origins).toEqual(
      expect.arrayContaining([
        'https://stiff.ge',
        'https://www.stiff.ge',
        'https://game.stiff.ge',
        'https://stage.stiff.ge',
        'https://pre-prod.stiff.ge',
      ]),
    );
  });

  it('allows the game on stiff.co', () => {
    const origins = corsOrigins();
    expect(origins).toEqual(
      expect.arrayContaining(['https://stiff.co', 'https://www.stiff.co']),
    );
  });

  /**
   * The admin and staff panels are gone. Their hosts must not stay trusted:
   * a subdomain nobody serves is a subdomain someone else can take.
   */
  it('no longer allows the removed panels', () => {
    const origins = corsOrigins();
    expect(origins).not.toContain('https://admin.stiff.ge');
    expect(origins).not.toContain('https://staff.stiff.ge');
    expect(origins).not.toContain('https://admin.stiff.co');
  });

  it('does not allow a wildcard or an unserved subdomain', () => {
    const origins = corsOrigins();
    expect(origins).not.toContain('*');
    expect(origins).not.toContain('https://stiff.ge/*');
    expect(origins.some((o) => o.includes('*'))).toBe(false);
    expect(origins).not.toContain('https://api.stiff.ge');
    expect(origins).not.toContain('http://stiff.ge');
  });

  describe('local development', () => {
    it('falls back to the port each app actually runs on', () => {
      delete process.env.FRONTEND_URL;
      delete process.env.GAME_FRONTEND_URL;

      const origins = corsOrigins();
      expect(origins).toEqual(
        expect.arrayContaining([
          'http://localhost:3000',
          'http://localhost:3003',
        ]),
      );
    });
  });

  it('takes the deployed origins from the environment', () => {
    process.env.GAME_FRONTEND_URL = 'https://game.example.test';
    const origins = corsOrigins();
    expect(origins).toContain('https://game.example.test');
  });

  /** Set to the same value twice, the list must not carry it twice. */
  it('deduplicates', () => {
    process.env.FRONTEND_URL = 'https://stiff.ge';
    const origins = corsOrigins();
    expect(origins.filter((o) => o === 'https://stiff.ge')).toHaveLength(1);
    expect(new Set(origins).size).toBe(origins.length);
  });
});
