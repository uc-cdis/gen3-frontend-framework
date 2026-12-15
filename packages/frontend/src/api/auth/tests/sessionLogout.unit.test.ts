import type { NextApiRequest, NextApiResponse } from 'next';
import sessionLogout from '../sessionLogout';

jest.mock('@gen3/core/server', () => ({
  GEN3_FENCE_SERVICE: 'https://fence.example.com',
  GEN3_FENCE_API: 'https://commons.example.com/user',
}));

type ResponseBody = { success?: string; error?: string; redirect?: string };

const makeResponse = () => {
  const response = {
    setHeader: jest.fn(),
    status: jest.fn(),
    json: jest.fn(),
  };
  response.status.mockReturnValue(response);
  response.json.mockReturnValue(response);
  return response as unknown as NextApiResponse<ResponseBody>;
};

describe('sessionLogout API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('only accepts POST', async () => {
    const request = { method: 'GET', headers: {} } as NextApiRequest;
    const response = makeResponse();

    await sessionLogout(request, response);

    expect(response.setHeader).toHaveBeenCalledWith('Allow', 'POST');
    expect(response.status).toHaveBeenCalledWith(405);
    expect(response.json).toHaveBeenCalledWith({ error: 'Method not allowed' });
  });

  it('forwards browser cookies to Fence and clears local auth cookies', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    const request = {
      method: 'POST',
      headers: { cookie: 'fence=session; access_token=token' },
      cookies: { fence: 'session', access_token: 'token' },
    } as unknown as NextApiRequest;
    const response = makeResponse();

    await sessionLogout(request, response);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://fence.example.com/logout',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Cookie: 'fence=session; access_token=token',
        }),
      }),
    );
    expect(response.setHeader).toHaveBeenCalledWith(
      'Set-Cookie',
      expect.arrayContaining([
        expect.stringContaining('fence='),
        expect.stringContaining('access_token='),
        expect.stringContaining('credentials_token='),
      ]),
    );
    expect(response.status).toHaveBeenCalledWith(200);
  });

  it('still clears local cookies and succeeds when Fence responds with an error', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });
    const request = {
      method: 'POST',
      headers: {},
      cookies: {},
    } as NextApiRequest;
    const response = makeResponse();

    await sessionLogout(request, response);

    expect(response.setHeader).toHaveBeenCalledWith(
      'Set-Cookie',
      expect.any(Array),
    );
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ success: 'success' });
  });

  it('still clears local cookies and succeeds when Fence is unreachable', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    const request = {
      method: 'POST',
      headers: {},
      cookies: {},
    } as NextApiRequest;
    const response = makeResponse();

    await sessionLogout(request, response);

    expect(response.setHeader).toHaveBeenCalledWith(
      'Set-Cookie',
      expect.any(Array),
    );
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ success: 'success' });
  });

  const fenceRedirect = (location: string | null) => ({
    ok: false,
    status: 302,
    headers: { get: (name: string) => (name === 'location' ? location : null) },
  });

  it('passes a same-site next path to Fence and returns its IdP logout redirect', async () => {
    const idpLogout =
      'https://auth.example.com/realms/public/protocol/openid-connect/logout?client_id=gen3&post_logout_redirect_uri=https%3A%2F%2Fportal.example.com%2F';
    global.fetch = jest.fn().mockResolvedValue(fenceRedirect(idpLogout));
    const request = {
      method: 'POST',
      headers: {},
      cookies: { fence: 'session' },
      body: { next: '/commons/' },
    } as unknown as NextApiRequest;
    const response = makeResponse();

    await sessionLogout(request, response);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://fence.example.com/logout?next=%2Fcommons%2F',
      expect.objectContaining({ redirect: 'manual' }),
    );
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({
      success: 'success',
      redirect: idpLogout,
    });
  });

  it("ignores Fence's plain redirect to next on its own origin", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(fenceRedirect('https://commons.example.com/'));
    const request = {
      method: 'POST',
      headers: {},
      cookies: {},
      body: { next: '/' },
    } as unknown as NextApiRequest;
    const response = makeResponse();

    await sessionLogout(request, response);

    expect(response.json).toHaveBeenCalledWith({ success: 'success' });
  });

  describe('NEXT_PUBLIC_GEN3_API_TARGET', () => {
    const env = process.env as Record<string, string | undefined>;
    const original = {
      NODE_ENV: env.NODE_ENV,
      NEXT_PUBLIC_GEN3_API_TARGET: env.NEXT_PUBLIC_GEN3_API_TARGET,
    };
    const target = 'https://remote-commons.example.org';

    const logout = async () => {
      global.fetch = jest.fn().mockResolvedValue(fenceRedirect(`${target}/`));
      const request = {
        method: 'POST',
        headers: {},
        cookies: {},
        body: { next: '/' },
      } as unknown as NextApiRequest;
      const response = makeResponse();
      await sessionLogout(request, response);
      return response;
    };

    beforeEach(() => {
      env.NEXT_PUBLIC_GEN3_API_TARGET = target;
    });

    afterEach(() => {
      for (const [key, value] of Object.entries(original)) {
        if (value === undefined) delete env[key];
        else env[key] = value;
      }
    });

    it("ignores Fence's redirect to the proxy target in development", async () => {
      env.NODE_ENV = 'development';
      const response = await logout();
      expect(response.json).toHaveBeenCalledWith({ success: 'success' });
    });

    it('is not consulted outside development', async () => {
      env.NODE_ENV = 'production';
      const response = await logout();
      expect(response.json).toHaveBeenCalledWith({
        success: 'success',
        redirect: `${target}/`,
      });
    });
  });

  it.each([
    ['an absolute URL', 'https://evil.example.com/'],
    ['a protocol-relative URL', '//evil.example.com/'],
    ['a backslash path', '/\\evil.example.com'],
    ['a non-string', 42],
  ])('does not pass %s as next to Fence', async (_label, next) => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    const request = {
      method: 'POST',
      headers: {},
      cookies: {},
      body: { next },
    } as unknown as NextApiRequest;
    const response = makeResponse();

    await sessionLogout(request, response);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://fence.example.com/logout',
      expect.anything(),
    );
  });

  it.each([
    ['no Location header', null],
    ['a non-http Location', 'javascript:alert(1)'],
  ])(
    'returns no redirect when Fence answers with %s',
    async (_label, location) => {
      global.fetch = jest.fn().mockResolvedValue(fenceRedirect(location));
      const request = {
        method: 'POST',
        headers: {},
        cookies: {},
      } as unknown as NextApiRequest;
      const response = makeResponse();

      await sessionLogout(request, response);

      expect(response.json).toHaveBeenCalledWith({ success: 'success' });
    },
  );
});
