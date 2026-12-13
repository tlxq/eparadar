import { describe, expect, it, jest } from '@jest/globals';

import {
  buildModerationItems,
  commentReportTarget,
  messageReportTarget,
  spotPhotoReportTarget,
} from '@/features/moderation/use-moderation-items';
import { useReportSheetStore } from '@/store/report-sheet';

const target = { type: 'profile', id: 'u1', userId: 'u1', name: 'Kim' } as const;

describe('buildModerationItems', () => {
  it('returns report then block', () => {
    const items = buildModerationItems({ report: target }, async () => true);
    expect(items.map((item) => item.label)).toEqual(['Rapportera', 'Blockera']);
    expect(items[1].destructive).toBe(true);
  });

  it('opens the report sheet', () => {
    const items = buildModerationItems({ report: target }, async () => true);
    items[0].onPress();
    expect(useReportSheetStore.getState().target).toEqual(target);
  });

  it('runs a custom report action instead of opening the sheet', () => {
    useReportSheetStore.setState({ target: null });
    const onReport = jest.fn();
    const items = buildModerationItems({ report: target, onReport }, async () => true);
    items[0].onPress();
    expect(onReport).toHaveBeenCalledTimes(1);
    expect(useReportSheetStore.getState().target).toBeNull();
  });

  it('blocks and calls onBlocked only when blocked', async () => {
    const onBlocked = jest.fn();
    const blockPerson = jest.fn<(id: string, name: string | null) => Promise<boolean>>();
    blockPerson.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const items = buildModerationItems({ report: target, onBlocked }, blockPerson);
    await items[1].onPress();
    expect(onBlocked).not.toHaveBeenCalled();
    await items[1].onPress();
    expect(blockPerson).toHaveBeenCalledWith('u1', 'Kim');
    expect(onBlocked).toHaveBeenCalledTimes(1);
  });

  it('supports custom labels, disabled and block only', () => {
    const items = buildModerationItems(
      {
        report: target,
        reportLabel: 'Rapportera post',
        blockLabel: 'Blockera Kim',
        disabled: true,
      },
      async () => true,
    );
    expect(items.map((item) => item.label)).toEqual(['Rapportera post', 'Blockera Kim']);
    expect(items.every((item) => item.disabled)).toBe(true);
    const only = buildModerationItems({ report: target, blockOnly: true }, async () => true);
    expect(only.map((item) => item.label)).toEqual(['Blockera']);
  });

  it('has no block item without a user', () => {
    const items = buildModerationItems(
      { report: { type: 'spot', id: 's1', userId: null, name: null } },
      async () => true,
    );
    expect(items).toHaveLength(1);
  });
});

describe('messageReportTarget', () => {
  it('falls back to the translated person word', () => {
    expect(messageReportTarget({ id: 'm1', sender_id: 'u2' })).toEqual({
      type: 'message',
      id: 'm1',
      userId: 'u2',
      name: 'personen',
    });
  });

  it('gives a message the same block item as a post', async () => {
    const blockPerson = jest.fn<(id: string, name: string | null) => Promise<boolean>>();
    blockPerson.mockResolvedValue(true);
    const items = buildModerationItems(
      {
        report: messageReportTarget({ id: 'm1', sender_id: 'u2', sender: { display_name: 'Kim' } }),
      },
      blockPerson,
    );
    expect(items.map((item) => item.label)).toEqual(['Rapportera', 'Blockera']);
    await items[1].onPress();
    expect(blockPerson).toHaveBeenCalledWith('u2', 'Kim');
  });
});

describe('spotPhotoReportTarget', () => {
  it('gives the photo menu both report and block', () => {
    const report = spotPhotoReportTarget({ id: 'p1', author_id: 'u2' });
    expect(report).toEqual({ type: 'spot_photo', id: 'p1', userId: 'u2', name: null });
    const items = buildModerationItems({ report }, async () => true);
    expect(items.map((item) => item.label)).toEqual(['Rapportera', 'Blockera']);
  });

  it('names the author when known', () => {
    expect(
      spotPhotoReportTarget({ id: 'p1', author_id: 'u2', author: { display_name: 'Kim' } }).name,
    ).toBe('Kim');
  });
});

describe('commentReportTarget', () => {
  it('reports the comment and its author', () => {
    expect(
      commentReportTarget({ id: 'c1', author_id: 'u2', author: { display_name: 'Kim' } }),
    ).toEqual({ type: 'comment', id: 'c1', userId: 'u2', name: 'Kim' });
  });
});
