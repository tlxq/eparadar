export type Mail = {
  from: string;
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
};

export const MailColors = { text: '#10131A', muted: '#5B6472' };

export async function sendMail(resendKey: string, mail: Mail): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resendKey}` },
      body: JSON.stringify(mail),
    });
    if (!response.ok) console.error('resend send failed', response.status, await response.text());
    return response.ok;
  } catch (err) {
    console.error('resend send failed', err);
    return false;
  }
}
