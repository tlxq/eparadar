import { PICTURE_NOW } from '@/lib/picture-run';
import { AGO_JUST_NOW, AGO_STEPS, MINUTE_MS } from '@/lib/time';
import { t } from '@/i18n';

export const MAP_LABEL_SCRIPT = `
var PICTURE_NOW = ${JSON.stringify(PICTURE_NOW)};
function nowMs() { return PICTURE_NOW === null ? Date.now() : PICTURE_NOW; }
var AGO_STEPS = ${JSON.stringify(AGO_STEPS)};
function agoText(ms) {
  if (ms < ${MINUTE_MS}) return ${JSON.stringify(AGO_JUST_NOW)};
  var step = AGO_STEPS.filter(function (s) { return s.below === null || ms < s.below; })[0];
  var count = Math.floor(ms / step.unit);
  return ${JSON.stringify(t('time.ago'))}.replace('{{count}}', count).replace('{{unit}}', count === 1 ? step.one : step.many);
}
function shortStatus(text, max) {
  var t = String(text == null ? '' : text).replace(/\\s+/g, ' ').trim();
  if (t.length <= max) return t;
  var head = t.slice(0, max + 1);
  var space = head.lastIndexOf(' ');
  var cut = space > max * 0.5 ? head.slice(0, space) : t.slice(0, max);
  return cut.replace(/[\\s,.;:-]+$/, '') + '…';
}
function labelParts(name, ageMs, stale, driving) {
  var extra = stale ? agoText(ageMs) : driving ? ${JSON.stringify(t('mapLabels.driving'))} : '';
  return { name: String(name == null ? '' : name), extra: extra };
}
var PRIORITY = { me: 7, person: 6, spot: 5, meet: 4, drop: 3 };
function labelPriority(classNames) {
  var best = 0;
  String(classNames).split(/\\s+/).forEach(function (c) {
    if (PRIORITY[c] && PRIORITY[c] > best) best = PRIORITY[c];
  });
  return best;
}
function rectsOverlap(a, b, gap) {
  return a.left < b.right + gap && a.right + gap > b.left && a.top < b.bottom + gap && a.bottom + gap > b.top;
}
function hiddenLabels(items, obstacles, gap, sameNameReach) {
  var order = items.map(function (item, index) { return { item: item, index: index }; });
  order.sort(function (a, b) { return b.item.prio - a.item.prio || a.index - b.index; });
  var kept = [];
  var hidden = [];
  order.forEach(function (entry) {
    var item = entry.item;
    var blocked = obstacles.some(function (o) {
      return o.owner !== item.owner && rectsOverlap(item.rect, o.rect, 0);
    }) || kept.some(function (k) {
      if (rectsOverlap(item.rect, k.rect, gap)) return true;
      if (!item.name || item.name !== k.name) return false;
      var dx = (item.rect.left + item.rect.right - k.rect.left - k.rect.right) / 2;
      var dy = (item.rect.top + item.rect.bottom - k.rect.top - k.rect.bottom) / 2;
      return Math.hypot(dx, dy) < sameNameReach;
    });
    if (blocked) hidden.push(item.id);
    else kept.push(item);
  });
  return hidden;
}
`;
