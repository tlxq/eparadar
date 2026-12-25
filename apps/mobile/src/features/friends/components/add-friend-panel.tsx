import { useState } from 'react';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';

import { Button } from '@/components/button';
import { SearchField } from '@/components/search-field';
import { PolareLinkCard } from '@/features/friends/components/polare-link-card';
import { findPolare } from '@/features/friends/api';
import { isUsername, normalizeUsername, sharePolareLink } from '@/features/friends/polare-link';
import { useProfile } from '@/hooks/use-profile';
import { t } from '@/i18n';
import { getErrorMessage } from '@/lib/errors';
import { ON_WEB } from '@/lib/platform';

export function AddFriendPanel({ qrSize }: { qrSize?: number }) {
  const { data: profile } = useProfile();
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const search = useMutation({
    mutationFn: findPolare,
    onSuccess: (person, username) => {
      if (person) router.push(`/person/${person.id}`);
      else setMessage(t('addFriend.notFound', { username }));
    },
    onError: (error) => setMessage(getErrorMessage(error)),
  });

  function submit() {
    const username = normalizeUsername(query);
    if (!username) return;
    if (!isUsername(username)) {
      setMessage(t('addFriend.notFound', { username }));
      return;
    }
    search.mutate(username);
  }

  return (
    <>
      <SearchField
        label={t('addFriend.searchLabel')}
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          setMessage(null);
        }}
        onSubmitEditing={submit}
        error={message}
      />
      <Button
        label={t('addFriend.search')}
        icon="magnifying-glass"
        loading={search.isPending}
        disabled={!normalizeUsername(query)}
        onPress={submit}
      />
      <Button
        label={t('addFriend.shareLink')}
        icon="share-network"
        variant="secondary"
        disabled={!profile?.username}
        onPress={() => profile?.username && void sharePolareLink(profile.username)}
      />
      {ON_WEB ? null : (
        <Button
          label={t('words.scanCode')}
          icon="scan"
          variant="secondary"
          onPress={() => router.push('/friends/scan')}
        />
      )}
      <PolareLinkCard qrSize={qrSize} />
    </>
  );
}
