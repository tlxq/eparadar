import { useState } from 'react';
import { Share } from 'react-native';

import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import { ON_WEB } from '@/lib/platform';
import { showToast } from '@/store/toast';

async function exportMyData(): Promise<string> {
  const { data, error } = await supabase.rpc('export_my_data');
  if (error) throw error;
  return JSON.stringify(data, null, 2);
}

async function shareMyData(): Promise<void> {
  const json = await exportMyData();
  if (ON_WEB) {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = t('export.fileName');
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ title: t('export.title'), message: json });
}

export function useDataExport() {
  const [exporting, setExporting] = useState(false);

  async function run() {
    setExporting(true);
    try {
      await shareMyData();
    } catch (err) {
      showToast({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setExporting(false);
    }
  }

  return { exporting, run };
}
