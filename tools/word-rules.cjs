const L = String.raw`\p{L}`;
const start = (words) => `(?<![${L}{])(?:${words})`;
const whole = (words) => `(?<![${L}{-])(?:${words})(?![${L}}])`;

const rules = [
  { pattern: start('position'), use: 'plats', not: 'position' },
  { pattern: start('spökläge'), use: 'Synlig / Gömd, Göm dig / Visa dig', not: 'Spökläge' },
  { pattern: 'dela min plats', use: 'Synlig / Gömd, Göm dig / Visa dig', not: 'Dela min plats' },
  { pattern: 'slå på gömd', use: 'Göm dig', not: 'Slå på Gömd' },
  { pattern: start('spärra'), use: 'Blockera, Avblockera', not: 'Spärra' },
  { pattern: whole('godkänn'), use: 'Acceptera', not: 'Godkänn' },
  { pattern: start('avvis'), use: 'Neka', not: 'Avvisa' },
  { pattern: start('notifikation'), use: 'Aviseringar', not: 'Notifikationer' },
  { pattern: start('sekretess'), use: 'Integritet', not: 'Sekretess' },
  { pattern: whole('e?mail(?:en|et|s)?'), use: 'e-post (the address), mejl (a message)' },
  { pattern: start('avatar'), use: 'profilbild in Profil, bild on the map', not: 'avatar' },
  {
    pattern: whole('mobilen|mobilens|enheten|enhetens'),
    use: 'telefonen',
    not: 'mobilen, enheten',
  },
  { pattern: 'försök igen', use: 'Testa igen', not: 'Försök igen' },
  { pattern: start('kärran'), use: 'bil', not: 'kärran' },
  { pattern: start('kompis'), use: 'polare', not: 'kompisar' },
  {
    pattern: whole('post|posta|postar|postade|postat|posten|posts'),
    use: 'inlägg, Dela',
    not: 'post, Posta',
  },
  { pattern: whole('placera|släpp'), use: 'Sätt ut', not: 'Placera, Släpp' },
  { pattern: whole('spots?'), use: 'pin', not: 'spot' },
  { pattern: whole('bygge|bygget|byggen'), use: 'projekt', not: 'bygge' },
  { pattern: whole('pingar|pinga|pingade|pingat'), use: 'säger till', not: 'pingar' },
  { pattern: '!', use: 'no exclamation marks', message: 'No exclamation marks' },
  { pattern: whole('just nu'), use: 'no filler', message: 'No filler "just nu"' },
  { pattern: whole('när du vill'), use: 'no filler', message: 'No filler "när du vill"' },
  { pattern: whole('när som helst'), use: 'no filler', message: 'No filler "när som helst"' },
  { pattern: '["“„]', use: 'Swedish quotes ”…”', message: 'Use Swedish quotes ”…”' },
  { pattern: '\\s…', use: 'no space before …', message: 'No space before an ellipsis' },
  {
    pattern: String.raw`\.\.\.`,
    use: '…',
    message: 'Use the ellipsis character … instead of three dots',
  },
  { pattern: start('ännu'), use: 'än', not: 'ännu' },
  { pattern: 'håll inne', use: 'håll in', not: 'håll inne' },
  { pattern: start('funka'), use: 'fungerar', not: 'funkar' },
  { pattern: 'det gick inte att', use: 'Kunde inte …', not: 'Det gick inte att' },
  { pattern: whole('pinnen|pinen'), use: 'the pin by its name in ”…”', not: 'pinnen, pinen' },
  {
    pattern: '^\\s*(?:ok|ja|nej)\\s*$',
    use: 'a verb (Spara, Radera, Stäng …)',
    message: 'No "OK", "Ja" or "Nej" as an action',
  },
];

const message = (rule) =>
  rule.message
    ? `${rule.message} (docs/ux.md › Words)`
    : `Use "${rule.use}", not "${rule.not}" (docs/ux.md › Words)`;

const wordRules = rules.map((rule) => ({
  ...rule,
  pattern: rule.pattern.replace(/ /g, String.raw`\s+`),
  message: message(rule),
}));

const selector = (rule, valuePath) => `[${valuePath}=/${rule.pattern}/iu]`;

const restrictedSyntax = (nodeSelectors, except) =>
  wordRules.flatMap((rule) =>
    nodeSelectors.map(({ node, valuePath }) => ({
      selector: `${node}${selector(rule, valuePath)}${except ? `:not(${except})` : ''}`,
      message: rule.message,
    })),
  );

const jsonText = [{ node: ':matches(Member, Element)', valuePath: 'value.value' }];
const tsText = [
  { node: 'Literal', valuePath: 'value' },
  { node: 'TemplateElement', valuePath: 'value.cooked' },
];
const astroText = [
  { node: 'JSXText', valuePath: 'value' },
  { node: 'Literal', valuePath: 'value' },
  { node: 'TemplateElement', valuePath: 'value.cooked' },
];

module.exports = { jsonText, tsText, astroText, restrictedSyntax };
