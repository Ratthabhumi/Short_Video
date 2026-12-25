import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

export const KANIT = 'Kanit';

const THAI = 'U+02D7, U+0303, U+0331, U+0E01-0E5B, U+200C-200D, U+25CC';

// Bundled Google Font files, so a render never depends on the network.
for (const weight of ['800', '900']) {
  loadFont({family: KANIT, weight, url: staticFile(`fonts/kanit-latin-${weight}-normal.woff2`)});
  loadFont({
    family: KANIT,
    weight,
    unicodeRange: THAI,
    url: staticFile(`fonts/kanit-thai-${weight}-normal.woff2`),
  });
}
