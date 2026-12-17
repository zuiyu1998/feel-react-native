import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import {
  createWork,
  fetchCommunityArticles,
  fetchQuestionAnswers,
  publishWork,
} from './services';
import type { ListQuery } from './services';

export const questionKeys = {
  all: ['questions'] as const,
  list: () => [...questionKeys.all, 'list'] as const,
  answers: (questionId: string, query?: ListQuery) =>
    [...questionKeys.all, 'answers', questionId, query ?? null] as const,
  infiniteAnswers: (questionId: string, limit: number) =>
    [...questionKeys.all, 'answers-infinite', questionId, limit] as const,
};

/** 问题列表：契约未单独提供 /questions，复用社区作品（已发布）并按 kind=question 过滤。 */
export function useQuestions() {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...questionKeys.list(), scope],
    queryFn: async () => {
      const questions: Awaited<ReturnType<typeof fetchCommunityArticles>> = [];
      let cursor: string | null = null;
      for (let page = 0; page < 20; page += 1) {
        const works = await fetchCommunityArticles({ limit: 50, cursor });
        questions.push(...works.filter(item => item.kind === 'question'));
        if (works.length < 50) {
          break;
        }
        cursor = works[works.length - 1].id;
      }
      return questions;
    },
  });
}

export function useQuestionAnswers(questionId: string, query?: ListQuery) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...questionKeys.answers(questionId, query), scope],
    queryFn: () => fetchQuestionAnswers(questionId, query),
  });
}

export const ANSWER_PAGE_SIZE = 10;

/** 问题详情：回答列表分页（下滑加载更多）；cursor 使用上一页最后一条回答的 id。 */
export function useInfiniteQuestionAnswers(
  questionId: string,
  limit = ANSWER_PAGE_SIZE,
) {
  const scope = useBackendScope();
  return useInfiniteQuery({
    queryKey: [...questionKeys.infiniteAnswers(questionId, limit), scope],
    queryFn: ({ pageParam }) =>
      fetchQuestionAnswers(questionId, {
        limit,
        cursor: pageParam,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: lastPage => {
      if (lastPage.length < limit) {
        return undefined;
      }
      const last = lastPage[lastPage.length - 1];
      return last ? last.id : undefined;
    },
  });
}

async function createAndPublish(input: Parameters<typeof createWork>[0]) {
  const draft = await createWork(input);
  return publishWork(draft.id);
}

/** 提问：创建 question 作品并发布。 */
export function useAskQuestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { title: string; body: string }) =>
      createAndPublish({
        title: input.title,
        body: input.body,
        kind: 'question',
        coverColor: '#2f6fed',
        coverUrl: null,
        durationSeconds: null,
        questionId: null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

/** 写回答：创建 answer 作品（questionId 指向问题）并发布。 */
export function useWriteAnswer(questionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { body: string; title: string }) =>
      createAndPublish({
        title: input.title.slice(0, 100),
        body: input.body,
        kind: 'answer',
        coverColor: '#2f6fed',
        coverUrl: null,
        durationSeconds: null,
        questionId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}
