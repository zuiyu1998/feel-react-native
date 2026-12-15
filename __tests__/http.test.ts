import {
  apiRequest,
  setAuthToken,
  testBackendConnection,
} from '../src/api/http';
import {
  fetchArticle,
  fetchCommunityArticles,
  fetchRecommendedArticles,
  login,
  register,
} from '../src/api/services';
import { useSettingsStore } from '../src/state/settingsStore';

type MockResponse = {
  ok: boolean;
  status: number;
  text: () => Promise<string>;
};

function mockResponse(status: number, body: unknown): MockResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  };
}

describe('real backend (http mode)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    useSettingsStore.getState().resetSettings();
    await setAuthToken(null);
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  it('按配置的 baseURL 发请求并拼接查询参数', async () => {
    useSettingsStore.getState().setBackendMode('http');
    useSettingsStore.getState().setApiBaseUrl('http://example.test/api/v1');
    const fetchMock = jest
      .fn()
      .mockResolvedValue(mockResponse(200, [{ id: 'a1' }]));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await fetchCommunityArticles({ limit: 5, cursor: '2' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'http://example.test/api/v1/community/works?limit=5&cursor=2',
    );
    expect(init.method).toBe('GET');
  });

  it('切换后端模式后走 HTTP，错误体映射为消息', async () => {
    useSettingsStore.getState().setBackendMode('http');
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(
        mockResponse(409, { code: 'phone_exists', message: '该手机号已注册' }),
      ) as unknown as typeof fetch;

    await expect(
      register({ phone: '13800138099', nickname: '新跑者' }),
    ).rejects.toThrow('该手机号已注册');
  });

  it('登录保存 token，后续请求自动带 Authorization', async () => {
    useSettingsStore.getState().setBackendMode('http');
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        mockResponse(200, {
          signedIn: true,
          user: { id: 'u1', nickname: '林一' },
          token: 'tok-1',
          permissions: [],
        }),
      )
      .mockResolvedValueOnce(
        mockResponse(200, {
          article: { id: 'a1' },
          author: { id: 'u1' },
          stats: {},
          saved: false,
          liked: false,
          communityName: '跑步',
        }),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await login('13800138000');
    await fetchArticle('a1');

    const headers = fetchMock.mock.calls[1][1].headers as Record<
      string,
      string
    >;
    expect(headers.Authorization).toBe('Bearer tok-1');
  });

  it('测试连接使用传入地址并报告结果', async () => {
    useSettingsStore.getState().setApiBaseUrl('http://wrong.test/api/v1');
    const fetchMock = jest
      .fn()
      .mockResolvedValue(mockResponse(200, { signedIn: false, user: null }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await testBackendConnection('http://ok.test/api/v1');

    expect(result.ok).toBe(true);
    expect(fetchMock.mock.calls[0][0]).toBe('http://ok.test/api/v1/session');
  });

  it('列表补查作者信息，渲染所需 author 不为空', async () => {
    useSettingsStore.getState().setBackendMode('http');
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        mockResponse(200, [
          {
            id: 'a1',
            authorId: 'u1',
            communityId: 'c1',
            title: '标题',
            excerpt: '摘要',
            status: 'published',
            publishedAt: '2026-12-15T00:00:00.000Z',
            updatedAt: '2026-12-15T00:00:00.000Z',
            kind: 'article',
            coverColor: '#000000',
            coverUrl: null,
            durationSeconds: null,
            stats: {
              articleId: 'a1',
              views: 0,
              uniqueViews: 0,
              savedBy: 0,
              likes: 0,
            },
          },
        ]),
      )
      .mockResolvedValueOnce(
        mockResponse(200, {
          user: {
            id: 'u1',
            nickname: '林间',
            initial: '林',
            avatarColor: '#F97316',
            communityId: 'c1',
            lastActiveAt: '2026-12-15T00:00:00.000Z',
            commentCount: 0,
            repliesReceived: 0,
            nicknameChangedAt: null,
            role: 'member',
          },
          badges: [],
          totalBadges: 0,
          connected: false,
          alreadyReacted: false,
          communityName: '跑步',
        }),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const list = await fetchRecommendedArticles();

    expect(list[0].author.nickname).toBe('林间');
    expect(fetchMock.mock.calls[1][0]).toBe(
      'http://10.0.2.2:8080/api/v1/users/u1',
    );
  });

  it('apiRequest 在 204 时返回 undefined', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(
        mockResponse(204, undefined),
      ) as unknown as typeof fetch;

    await expect(
      apiRequest('/me', { method: 'DELETE' }),
    ).resolves.toBeUndefined();
  });
});
