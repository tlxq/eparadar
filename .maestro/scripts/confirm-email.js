const mailpit = 'http://127.0.0.1:54324/api/v1';
const found = json(
  http.get(mailpit + '/search?query=' + encodeURIComponent('to:' + output.email)).body,
);
if (!found.messages || found.messages.length === 0) throw new Error('No mail to ' + output.email);
const message = json(http.get(mailpit + '/message/' + found.messages[0].ID).body);
const code = /\b(\d{6})\b/.exec(message.Text);
if (!code) throw new Error('No 6-digit code in the mail');
output.code = code[1];
