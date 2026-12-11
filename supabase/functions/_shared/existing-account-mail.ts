const APP = 'https://app.eparadar.se';

export function existingAccountMail(): { subject: string; html: string; text: string } {
  const login = `${APP}/login`;
  const forgot = `${APP}/forgot-password`;
  return {
    subject: 'Du har redan ett konto på epaRadar',
    text: [
      'Du har redan ett konto på epaRadar',
      '',
      'Någon försökte skapa ett nytt konto med den här e-posten, men den har redan ett konto. Logga in med din e-post och ditt lösenord.',
      '',
      `Logga in: ${login}`,
      `Glömt lösenordet? ${forgot}`,
      '',
      'Var det inte du kan du strunta i mejlet. Ditt konto är kvar som förut.',
    ].join('\n'),
    html: `<!doctype html>
<html lang="sv">
  <body style="margin: 0; padding: 24px; background: #0b0e14; font-family: Arial, Helvetica, sans-serif; color: #e8ecf4">
    <div style="max-width: 480px; margin: 0 auto; background: #151a24; border-radius: 16px; padding: 32px">
      <h1 style="margin: 0 0 12px; font-size: 22px">Du har redan ett konto</h1>
      <p style="margin: 0 0 24px; font-size: 16px; line-height: 1.5">
        Någon försökte skapa ett nytt konto med den här e-posten, men den har redan ett konto på epaRadar.
        Logga in med din e-post och ditt lösenord.
      </p>
      <p style="margin: 0 0 16px">
        <a href="${login}" style="display: inline-block; padding: 12px 24px; border-radius: 12px; background: #ff8a3d; color: #0b0e14; font-weight: bold; text-decoration: none">Logga in</a>
      </p>
      <p style="margin: 0 0 24px; font-size: 16px">
        <a href="${forgot}" style="color: #e8ecf4">Glömt lösenordet?</a>
      </p>
      <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #9aa4b8">
        Var det inte du kan du strunta i mejlet. Ditt konto är kvar som förut.
      </p>
    </div>
  </body>
</html>`,
  };
}
