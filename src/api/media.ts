import { useMutation, useQuery } from '@tanstack/react-query';

import { fetchMedia, importWork, uploadMedia } from '../mock/services';

export function useMedia(mediaId: string) {
  return useQuery({
    queryKey: ['media', mediaId],
    queryFn: () => fetchMedia(mediaId),
  });
}

export function useUploadMedia() {
  return useMutation({
    mutationFn: (input: { mime: string; size: number; dataUrl?: string }) =>
      uploadMedia(input),
  });
}

export function useImportWork() {
  return useMutation({
    mutationFn: (input: { format: 'markdown' | 'text'; content: string }) =>
      importWork(input),
  });
}
