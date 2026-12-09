import { Avatar } from '@/components/avatar';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { conversationAvatarPath, conversationTitle, type Conversation } from '@/features/chat/api';

type ConversationAvatarProps = {
  conversation: Conversation;
  myUserId: string;
  size?: number;
};

export function ConversationAvatar({ conversation, myUserId, size }: ConversationAvatarProps) {
  const groupPath = conversation.is_group ? conversation.avatar_path : null;

  const { data: groupUrl } = useSignedUrl('group-avatars', groupPath);

  return (
    <Avatar
      name={conversationTitle(conversation, myUserId)}
      imageUrl={groupUrl}
      avatarPath={conversationAvatarPath(conversation, myUserId)}
      size={size}
    />
  );
}
