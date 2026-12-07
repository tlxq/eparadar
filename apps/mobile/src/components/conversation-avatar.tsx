import { Avatar } from '@/components/avatar';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { conversationAvatarUrl, conversationTitle, type Conversation } from '@/lib/api';

type ConversationAvatarProps = {
  conversation: Conversation;
  myUserId: string;
  size?: number;
};

export function ConversationAvatar({ conversation, myUserId, size }: ConversationAvatarProps) {
  const groupPath = conversation.is_group ? conversation.avatar_path : null;

  const { data: signedUrl } = useSignedUrl('group-avatars', groupPath);

  const imageUrl = groupPath ? signedUrl : conversationAvatarUrl(conversation, myUserId);

  return (
    <Avatar name={conversationTitle(conversation, myUserId)} imageUrl={imageUrl} size={size} />
  );
}
