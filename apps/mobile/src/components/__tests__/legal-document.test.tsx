import { describe, expect, it } from '@jest/globals';
import { communityRules, privacyPolicy, safety, sectionId, termsOfUse } from '@eparadar/legal';
import { render } from '@testing-library/react-native';

import { LegalDocumentView } from '@/components/legal-document';
import { t } from '@/i18n';

describe('LegalDocumentView', () => {
  it('lists every section as a link above the text', async () => {
    const view = await render(<LegalDocumentView doc={privacyPolicy} />);
    expect(view.getByText(t('legalDocument.contents'))).toBeTruthy();
    const links = view.getAllByRole('link');
    expect(links).toHaveLength(privacyPolicy.sections.length);
    for (const section of privacyPolicy.sections) {
      expect(view.getAllByText(section.heading)).toHaveLength(2);
    }
  });
});

describe('sectionId', () => {
  it('turns Swedish headings into plain anchors', () => {
    expect(sectionId('Vem som ansvarar')).toBe('vem-som-ansvarar');
    expect(sectionId('Rättslig grund')).toBe('rattslig-grund');
    expect(sectionId('Hur länge vi sparar, och var?')).toBe('hur-lange-vi-sparar-och-var');
  });

  it('gives each section of a document its own anchor', () => {
    for (const doc of [privacyPolicy, termsOfUse, communityRules, safety]) {
      const ids = doc.sections.map((section) => sectionId(section.heading));
      expect(ids.every((id) => id.length > 0)).toBe(true);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
