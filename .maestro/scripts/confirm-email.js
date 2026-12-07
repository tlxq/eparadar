const mailpit = 'http://127.0.0.1:54324/api/v1';
const found = json(
  http.get(mailpit + '/search?query=' + encodeURIComponent('to:' + output.email)).body,
);
if (!found.messages || found.messages.length === 0)
  throw new Error('Inget mejl till ' + output.email);
const message = json(http.get(mailpit + '/message/' + found.messages[0].ID).body);
const link = /http:\/\/127\.0\.0\.1:54321\/auth\/v1\/verify\?[^\s)\]>"]+/.exec(message.Text);
if (!link) throw new Error('Ingen bekräftelselänk i mejlet');
http.get(link[0].replace(/&amp;/g, '&'));
