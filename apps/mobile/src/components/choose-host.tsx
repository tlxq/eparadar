import { ActionSheet } from '@/components/action-sheet';
import { useChooseStore } from '@/store/choose';

export function ChooseHost() {
  const request = useChooseStore((state) => state.request);
  const visible = useChooseStore((state) => state.visible);
  const hide = useChooseStore((state) => state.hide);
  const answer = useChooseStore((state) => state.answer);

  return (
    <ActionSheet
      visible={visible}
      title={request?.title}
      actions={(request?.options ?? []).map((option, index) => ({
        ...option,
        onPress: () => answer(index, request ?? undefined),
      }))}
      onClose={hide}
      onCancel={() => answer(null)}
    />
  );
}
