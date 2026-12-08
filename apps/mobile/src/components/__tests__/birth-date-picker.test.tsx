import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { PickedAge, minimumAgeParts } from '@/components/birth-date-picker';

describe('minimumAgeParts', () => {
  it('is the date exactly 15 years ago', () => {
    expect(minimumAgeParts(new Date(2026, 11, 8))).toEqual({ year: 2011, month: 12, day: 8 });
  });

  it('falls back to the last day when the day does not exist then', () => {
    expect(minimumAgeParts(new Date(2028, 1, 29))).toEqual({ year: 2013, month: 2, day: 28 });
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
