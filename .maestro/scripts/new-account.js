const stamp = typeof PICTURE_STAMP === 'undefined' ? String(Date.now()) : PICTURE_STAMP;
output.email = 'ny' + stamp + '@test.se';
output.username = 'ny_' + stamp;
