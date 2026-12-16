import axios from 'axios';

import {
  apiRequest,
  setAuthToken,
  testBackendConnection,
} from '../src/api/http';
import {
  fetchArticle,
  fetchCommunityArticles,
  fetchCommunityMemberLeaderboard,
  fetchDiscoverCommunities,
  fetchQuestionAnswers,
  fetchRecommendedArticles,
  login,
  register,
} from '../src/api/services';
import { useSettingsStore } from '../src/state/settingsStore';

function axiosResponse<T>(status: number, data: T) {
  return { status, data } as unknown as Awaited<
    ReturnType<typeof axios.request>
  >;
}

function axiosHttpError(status: number, data: unknown) {
  return {
    isAxiosError: true,
    response: { status, data },
  };
}

describe('real backend (http mode, axios)', () => {
  let requestMock: jest.Mock;

  beforeEach(async () => {
    requestMock = jest.spyOn(axios, 'request') as unknown as jest.Mock;
    useSettingsStore.getState().resetSettings();
    await setAuthToken(null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('按配置的 baseURL 发请求并拼接查询参数', async () => {
    useSettingsStore.getState().setBackendMode('http');
    useSettingsStore.getState().setApiBaseUrl('http://example.test/api/v1');
    requestMock.mockResolvedValue(axiosResponse(200, [{ id: 'a1' }]));

    await fetchCommunityArticles({ limit: 5, cursor: '2' });

    expect(requestMock).toHaveBeenCalledTimes(1);
    const config = requestMock.mock.calls[0][0];
    expect(config.url).toBe(
      'http://example.test/api/v1/community/works?limit=5&cursor=2',
    );
    expect(config.method).toBe('GET');
    expect(config.timeout).toBe(15000);
  });

  it('切换后端模式后走 HTTP，错误体映射为消息', async () => {
    useSettingsStore.getState().setBackendMode('http');
    requestMock.mockRejectedValue(
      axiosHttpError(409, { code: 'phone_exists', message: '该手机号已注册' }),
    );

    await expect(
      register({
        phone: '13800138099',
        nickname: '新跑者',
        password: 'password123',
      }),
    ).rejects.toThrow('该手机号已注册');
  });

  it('登录保存 token，后续请求自动带 Authorization', async () => {
    useSettingsStore.getState().setBackendMode('http');
    requestMock
      .mockResolvedValueOnce(
        axiosResponse(200, {
          signedIn: true,
          user: { id: 'u1', nickname: '林一' },
          token: 'tok-1',
          permissions: [],
        }),
      )
      .mockResolvedValueOnce(
        axiosResponse(200, {
          article: { id: 'a1' },
          author: { id: 'u1' },
          stats: {},
          saved: false,
          liked: false,
          communityName: '跑步',
        }),
      );

    await login({ phone: '13800138000', password: 'feel-demo-123456' });
    await fetchArticle('a1');

    const config = requestMock.mock.calls[1][0];
    expect(config.headers.Authorization).toBe('Bearer tok-1');
  });

  it('测试连接使用传入地址并报告结果', async () => {
    useSettingsStore.getState().setApiBaseUrl('http://wrong.test/api/v1');
    requestMock.mockResolvedValue(
      axiosResponse(200, { signedIn: false, user: null }),
    );

    const result = await testBackendConnection('http://ok.test/api/v1');

    expect(result.ok).toBe(true);
    const config = requestMock.mock.calls[0][0];
    expect(config.url).toBe('http://ok.test/api/v1/session');
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('默认后端地址来自 src/config.ts，重置后恢复默认', () => {
    const state = useSettingsStore.getState();
    state.setApiBaseUrl('http://custom.test/api/v1');
    expect(useSettingsStore.getState().apiBaseUrl).toBe(
      'http://custom.test/api/v1',
    );

    state.resetSettings();
    expect(useSettingsStore.getState().apiBaseUrl).toBe(
      'http://139.196.201.132:8080/api/v1',
    );
  });

  it('问题的回答列表请求 /works/{id}/answers 并补查作者', async () => {
    useSettingsStore.getState().setBackendMode('http');
    requestMock
      .mockResolvedValueOnce(
        axiosResponse(200, [
          {
            id: 'an1',
            authorId: 'u3',
            communityId: 'c1',
            title: '回答',
            excerpt: '回答摘要',
            status: 'published',
            publishedAt: '2026-12-15T00:00:00.000Z',
            updatedAt: '2026-12-15T00:00:00.000Z',
            kind: 'answer',
            coverColor: '#000000',
            coverUrl: null,
            durationSeconds: null,
            questionId: 'q1',
            stats: {
              articleId: 'an1',
              views: 0,
              uniqueViews: 0,
              savedBy: 0,
              likes: 0,
            },
          },
        ]),
      )
      .mockResolvedValueOnce(
        axiosResponse(200, {
          user: {
            id: 'u3',
            nickname: '阿岚',
            initial: '岚',
            avatarColor: '#0f9d58',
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

    const list = await fetchQuestionAnswers('q1', { limit: 5 });

    expect(list[0].author.nickname).toBe('阿岚');
    expect(list[0].questionId).toBe('q1');
    expect(requestMock.mock.calls[0][0].url).toBe(
      'http://139.196.201.132:8080/api/v1/works/q1/answers?limit=5',
    );
  });

  it('社区发现与排行使用 v5.3-v5.5 端点', async () => {
    useSettingsStore.getState().setBackendMode('http');
    requestMock
      .mockResolvedValueOnce(axiosResponse(200, []))
      .mockResolvedValueOnce(axiosResponse(200, []));

    await fetchDiscoverCommunities(5);
    await fetchCommunityMemberLeaderboard('c-run', {
      window: '7d',
      limit: 3,
    });

    expect(requestMock.mock.calls[0][0].url).toBe(
      'http://139.196.201.132:8080/api/v1/discover/communities?limit=5',
    );
    expect(requestMock.mock.calls[1][0].url).toBe(
      'http://139.196.201.132:8080/api/v1/communities/c-run/leaderboard/members?window=7d&limit=3',
    );
  });

  it('apiRequest 在 204 时返回 undefined', async () => {
    requestMock.mockResolvedValue(axiosResponse(204, ''));

    await expect(
      apiRequest('/me', { method: 'DELETE' }),
    ).resolves.toBeUndefined();
  });

  it('超时映射为 ApiError（请求超时）', async () => {
    requestMock.mockRejectedValue({ isAxiosError: true, code: 'ECONNABORTED' });

    await expect(apiRequest('/session')).rejects.toThrow('请求超时');
  });

  it('列表补查作者信息，渲染所需 author 不为空', async () => {
    useSettingsStore.getState().setBackendMode('http');
    requestMock
      .mockResolvedValueOnce(
        axiosResponse(200, [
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
        axiosResponse(200, {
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

    const list = await fetchRecommendedArticles();

    expect(list[0].author.nickname).toBe('林间');
    expect(requestMock.mock.calls[1][0].url).toBe(
      'http://139.196.201.132:8080/api/v1/users/u1',
    );
  });
});
