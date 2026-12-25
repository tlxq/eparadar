export const autoplay = ({ calm, held, touched, played }) => {
  if (touched || played) return 'none';
  if (calm) return 'now';
  return held ? 'wait' : 'none';
};

export const shut = ({ live, calm, held }) => live && !calm && !held;
