import { Screen } from '../components/Screen';
import type { RootStackScreenProps } from '../navigation/types';
import { CommunityView } from './CommunityView';

export function CommunityDetailScreen({
  route,
}: RootStackScreenProps<'CommunityDetail'>) {
  return (
    <Screen>
      <CommunityView communityId={route.params.communityId} />
    </Screen>
  );
}
