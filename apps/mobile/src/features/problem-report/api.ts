import { appVersion, deviceName } from '@/features/problem-report/context';
import { uploadProblemScreenshot } from '@/lib/image-upload';
import { supabase } from '@/lib/supabase';

export async function reportProblem(input: {
  userId: string;
  message: string;
  screen: string;
  screenshotUri: string | null;
}) {
  const screenshotPath = input.screenshotUri
    ? await uploadProblemScreenshot(input.userId, input.screenshotUri)
    : undefined;
  const { error } = await supabase.rpc('report_problem', {
    p_message: input.message,
    p_screen: input.screen,
    p_app_version: appVersion(),
    p_device: deviceName(),
    p_screenshot_path: screenshotPath,
  });
  if (error) throw error;
}
