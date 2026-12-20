import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { MINIMUM_AGE } from '@eparadar/legal';

import { PickedAge, todayParts } from '@/components/birth-date-picker';

describe('todayParts', () => {
  it('is today, not a date that depends on the age limit', () => {
    expect(todayParts(new Date(2026, 11, 8))).toEqual({ year: 2026, month: 12, day: 8 });
    expect(todayParts(new Date(2028, 1, 29))).toEqual({ year: 2028, month: 2, day: 29 });
  });

  it('does not start on the year of the minimum age', () => {
    const now = new Date(2026, 11, 8);
    expect(todayParts(now).year).not.toBe(now.getFullYear() - MINIMUM_AGE);
  });
});

describe('PickedAge', () => {
  it('shows the age the picked date gives', async () => {
    const view = await render(
      <PickedAge value={{ year: 2011, month: 12, day: 8 }} picked now={new Date(2026, 11, 8)} />,
    );
    expect(view.getByText('15 år')).toBeTruthy();
  });

  it('shows nothing for a date in the future', async () => {
    const view = await render(
      <PickedAge value={{ year: 2027, month: 1, day: 1 }} picked now={new Date(2026, 11, 8)} />,
    );
    expect(view.queryByText(/år$/)).toBeNull();
  });

  it('asks for a date until one is picked', async () => {
    const view = await render(
      <PickedAge
        value={{ year: 2011, month: 12, day: 8 }}
        picked={false}
        now={new Date(2026, 11, 8)}
      />,
    );
    expect(view.getByText('Välj ditt födelsedatum')).toBeTruthy();
    expect(view.queryByText('15 år')).toBeNull();
  });
});
