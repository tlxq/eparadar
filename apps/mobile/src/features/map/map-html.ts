import { alpha, Colors, MapColors } from '@eparadar/theme/colors';
import { MapPalette } from '@eparadar/theme/map';
import { LgfSign } from '@eparadar/theme/sign';

import { MAP_LABEL_SCRIPT } from '@/features/map/map-labels';
import { MAPLIBRE_CSS, MAPLIBRE_JS } from '@/features/map/maplibre-inline.generated';
import {
  buildingPaint,
  LIGHT_PALETTE,
  MAP_PITCH,
  mapLightAndSky,
  mapStyleUrl,
  markerTheme,
  NIGHT_PALETTE,
  type MapScheme,
} from '@/features/map/map-style';
import { FRESH_MS } from '@/features/map/freshness';
import { PICTURE_NOW, PICTURE_RUN } from '@/lib/app-env';
import { MINUTE_MS } from '@/lib/time';
import { glyphIcon, MEETUP_ICON } from '@/features/map/map-icons';
import { t } from '@/i18n';

const SWEDEN_CENTER = { lat: 62.0, lng: 15.0, zoom: 4 };
const LONG_PRESS_MS = 450;
const MOVING_FRESH_MS = 3 * MINUTE_MS;
const STALE_MS = 30 * MINUTE_MS;
const RING_MS = FRESH_MS;
const TIMER_LOW_MS = 30 * MINUTE_MS;
const STREET_ZOOM = 13;
const TOWN_ZOOM = 9.5;

const STATUS_MAX_CHARS = 44;

const NIGHT = Colors.dark;
const MAP_BG = MapColors.background;
const DUSK_PALETTE = MapPalette.dusk;

const ICON_PIN = glyphIcon('map-pin', 'fill', Colors.dark.brand);
const ICON_CAM = glyphIcon('camera', 'regular', 'currentColor');
const ICON_GHOST = glyphIcon('ghost', 'fill', 'currentColor');

export function buildMapHtml(scheme: MapScheme) {
  const isLight = scheme === 'light';
  const M = markerTheme(scheme);
  const pageBg = isLight ? LIGHT_PALETTE.land : MAP_BG;
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>${MAPLIBRE_CSS}</style>
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; background: ${pageBg}; }
    body { font-family: Inter, -apple-system, Roboto, sans-serif; -webkit-tap-highlight-color: transparent; }
    .maplibregl-ctrl-attrib { background: ${isLight ? alpha(Colors.light.background, 0.7) : alpha(MAP_BG, 0.7)} !important; }
    .maplibregl-ctrl-attrib a, .maplibregl-ctrl-attrib-inner { color: ${isLight ? Colors.light.textSecondary : NIGHT.textSecondary} !important; font-size: 9px; }
    .maplibregl-ctrl-attrib-button { filter: ${isLight ? 'none' : 'invert(1)'}; }
    .maplibregl-ctrl-bottom-left { bottom: var(--inset-bottom, 0px); }
    body.placing .maplibregl-ctrl-bottom-left { bottom: calc(var(--inset-bottom, 0px) + 56px); }
    .mk { display: flex; align-items: center; justify-content: center; pointer-events: auto; }
    .mk.spot, .mk.meet, .mk.drop { z-index: 2; }
    .mk.pin { z-index: 4; }
    #center-pin {
      position: fixed; left: 50%; z-index: 5; display: none; pointer-events: none; width: 48px; height: 48px;
      top: calc(var(--inset-top, 0px) + (100% - var(--inset-top, 0px) - var(--inset-bottom, 0px)) / 2);
      transform: translate(-50%, -100%); transition: transform 120ms ease-out;
    }
    body.placing #center-pin { display: block; }
    body.placing.moving #center-pin { transform: translate(-50%, calc(-100% - 8px)); }
    .photo-pin {
      position: relative; width: 46px; height: 46px; border-radius: 12px; border: 2.5px solid ${M.frame};
      background: ${M.surface}; box-shadow: 0 0 0 2px ${M.edge}, 0 6px 16px ${M.shadow}; transform: rotate(-4deg);
    }
    .photo-pin .clip {
      position: absolute; inset: 0; border-radius: 9px; overflow: hidden;
      display: flex; align-items: center; justify-content: center;
    }
    .photo-pin img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .photo-pin::after {
      content: ''; position: absolute; left: 50%; top: 100%; transform: translateX(-50%);
      border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 7px solid ${M.frame};
    }
    .z-town .photo-pin { width: 34px; height: 34px; border-radius: 9px; border-width: 2px; }
    .z-town .photo-pin .clip { border-radius: 7px; }
    .pdot { width: 12px; height: 12px; border-radius: 3px; background: ${M.frame}; box-shadow: 0 0 0 2px ${M.edge}; }
    .mk.person { z-index: 3; }
    .mk.me { z-index: 1; }
    .below {
      position: absolute; top: 100%; left: 50%; transform: translateX(-50%); margin-top: 5px; white-space: nowrap;
    }
    .status-bubble {
      position: absolute; bottom: 100%; left: 50%; transform: translate(-50%, -8px); width: max-content; max-width: 150px;
      background: ${M.bubbleBg}; color: ${M.bubbleInk}; font-size: 11px; font-weight: 700; padding: 5px 9px; border-radius: 12px;
      text-align: center; line-height: 1.25; overflow-wrap: break-word; word-break: normal; box-shadow: 0 4px 12px ${M.shadow};
    }
    .status-bubble::after {
      content: ''; position: absolute; left: 50%; top: 100%; transform: translateX(-50%);
      border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 6px solid ${M.bubbleBg};
    }
    .lgf-sign {
      position: absolute; top: -9px; right: -13px; width: 30px; height: 28px; pointer-events: none;
      filter: drop-shadow(0 2px 4px ${M.shadow});
    }
    .lgf-sign .hex { fill: ${LgfSign.red}; }
    .lgf-sign .tri { fill: ${LgfSign.orange}; }
    .lgf-sign .pill { fill: ${NIGHT.text}; stroke: ${NIGHT.background}; stroke-width: 4; }
    .lgf-sign .dots { fill: ${NIGHT.background}; }
    .z-town .lgf-sign { top: -7px; right: -11px; width: 26px; height: 24px; }
    .bubble { position: relative; width: 48px; height: 48px; }
    .z-town .bubble { width: 34px; height: 34px; }
    .ring {
      position: absolute; inset: 0; border-radius: 50%; border: 0;
      background: ${M.surface}; overflow: hidden; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 0 0 2px ${M.edge}, 0 6px 16px ${M.shadow};
    }
    .ring.live { border: 3px solid ${M.accent}; }
    .z-town .ring.live { border-width: 2.5px; }
    .ring img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .initials { color: ${M.onAvatar}; font-weight: 800; font-size: 15px; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
    .photo-pin .initials { background: ${M.surface}; color: ${M.ink}; text-transform: uppercase; }
    .z-town .initials { font-size: 12px; }
    .dot {
      width: 14px; height: 14px; border-radius: 50%; background: ${M.inkSoft};
      box-shadow: 0 0 0 2px ${M.edge};
    }
    .dot.live { background: ${M.accent}; box-shadow: 0 0 0 2px ${M.edge}, 0 0 10px ${M.accent}; }
    .dot.many {
      width: 22px; height: 22px; background: ${M.ink}; color: ${M.onInk}; font-size: 11px; font-weight: 800;
      display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 2px ${M.edge}, 0 4px 10px ${M.shadow};
    }
    .label {
      font-size: 11px; font-weight: 700; color: ${M.ink};
      text-shadow: ${M.labelShadow};
    }
    .label .ago { color: ${M.inkSoft}; }
    .is-stale .bubble, .is-stale .dot { opacity: 0.45; filter: grayscale(0.6); }
    .car { position: relative; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; }
    .car svg { width: 46px; height: 46px; filter: drop-shadow(0 0 8px ${M.accent}) drop-shadow(0 4px 8px ${M.shadow}); transition: transform 0.4s ease; }
    .z-town .car { width: 34px; height: 34px; }
    .z-town .car svg { width: 34px; height: 34px; }
    .me .bubble { width: 58px; height: 58px; }
    .z-town .me .bubble { width: 42px; height: 42px; }
    .z-region .me .bubble { width: 34px; height: 34px; }
    .me .ring.live { box-shadow: 0 0 0 2px ${M.edge}, 0 0 22px 4px ${M.accent}, 0 6px 16px ${M.shadow}; }
    .me.is-live .bubble::after {
      content: ''; position: absolute; inset: -6px; border-radius: 50%; border: 2px solid ${M.accent};
      animation: pulse 2.4s ease-out infinite;
    }
    .me .initials { font-size: 18px; }
    .z-town .me .initials, .z-region .me .initials { font-size: 13px; }
    .me.is-ghost { opacity: 0.55; }
    .me.is-ghost .ring { box-shadow: 0 0 0 2px ${M.edge}; }
    .ghost-badge {
      position: absolute; right: -4px; bottom: -4px; width: 22px; height: 22px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center; color: ${M.ink};
      background: ${M.pillBg}; border: 1px solid ${M.pillBorder};
    }
    .ghost-badge svg { width: 14px; height: 14px; }
    .me.is-ghost .bubble::after { display: none; }
    .pill {
      font-size: 10.5px; font-weight: 700; color: ${M.ink}; background: ${M.pillBg};
      border: 1px solid ${M.pillBorder}; padding: 4px 8px; border-radius: 999px; display: flex; gap: 5px; align-items: center;
    }
    @keyframes pulse { 0% { transform: scale(0.95); opacity: 0.9; } 100% { transform: scale(1.5); opacity: 0; } }
    .cluster { display: flex; align-items: center; }
    .cluster .ring { position: relative; width: 38px; height: 38px; }
    .cluster .ring.live { border-width: 2.5px; }
    .z-town .cluster .ring { width: 30px; height: 30px; }
    .z-town .cluster .ring.live { border-width: 2px; }
    .cluster .ring + .ring { margin-left: -12px; }
    .z-town .cluster .ring + .ring { margin-left: -10px; }
    .cluster .more { font-weight: 800; font-size: 12px; color: ${M.onInk}; }
    .z-town .cluster .more { font-size: 11px; }
    .tile {
      position: relative; width: 44px; height: 44px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center; background: var(--kc);
      box-shadow: 0 0 0 2.5px ${M.edge}, 0 0 18px var(--kg), 0 6px 14px ${M.shadow};
    }
    .tile svg { width: 100%; height: 100%; }
    .z-town .tile { width: 32px; height: 32px; box-shadow: 0 0 0 2px ${M.edge}, 0 0 14px var(--kg), 0 4px 10px ${M.shadow}; }
    .k-ragg { --kc: ${NIGHT.brand}; --kg: ${isLight ? 'transparent' : alpha(NIGHT.brand, 0.55)}; }
    .k-meet { --kc: ${MapColors.meet}; --kg: ${isLight ? 'transparent' : alpha(MapColors.meet, 0.6)}; }
    .k-warn { --kc: ${NIGHT.warning}; --kg: ${isLight ? 'transparent' : alpha(NIGHT.warning, 0.5)}; }
    .kdot { width: 12px; height: 12px; border-radius: 50%; background: var(--kc); box-shadow: 0 0 0 2px ${M.edge}, 0 0 10px var(--kg); }
    .tile.live { animation: live 1.8s ease-out infinite; }
    @keyframes live { 0% { box-shadow: 0 0 0 2.5px ${M.edge}, 0 0 0 2.5px ${alpha(NIGHT.success, 0.6)}, 0 6px 14px ${M.shadow}; } 100% { box-shadow: 0 0 0 2.5px ${M.edge}, 0 0 0 14px ${alpha(NIGHT.success, 0)}, 0 6px 14px ${M.shadow}; } }
    .count {
      position: absolute; top: -8px; right: -8px; min-width: 18px; padding: 2px 5px; border-radius: 8px;
      background: ${M.success}; color: ${M.onSuccess}; font-size: 10px; font-weight: 800; text-align: center; border: 2px solid ${M.edge};
    }
    .tile .timer { position: absolute; left: -8px; top: -8px; width: calc(100% + 16px); height: calc(100% + 16px); pointer-events: none; }
    .timer rect { fill: none; stroke-width: 3; stroke-linecap: round; }
    .timer .track { stroke: ${M.track}; }
    .timer .left { stroke: ${M.ink}; }
    .timer.low .left { stroke: ${M.accent}; }
    .pin svg { width: 46px; height: 46px; filter: drop-shadow(0 0 ${isLight ? '0' : '10px'} ${alpha(NIGHT.brand, 0.8)}) drop-shadow(0 3px 5px ${M.shadow}); }
    .spot.is-hot::before {
      content: ''; position: absolute; left: 50%; top: 50%; width: 160px; height: 160px; transform: translate(-50%,-50%);
      border-radius: 50%; background: radial-gradient(circle, ${alpha(NIGHT.brand, 0.32)}, ${alpha(NIGHT.brand, 0.08)} 45%, ${alpha(NIGHT.brand, 0)} 70%);
      pointer-events: none; z-index: -1;
    }
    .pill .cam { display: inline-flex; align-items: center; gap: 2px; color: ${M.inkSoft}; }
    .pill .cam svg { width: 13px; height: 13px; }
    .pill .n { background: ${M.success}; color: ${M.onSuccess}; padding: 1px 5px; border-radius: 6px; font-weight: 800; }
    .pill .t { max-width: 120px; overflow: hidden; text-overflow: ellipsis; }
    .press-ring {
      width: 64px; height: 64px; border-radius: 50%; border: 2px solid ${M.accent}; display: flex; align-items: center; justify-content: center;
      animation: pressGrow ${LONG_PRESS_MS}ms ease-out forwards;
    }
    .press-ring::after { content: ''; width: 14px; height: 14px; border-radius: 50%; background: ${M.accent}; }
    @keyframes pressGrow { from { transform: scale(0.4); opacity: 0.3; } to { transform: scale(1); opacity: 1; } }
    ${PICTURE_RUN ? '.me.is-live .bubble::after { animation-play-state: paused; animation-delay: -1.2s; } .tile.live { animation-play-state: paused; animation-delay: -0.9s; }' : ''}
    @media (prefers-reduced-motion: reduce) { .me .bubble::after, .tile.live { animation: none; } #center-pin { transition: none; } .car svg { transition: none; } }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="center-pin">${ICON_PIN}</div>
  <script>${MAPLIBRE_JS}</script>
  <script>
    ${MAP_LABEL_SCRIPT}
    function sendToNative(msg) {
      window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    }

    const SCHEME = '${scheme}';
    const HOLD_MOOD = ${PICTURE_RUN};
    const SHOWN_NOW = ${PICTURE_NOW === null ? 'null' : PICTURE_NOW};
    const LIGHT_PALETTE = ${JSON.stringify(LIGHT_PALETTE)};
    const BUILDING_PAINT = ${JSON.stringify(buildingPaint(scheme))};
    const LIGHT_AND_SKY = ${JSON.stringify(mapLightAndSky(scheme))};

    const map = new maplibregl.Map({
      container: 'map',
      style: '${mapStyleUrl(scheme)}',
      center: [${SWEDEN_CENTER.lng}, ${SWEDEN_CENTER.lat}],
      zoom: ${SWEDEN_CENTER.zoom},
      attributionControl: false,
      locale: {
        'AttributionControl.ToggleAttribution': ${JSON.stringify(t('mapLabels.attribution'))},
        'AttributionControl.MapFeedback': ${JSON.stringify(t('mapLabels.feedback'))},
      },
      pitch: ${MAP_PITCH},
      maxPitch: 60,
    });
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

    const NIGHT_PAINT = {
      background: { 'background-color': '${NIGHT_PALETTE.background}' },
      water: { 'fill-color': '${NIGHT_PALETTE.water}' },
      waterway: { 'line-color': '${NIGHT_PALETTE.water}' },
      landcover_wood: { 'fill-color': '${NIGHT_PALETTE.wood}', 'fill-opacity': 1 },
      landuse_park: { 'fill-color': '${NIGHT_PALETTE.park}' },
      landuse_residential: { 'fill-color': '${NIGHT_PALETTE.residential}', 'fill-opacity': 1 },
      building: { 'fill-color': '${NIGHT_PALETTE.building}' },
      highway_path: { 'line-color': '${NIGHT_PALETTE.path}' },
      highway_minor: { 'line-color': '${NIGHT_PALETTE.minor}' },
      highway_major_casing: { 'line-color': '${NIGHT_PALETTE.background}' },
      highway_major_inner: { 'line-color': '${NIGHT_PALETTE.major}' },
      highway_major_subtle: { 'line-color': '${NIGHT_PALETTE.major}' },
      highway_motorway_casing: { 'line-color': '${NIGHT_PALETTE.background}' },
      highway_motorway_inner: { 'line-color': '${NIGHT_PALETTE.motorway}' },
      highway_motorway_subtle: { 'line-color': '${NIGHT_PALETTE.motorway}' },
      railway: { 'line-color': '${NIGHT_PALETTE.rail}' },
      railway_dashline: { 'line-color': '${NIGHT_PALETTE.background}' },
      railway_minor: { 'line-color': '${NIGHT_PALETTE.rail}' },
      railway_transit: { 'line-color': '${NIGHT_PALETTE.rail}' },
    };
    const DUSK_PAINT = {
      background: { 'background-color': '${DUSK_PALETTE.background}' },
      water: { 'fill-color': '${DUSK_PALETTE.water}' },
      waterway: { 'line-color': '${DUSK_PALETTE.water}' },
      landcover_wood: { 'fill-color': '${DUSK_PALETTE.wood}', 'fill-opacity': 0.8 },
      landuse_park: { 'fill-color': '${DUSK_PALETTE.park}' },
      landuse_residential: { 'fill-color': '${DUSK_PALETTE.residential}', 'fill-opacity': 0.6 },
      building: { 'fill-color': '${DUSK_PALETTE.building}' },
      highway_path: { 'line-color': '${DUSK_PALETTE.path}' },
      highway_minor: { 'line-color': '${DUSK_PALETTE.minor}' },
      highway_major_casing: { 'line-color': '${DUSK_PALETTE.background}' },
      highway_major_inner: { 'line-color': '${DUSK_PALETTE.major}' },
      highway_major_subtle: { 'line-color': '${DUSK_PALETTE.major}' },
      highway_motorway_casing: { 'line-color': '${DUSK_PALETTE.background}' },
      highway_motorway_inner: { 'line-color': '${DUSK_PALETTE.motorway}' },
      highway_motorway_subtle: { 'line-color': '${DUSK_PALETTE.motorway}' },
      railway: { 'line-color': '${DUSK_PALETTE.rail}' },
      railway_dashline: { 'line-color': '${DUSK_PALETTE.background}' },
      railway_minor: { 'line-color': '${DUSK_PALETTE.rail}' },
      railway_transit: { 'line-color': '${DUSK_PALETTE.rail}' },
      'road-glow': { 'line-opacity': 0.12 },
    };
    NIGHT_PAINT['road-glow'] = { 'line-opacity': 0.3 };

    function sunAltitude(ms, lat, lng) {
      const rad = Math.PI / 180;
      const d = (ms - 946728000000) / 86400000;
      const M = rad * (357.5291 + 0.98560028 * d);
      const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
      const L = M + C + rad * 102.9372 + Math.PI;
      const e = rad * 23.4397;
      const dec = Math.asin(Math.sin(e) * Math.sin(L));
      const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
      const H = rad * (280.16 + 360.9856235 * d) + rad * lng - ra;
      const phi = rad * lat;
      return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / rad;
    }
    let mood = null;
    function applyMood() {
      if (SCHEME !== 'dark' || !map.isStyleLoaded()) return false;
      const c = map.getCenter();
      const next = !HOLD_MOOD && sunAltitude(Date.now(), c.lat, c.lng) < -0.83 ? 'night' : 'dusk';
      if (next === mood) return false;
      mood = next;
      const paint = next === 'night' ? NIGHT_PAINT : DUSK_PAINT;
      Object.keys(paint).forEach(function (id) { setPaint(id, paint[id]); });
      return true;
    }
    setInterval(applyMood, 5 * 60 * 1000);
    map.on('moveend', function () { if (map.getZoom() < 9) return; applyMood(); });

    let heatCells = [];
    function heatGeoJson() {
      return {
        type: 'FeatureCollection',
        features: heatCells.map(function (cell) {
          return { type: 'Feature', properties: { people: cell.people }, geometry: { type: 'Point', coordinates: [cell.lng, cell.lat] } };
        }),
      };
    }
    function renderHeat() {
      const source = map.getSource('evening-heat');
      if (source) source.setData(heatGeoJson());
    }

    const TEXT_LAYERS = ['water_name', 'highway_name_other', 'highway_name_motorway', 'place_other', 'place_suburb', 'place_village', 'place_town', 'place_city', 'place_city_large', 'place_state', 'place_country_other', 'place_country_minor', 'place_country_major'];

    function setPaint(id, props) {
      if (!map.getLayer(id)) return;
      Object.keys(props).forEach(function (key) {
        try { map.setPaintProperty(id, key, props[key]); } catch (e) {}
      });
    }

    function hideLayers(ids) {
      ids.forEach(function (id) {
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none');
      });
    }

    function applyLightStyle() {
      const P = LIGHT_PALETTE;
      const layers = map.getStyle().layers;
      function paintWhere(test, props) {
        layers.forEach(function (l) { if (test(l)) setPaint(l.id, props); });
      }
      hideLayers(['natural_earth']);
      setPaint('background', { 'background-color': P.land });
      setPaint('landuse_residential', { 'fill-color': P.residential, 'fill-opacity': 1 });
      setPaint('park', { 'fill-color': P.park, 'fill-opacity': 1 });
      setPaint('park_outline', { 'line-color': P.parkEdge, 'line-opacity': 0.6 });
      setPaint('landcover_grass', { 'fill-color': P.park, 'fill-opacity': 0.9 });
      setPaint('landcover_wood', { 'fill-color': P.wood, 'fill-opacity': 0.9 });
      setPaint('landcover_wetland', { 'fill-color': P.park, 'fill-opacity': 0.5 });
      setPaint('landcover_sand', { 'fill-color': P.sand });
      ['landuse_pitch', 'landuse_track', 'landuse_cemetery'].forEach(function (id) {
        setPaint(id, { 'fill-color': P.park, 'fill-opacity': 0.8 });
      });
      ['landuse_hospital', 'landuse_school'].forEach(function (id) {
        setPaint(id, { 'fill-color': P.residential, 'fill-opacity': 0.6 });
      });
      setPaint('water', { 'fill-color': P.water });
      ['waterway_river', 'waterway_other', 'waterway_tunnel'].forEach(function (id) {
        setPaint(id, { 'line-color': P.water });
      });
      setPaint('building', { 'fill-color': P.building, 'fill-outline-color': P.buildingEdge });
      setPaint('road_area_pattern', { 'fill-opacity': 0 });
      paintWhere(function (l) {
        return l.type === 'line' && l['source-layer'] === 'transportation' && l.id.endsWith('casing') && l.id.indexOf('rail') < 0;
      }, { 'line-color': P.casing });
      ['road_', 'bridge_', 'tunnel_'].forEach(function (prefix) {
        ['minor', 'street', 'link', 'service_track', 'path_pedestrian'].forEach(function (kind) {
          setPaint(prefix + kind, { 'line-color': P.road });
        });
        setPaint(prefix + 'secondary_tertiary', { 'line-color': P.roadMid });
        setPaint(prefix + 'trunk_primary', { 'line-color': P.roadMajor });
        setPaint(prefix + 'motorway', { 'line-color': P.motorway });
        setPaint(prefix + 'motorway_link', { 'line-color': P.motorway });
        setPaint(prefix + 'motorway_casing', { 'line-color': P.motorwayEdge });
        setPaint(prefix + 'trunk_primary_casing', { 'line-color': P.majorEdge });
      });
      setPaint('road_path_pedestrian', { 'line-color': P.path });
      paintWhere(function (l) { return /_rail(_hatching)?$/.test(l.id); }, { 'line-color': P.rail });
      hideLayers(['poi_r20', 'poi_r7', 'poi_transit', 'road_one_way_arrow', 'road_one_way_arrow_opposite', 'highway-shield-non-us', 'highway-shield-us-interstate', 'road_shield_us', 'highway-name-path']);
      if (map.getLayer('poi_r1')) {
        map.setLayerZoomRange('poi_r1', 16, 24);
        setPaint('poi_r1', { 'text-color': P.label, 'text-halo-color': P.land, 'icon-opacity': 0.8 });
      }
      paintWhere(function (l) {
        return l.type === 'symbol' && /^(label_|highway-name|water|airport)/.test(l.id);
      }, { 'text-color': P.label, 'text-halo-color': P.halo, 'text-halo-width': 1.6 });
      paintWhere(function (l) { return l.type === 'symbol' && l.id.indexOf('water') === 0; }, { 'text-color': P.waterLabel });
      ['boundary_3', 'boundary_2', 'boundary_disputed'].forEach(function (id) {
        setPaint(id, { 'line-color': P.boundary });
      });
      if (map.getLayer('building')) map.setLayerZoomRange('building', 0, 14.5);
      if (map.getLayer('building-3d')) {
        map.setLayerZoomRange('building-3d', 14, 24);
        setPaint('building-3d', BUILDING_PAINT);
      }
    }

    function applyNightStyle() {
      Object.keys(NIGHT_PAINT).forEach(function (id) { setPaint(id, NIGHT_PAINT[id]); });
      TEXT_LAYERS.forEach(function (id) {
        setPaint(id, { 'text-color': '${NIGHT_PALETTE.label}', 'text-halo-color': '${NIGHT_PALETTE.halo}', 'text-halo-width': 1.4 });
      });
      if (map.getLayer('highway_major_casing')) {
        map.addLayer({
          id: 'road-glow',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'transportation',
          filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '${NIGHT.brand}',
            'line-opacity': 0.22,
            'line-blur': 6,
            'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 8, 3, 14, 14, 18, 40],
          },
        }, 'highway_major_casing');
      }
      if (map.getLayer('building')) {
        map.setLayerZoomRange('building', 0, 14.5);
        map.addLayer({
          id: 'building-3d',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 14,
          paint: BUILDING_PAINT,
        });
      }
    }

    function firstLabelLayer() {
      if (map.getLayer('highway_name_other')) return 'highway_name_other';
      const label = map.getStyle().layers.find(function (l) { return l.type === 'symbol'; });
      return label ? label.id : undefined;
    }

    map.on('style.load', function () {
      if (SCHEME === 'light') applyLightStyle();
      else applyNightStyle();
      try {
        map.setLight(LIGHT_AND_SKY.light);
        map.setSky(LIGHT_AND_SKY.sky);
      } catch (e) {}
      map.addSource('evening-heat', { type: 'geojson', data: heatGeoJson() });
      map.addLayer({
        id: 'evening-heat',
        type: 'heatmap',
        source: 'evening-heat',
        maxzoom: 17,
        paint: {
          'heatmap-weight': ['interpolate', ['linear'], ['get', 'people'], 2, 0.5, 6, 1],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 15, 1.4],
          'heatmap-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 9, 12, 13, 40, 16, 110],
          'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, '${alpha(NIGHT.brand, 0)}', 0.3, '${alpha(NIGHT.brand, 0.25)}', 0.7, '${alpha(NIGHT.brand, 0.5)}', 1, '${alpha(MapColors.heatPeak, 0.7)}'],
          'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 15, 0.85, 17, 0],
        },
      }, firstLabelLayer());
      mood = null;
      applyMood();
    });

    function escapeHtml(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[c];
      });
    }
    function initials(label) {
      return escapeHtml(String(label || '?').split(/\\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join('') || '?');
    }

    function stepFor(zoom) {
      if (zoom >= ${STREET_ZOOM}) return 'street';
      if (zoom >= ${TOWN_ZOOM}) return 'town';
      return 'region';
    }
    let step = stepFor(map.getZoom());
    let selectedKey = null;
    function isSelected(key) { return selectedKey === key && step !== 'region'; }
    function selectPin(key) {
      if (selectedKey === key) return;
      selectedKey = key;
      renderFriends();
      renderMeetups();
      renderSpots();
      renderPosts();
    }
    document.body.classList.add('z-' + step);
    const STACK_PX = { street: 46, town: 34, region: 16 };

    function carTop(color) {
      return '<svg viewBox="0 0 48 48" fill="none"><rect x="13" y="5" width="22" height="38" rx="8" fill="' + color + '"/><rect x="13" y="5" width="22" height="38" rx="8" stroke="${M.frame}" stroke-width="2.5"/><path d="M16.5 15.5h15l-2 6h-11zM17.5 34h13l-1.5-4.5h-10z" fill="${M.glass}" fill-opacity=".85"/><path d="M17 7.5h3M28 7.5h3" stroke="${MapColors.headlight}" stroke-width="2.4" stroke-linecap="round"/></svg>';
    }
    function faceHtml(p) {
      return p.avatarUrl
        ? '<img alt="avatar" src="' + escapeHtml(p.avatarUrl) + '" />'
        : '<span class="initials" style="background:' + escapeHtml(p.fill) + '">' + escapeHtml(p.initial) + '</span>';
    }
    function isDriving(p) {
      const fresh = !p.updatedAt || Date.now() - p.updatedAt < ${MOVING_FRESH_MS};
      return !!p.moving && fresh && !p.ghost;
    }
    function isLive(p) {
      return !p.ghost && !!p.updatedAt && Date.now() - p.updatedAt < ${RING_MS};
    }
    function isStale(p) {
      return !!p.updatedAt && Date.now() - p.updatedAt >= ${STALE_MS};
    }
    function hasActiveStatus(p) {
      return !!p.status && !!p.statusExpiresAt && p.statusExpiresAt > Date.now();
    }
    function statusHtml(p) {
      if (step !== 'street' || !hasActiveStatus(p)) return '';
      return '<span class="status-bubble">' + escapeHtml(shortStatus(p.status, ${STATUS_MAX_CHARS})) + '</span>';
    }
    function signHtml(p) {
      if (step === 'region' || !hasActiveStatus(p)) return '';
      return '<svg class="lgf-sign" viewBox="0 0 116 108" aria-hidden="true">' +
        '<polygon class="hex" points="${LgfSign.hexagon}"/><polygon class="tri" points="${LgfSign.triangle}"/>' +
        '<rect class="pill" x="58" y="74" width="54" height="30" rx="15"/>' +
        '<g class="dots"><circle cx="72" cy="89" r="4.8"/><circle cx="85" cy="89" r="4.8"/><circle cx="98" cy="89" r="4.8"/></g></svg>';
    }
    function friendAria(f) {
      const name = String(f.label || '');
      return hasActiveStatus(f)
        ? ${JSON.stringify(t('mapLabels.friendWithStatus'))}.replace('{{name}}', name).replace('{{status}}', f.status)
        : ${JSON.stringify(t('mapLabels.friend'))}.replace('{{name}}', name);
    }
    function personHtml(p, below, isMe) {
      const live = isLive(p);
      if (step === 'region' && !isMe) return '<div class="dot' + (live ? ' live' : '') + '"></div>';
      const body = isDriving(p) && step !== 'region'
        ? '<div class="car"><span data-heading="' + (p.heading == null ? '' : p.heading) + '">' + carTop('${M.accent}') + '</span></div>'
        : '<div class="bubble"><div class="ring' + (live ? ' live' : '') + '">' + faceHtml(p) + '</div></div>';
      const badge = isMe && p.ghost ? '<span class="ghost-badge">' + ${JSON.stringify(ICON_GHOST)} + '</span>' : '';
      return (isMe ? statusHtml(p) : signHtml(p)) + body + badge + (below || '');
    }
    function applyHeadings(el) {
      el.querySelectorAll('[data-heading]').forEach(function (node) {
        const raw = node.getAttribute('data-heading');
        const svg = node.querySelector('svg');
        if (!svg) return;
        const deg = raw === '' ? 0 : Number(raw) - map.getBearing();
        svg.style.transform = 'rotate(' + deg + 'deg)';
      });
    }

    let friends = [];
    let me = null;
    const friendMarkers = {};
    const clusterMarkers = [];
    let meMarker = null;

    let declutterFrame = 0;
    function scheduleDeclutter() {
      if (declutterFrame) return;
      declutterFrame = requestAnimationFrame(function () { declutterFrame = 0; declutterLabels(); });
    }
    function declutterLabels() {
      const items = [];
      const obstacles = [];
      document.querySelectorAll('.mk').forEach(function (mk, owner) {
        const prio = labelPriority(mk.className);
        mk.querySelectorAll('.bubble, .car, .tile, .photo-pin, .dot, .cluster, .kdot, .pdot').forEach(function (body) {
          obstacles.push({ owner: owner, rect: body.getBoundingClientRect() });
        });
        mk.querySelectorAll('.below, .status-bubble').forEach(function (label) {
          label.style.visibility = '';
          items.push({ id: items.length, el: label, owner: owner, prio: prio, name: label.getAttribute('data-name'), rect: label.getBoundingClientRect() });
        });
      });
      const hidden = hiddenLabels(items, obstacles, 3, 140);
      hidden.forEach(function (id) { items[id].el.style.visibility = 'hidden'; });
    }
    map.on('moveend', scheduleDeclutter);
    new MutationObserver(scheduleDeclutter).observe(document.body, { childList: true, subtree: true });
    map.on('zoomend', scheduleDeclutter);

    function setClasses(el, cls) {
      const keep = Array.prototype.filter.call(el.classList, function (c) { return c.indexOf('maplibregl-') === 0; });
      el.className = cls + (keep.length ? ' ' + keep.join(' ') : '');
    }
    function makeEl(className, html) {
      const el = document.createElement('div');
      el.className = className;
      el.innerHTML = html;
      return el;
    }

    function renderMe() {
      if (!me) {
        if (meMarker) { meMarker.remove(); meMarker = null; }
        return;
      }
      const cls = 'mk person me' + (me.ghost ? ' is-ghost' : '') + (isLive(me) ? ' is-live' : '');
      const html = personHtml(me, '', true);
      if (!meMarker) {
        const el = makeEl(cls, html);
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', ${JSON.stringify(t('mapLabels.me'))});
        el.addEventListener('click', function (e) { e.stopPropagation(); const r = el.getBoundingClientRect(); sendToNative({ type: 'ME_TAP', x: r.left + r.width / 2, y: r.top }); });
        meMarker = new maplibregl.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(map);
      } else {
        const el = meMarker.getElement();
        setClasses(el, cls);
        el.innerHTML = html;
        meMarker.setLngLat([me.lng, me.lat]);
      }
      applyHeadings(meMarker.getElement());
    }

    function clearClusters() {
      while (clusterMarkers.length) clusterMarkers.pop().remove();
    }

    function groupFriends() {
      const reach = STACK_PX[step];
      const placed = [];
      friends.forEach(function (f) {
        const pt = map.project([f.lng, f.lat]);
        const hit = placed.find(function (g) { return Math.hypot(g.x - pt.x, g.y - pt.y) < reach; });
        if (hit) { hit.members.push(f); }
        else { placed.push({ x: pt.x, y: pt.y, members: [f] }); }
      });
      return placed;
    }

    function friendLabel(f) {
      if (!isSelected('friend:' + f.id)) return '';
      const parts = labelParts(f.label, (SHOWN_NOW === null ? Date.now() : SHOWN_NOW) - f.updatedAt, isStale(f), isDriving(f));
      const extra = parts.extra ? ' <span class="ago">· ' + escapeHtml(parts.extra) + '</span>' : '';
      return '<span class="below label" data-name="' + escapeHtml(parts.name) + '">' + escapeHtml(parts.name) + extra + '</span>';
    }

    function renderFriends() {
      clearClusters();
      const groups = groupFriends();
      const solo = {};
      groups.forEach(function (g) {
        if (g.members.length === 1) { solo[g.members[0].id] = g.members[0]; return; }
        const shown = g.members.slice(0, 2);
        const rest = g.members.length - shown.length;
        const html = step === 'region' ? '<div class="dot many">' + g.members.length + '</div>' : '<div class="cluster">' + shown.map(function (f) {
          return '<div class="ring' + (isLive(f) ? ' live' : '') + '">' + faceHtml(f) + '</div>';
        }).join('') + (rest > 0 ? '<div class="ring" style="background:${M.ink}"><span class="more">+' + rest + '</span></div>' : '') +
          '</div>' + (step === 'street' ? '<span class="below label">' + ${JSON.stringify(t('mapLabels.friendsHere'))}.replace('{{count}}', g.members.length) + '</span>' : '');
        const el = makeEl('mk person', html);
        const lngLat = map.unproject([g.x, g.y]);
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          map.easeTo({ center: lngLat, zoom: Math.min(map.getZoom() + 2.5, 18) });
        });
        clusterMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(lngLat).addTo(map));
      });
      Object.keys(friendMarkers).forEach(function (id) {
        if (!solo[id]) { friendMarkers[id].remove(); delete friendMarkers[id]; }
      });
      Object.keys(solo).forEach(function (id) {
        const f = solo[id];
        const cls = 'mk person' + (isStale(f) ? ' is-stale' : '');
        const html = personHtml(f, friendLabel(f), false);
        if (friendMarkers[id]) {
          const el = friendMarkers[id].getElement();
          setClasses(el, cls);
          el.innerHTML = html;
          el.setAttribute('aria-label', friendAria(f));
          friendMarkers[id].setLngLat([f.lng, f.lat]);
        } else {
          const el = makeEl(cls, html);
          el.setAttribute('role', 'button');
          el.setAttribute('aria-label', friendAria(f));
          el.addEventListener('click', function (e) {
            e.stopPropagation();
            const current = friends.find(function (x) { return x.id === id; });
            if (current) map.easeTo({ center: [current.lng, current.lat], zoom: Math.max(map.getZoom(), 15) });
            const r = el.getBoundingClientRect();
            sendToNative({ type: 'FRIEND_TAP', id: id, x: r.left + r.width / 2, y: r.top });
            selectPin('friend:' + id);
          });
          friendMarkers[id] = new maplibregl.Marker({ element: el }).setLngLat([f.lng, f.lat]).addTo(map);
        }
        applyHeadings(friendMarkers[id].getElement());
      });
    }
    setInterval(function () { renderFriends(); renderMe(); }, 60000);

    function timerHtml(item) {
      if (!item.mine || !item.expiresAt || !item.createdAt || step === 'region') return '';
      const total = item.expiresAt - item.createdAt;
      const left = item.expiresAt - Date.now();
      if (total <= 0 || left <= 0) return '';
      const share = Math.max(2, Math.min(100, Math.round((left / total) * 100)));
      return '<svg class="timer' + (left < ${TIMER_LOW_MS} ? ' low' : '') + '" viewBox="0 0 60 60"><rect class="track" x="2" y="2" width="56" height="56" rx="28"/>' +
        '<rect class="left" x="2" y="2" width="56" height="56" rx="28" pathLength="100" stroke-dasharray="' + share + ' 100"/></svg>';
    }
    function tileHtml(kind, icon, inner, live) {
      if (step === 'region') return '<div class="kdot ' + kind + '"></div>';
      return '<div class="tile ' + kind + (live ? ' live' : '') + '">' + icon + (inner || '') + '</div>';
    }

    const meetupMarkers = {};
    function meetupHtml(m) {
      const count = m.interestCount > 0 && step === 'street' ? '<span class="count">' + m.interestCount + '</span>' : '';
      const chip = isSelected('meetup:' + m.id)
        ? '<span class="below pill"><span class="t">' + escapeHtml(m.title) + '</span></span>'
        : '';
      return tileHtml('k-meet', m.icon || ${JSON.stringify(MEETUP_ICON)}, count, m.hereNowCount > 0) + chip;
    }
    function meetupLabel(m) {
      return ${JSON.stringify(t('mapLabels.meetup'))}.replace('{{title}}', m.title);
    }
    let meetups = [];
    function renderMeetups() {
      const ids = meetups.map(function (m) { return m.id; });
      Object.keys(meetupMarkers).forEach(function (id) {
        if (ids.indexOf(id) === -1) { meetupMarkers[id].remove(); delete meetupMarkers[id]; }
      });
      meetups.forEach(function (m) {
        if (meetupMarkers[m.id]) {
          meetupMarkers[m.id].getElement().innerHTML = meetupHtml(m);
          meetupMarkers[m.id].getElement().setAttribute('aria-label', meetupLabel(m));
          meetupMarkers[m.id].setLngLat([m.lng, m.lat]);
          return;
        }
        const el = makeEl('mk meet', meetupHtml(m));
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', meetupLabel(m));
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          sendToNative({ type: 'MEETUP_TAP', id: m.id });
          selectPin('meetup:' + m.id);
        });
        meetupMarkers[m.id] = new maplibregl.Marker({ element: el }).setLngLat([m.lng, m.lat]).addTo(map);
      });
    }

    const spotMarkers = {};
    let spots = [];
    const CAM_MINI = ${JSON.stringify(ICON_CAM)};
    function spotKindClass(sp) {
      return sp.kind === 'varning' ? 'k-warn' : 'k-ragg';
    }
    function spotHtml(sp) {
      const title = '<span class="t">' + escapeHtml(sp.title) + '</span>';
      const chip = sp.kind === 'varning'
        ? title
        : title + (sp.photoCount > 0 ? ' <span class="cam">' + CAM_MINI + sp.photoCount + '</span>' : '') +
          (sp.hereNow > 0 ? ' <span class="n">' + sp.hereNow + '</span>' : '');
      return tileHtml(spotKindClass(sp), sp.icon, timerHtml(sp), false) +
        (isSelected('spot:' + sp.id) ? '<span class="below pill">' + chip + '</span>' : '');
    }
    function spotLabel(sp) {
      return (sp.kind === 'varning' ? ${JSON.stringify(t('mapLabels.warning'))} : ${JSON.stringify(t('mapLabels.ragga'))}).replace('{{title}}', sp.title);
    }
    function renderSpots() {
      const now = Date.now();
      const live = spots.filter(function (sp) { return !sp.expiresAt || sp.expiresAt > now; });
      const ids = live.map(function (sp) { return sp.id; });
      Object.keys(spotMarkers).forEach(function (id) {
        if (ids.indexOf(id) === -1) { spotMarkers[id].remove(); delete spotMarkers[id]; }
      });
      live.forEach(function (sp) {
        const cls = 'mk spot' + (sp.hereNow > 0 && step !== 'region' ? ' is-hot' : '');
        if (spotMarkers[sp.id]) {
          const el = spotMarkers[sp.id].getElement();
          setClasses(el, cls);
          el.innerHTML = spotHtml(sp);
          el.setAttribute('aria-label', spotLabel(sp));
          spotMarkers[sp.id].setLngLat([sp.lng, sp.lat]);
          return;
        }
        const el = makeEl(cls, spotHtml(sp));
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', spotLabel(sp));
        el.addEventListener('click', function (e) { e.stopPropagation(); sendToNative({ type: 'SPOT_TAP', id: sp.id }); selectPin('spot:' + sp.id); });
        spotMarkers[sp.id] = new maplibregl.Marker({ element: el }).setLngLat([sp.lng, sp.lat]).addTo(map);
      });
    }
    setInterval(renderSpots, 30000);

    const postMarkers = {};
    let posts = [];
    function postHtml(pt) {
      if (step === 'region') return '<div class="pdot"></div>';
      const inner = pt.imageUrl
        ? '<img src="' + escapeHtml(pt.imageUrl) + '" alt="" />'
        : '<span class="initials">' + initials(pt.label) + '</span>';
      const chip = isSelected('post:' + pt.id) ? '<span class="below pill" data-name="' + escapeHtml(pt.label) + '">' + escapeHtml(pt.label) + '</span>' : '';
      return '<div class="photo-pin"><div class="clip">' + inner + '</div></div>' + chip;
    }
    function renderPosts() {
      const now = Date.now();
      const live = posts.filter(function (pt) { return pt.expiresAt > now; });
      const ids = live.map(function (pt) { return pt.id; });
      Object.keys(postMarkers).forEach(function (id) {
        if (ids.indexOf(id) === -1) { postMarkers[id].remove(); delete postMarkers[id]; }
      });
      live.forEach(function (pt) {
        if (postMarkers[pt.id]) {
          postMarkers[pt.id].getElement().innerHTML = postHtml(pt);
          postMarkers[pt.id].setLngLat([pt.lng, pt.lat]);
          return;
        }
        const el = makeEl('mk drop', postHtml(pt));
        el.addEventListener('click', function (e) { e.stopPropagation(); sendToNative({ type: 'POST_TAP', id: pt.id }); selectPin('post:' + pt.id); });
        postMarkers[pt.id] = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([pt.lng, pt.lat]).addTo(map);
      });
    }
    setInterval(renderPosts, 60000);

    map.on('zoom', function () {
      const next = stepFor(map.getZoom());
      if (next === step) return;
      document.body.classList.replace('z-' + step, 'z-' + next);
      step = next;
      renderMe();
      renderFriends();
      renderMeetups();
      renderSpots();
      renderPosts();
    });

    let heatNoticed = false;
    function checkHeatInView() {
      if (heatNoticed || !heatCells.length || map.getZoom() < ${TOWN_ZOOM}) return;
      const bounds = map.getBounds();
      const seen = heatCells.some(function (cell) { return bounds.contains([cell.lng, cell.lat]); });
      if (!seen) return;
      heatNoticed = true;
      sendToNative({ type: 'HEAT_IN_VIEW' });
    }
    map.on('moveend', checkHeatInView);

    let draftSpot = null;
    function showDraftSpot(lat, lng) {
      if (draftSpot) draftSpot.remove();
      draftSpot = new maplibregl.Marker({ element: makeEl('mk pin', '${ICON_PIN}'), anchor: 'bottom' }).setLngLat([lng, lat]).addTo(map);
    }
    function clearDraftSpot() {
      if (draftSpot) { draftSpot.remove(); draftSpot = null; }
    }

    let mapPressTimer = null;
    let mapPressStart = null;
    let pressRing = null;
    function cancelMapPress() {
      if (mapPressTimer) { clearTimeout(mapPressTimer); mapPressTimer = null; }
      if (pressRing) { pressRing.remove(); pressRing = null; }
    }
    map.on('touchstart', function (e) {
      cancelMapPress();
      if (placing) return;
      const touches = e.originalEvent && e.originalEvent.touches;
      if (!touches || touches.length !== 1) return;
      const target = e.originalEvent.target;
      if (target && target.closest && target.closest('.mk')) return;
      mapPressStart = e.point;
      const at = e.lngLat;
      pressRing = new maplibregl.Marker({ element: makeEl('', '<div class="press-ring"></div>') }).setLngLat(at).addTo(map);
      mapPressTimer = setTimeout(function () {
        mapPressTimer = null;
        if (pressRing) { pressRing.remove(); pressRing = null; }
        sendToNative({ type: 'MAP_LONG_PRESS', lat: at.lat, lng: at.lng });
      }, ${LONG_PRESS_MS});
    });
    map.on('touchmove', function (e) {
      if (!mapPressStart) return;
      if (Math.hypot(e.point.x - mapPressStart.x, e.point.y - mapPressStart.y) > 8) cancelMapPress();
    });
    map.on('touchend', cancelMapPress);
    map.on('touchcancel', cancelMapPress);
    map.on('dragstart', cancelMapPress);
    map.on('zoomstart', cancelMapPress);

    let placing = false;
    function setPlacing(value) {
      placing = value;
      document.body.classList.toggle('placing', value);
      document.body.classList.remove('moving');
    }
    function sendPin() {
      const c = map.getCenter();
      sendToNative({ type: 'PIN_AT', lat: c.lat, lng: c.lng });
    }
    function pinTo(lngLat) {
      map.easeTo({ center: [lngLat.lng, lngLat.lat], duration: 300 });
    }
    map.on('movestart', function () { if (placing) document.body.classList.add('moving'); });
    map.on('moveend', function () {
      if (!placing) return;
      document.body.classList.remove('moving');
      sendPin();
    });
    map.on('click', function (e) {
      selectPin(null);
      if (placing) pinTo(e.lngLat);
    });
    map.getContainer().addEventListener('click', function (e) {
      if (!placing || !e.target.closest || !e.target.closest('.mk')) return;
      e.stopPropagation();
      const rect = map.getContainer().getBoundingClientRect();
      pinTo(map.unproject([e.clientX - rect.left, e.clientY - rect.top]));
    }, true);

    map.on('moveend', renderFriends);

    let following = false;
    function setFollowing(value) {
      if (following === value) return;
      following = value;
      sendToNative({ type: 'FOLLOW_CHANGED', following: value });
    }
    let overview = null;
    let overviewUntil = 0;
    function nearestFriends(lat, lng) {
      return friends
        .map(function (f) { return { f: f, d: Math.hypot(f.lat - lat, (f.lng - lng) * Math.cos(lat * Math.PI / 180)) }; })
        .filter(function (x) { return x.d < 0.09; })
        .sort(function (a, b) { return a.d - b.d; })
        .slice(0, 5)
        .map(function (x) { return x.f; });
    }
    function showOverview() {
      if (!overview || Date.now() > overviewUntil) { overview = null; return; }
      const anchor = overview.lat != null ? overview : me;
      if (!anchor) return;
      const near = nearestFriends(anchor.lat, anchor.lng);
      if (near.length === 0) {
        map.flyTo({ center: [anchor.lng, anchor.lat], zoom: 15, pitch: 30, speed: 1.4 });
        return;
      }
      const bounds = new maplibregl.LngLatBounds([anchor.lng, anchor.lat], [anchor.lng, anchor.lat]);
      near.forEach(function (f) { bounds.extend([f.lng, f.lat]); });
      map.fitBounds(bounds, { padding: 72, maxZoom: 15.5, pitch: 30, duration: 1200 });
      overview = null;
    }
    map.on('dragstart', function () { overview = null; });

    function followMe(first) {
      if (!following || !me) return;
      if (!first && map.isMoving()) return;
      const opts = { center: [me.lng, me.lat], duration: first ? 1200 : 1000, easing: function (t) { return t; }, essential: true };
      if (me.moving) {
        opts.zoom = Math.max(map.getZoom(), 16);
        opts.pitch = 55;
        if (me.heading != null) opts.bearing = me.heading;
      } else if (first) {
        opts.zoom = Math.max(map.getZoom(), 15.5);
        opts.pitch = 45;
      }
      map.easeTo(opts);
    }
    function stopFollowingOnGesture(e) {
      if (e && e.originalEvent) setFollowing(false);
    }
    map.on('dragstart', function () { setFollowing(false); });
    map.on('zoomstart', stopFollowingOnGesture);
    map.on('rotatestart', stopFollowingOnGesture);
    map.on('pitchstart', stopFollowingOnGesture);
    map.on('rotate', function () {
      if (meMarker) applyHeadings(meMarker.getElement());
      Object.keys(friendMarkers).forEach(function (id) { applyHeadings(friendMarkers[id].getElement()); });
    });

    let handled = 0;
    function reportIdle() {
      if (!HOLD_MOOD) { sendToNative({ type: 'MAP_IDLE' }); return; }
      const photos = Array.prototype.slice.call(document.querySelectorAll('.maplibregl-marker img'));
      const decoded = Promise.all(photos.map(function (img) { return img.decode ? img.decode().catch(function () {}) : Promise.resolve(); }));
      decoded.then(function () {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            if (!mapBusy) sendToNative({ type: 'MAP_IDLE', handled: handled });
          });
        });
      });
    }

    var focusToken = 0;
    function handleMessage(event) {
      let msg;
      try { msg = JSON.parse(event.data); } catch (e) { return; }
      if (HOLD_MOOD) {
        handled += 1;
        setTimeout(reportIdle, 0);
      }
      if (msg.type === 'SET_INSETS') {
        document.documentElement.style.setProperty('--inset-bottom', msg.bottom + 'px');
        document.documentElement.style.setProperty('--inset-top', msg.top + 'px');
        const pad = map.getPadding();
        if (pad.top !== msg.top || pad.bottom !== msg.bottom) map.setPadding({ top: msg.top, bottom: msg.bottom, left: 0, right: 0 });
      }
      if (msg.type === 'SET_FRIENDS') { friends = msg.friends; renderFriends(); showOverview(); }
      if (msg.type === 'SET_ME') { me = msg.me; renderMe(); followMe(false); showOverview(); }
      if (msg.type === 'FOLLOW_ME') { setFollowing(true); followMe(true); }
      if (msg.type === 'STOP_FOLLOW') setFollowing(false);
      if (msg.type === 'SET_MEETUPS') { meetups = msg.meetups; renderMeetups(); }
      if (msg.type === 'SET_SPOTS') { spots = msg.spots; renderSpots(); }
      if (msg.type === 'SET_POSTS') { posts = msg.posts; renderPosts(); }
      if (msg.type === 'SET_HEAT') { heatCells = msg.cells; renderHeat(); checkHeatInView(); }
      if (msg.type === 'SHOW_DRAFT_SPOT') showDraftSpot(msg.lat, msg.lng);
      if (msg.type === 'CLEAR_DRAFT_SPOT') clearDraftSpot();
      if (msg.type === 'OVERVIEW') {
        setFollowing(false);
        overview = { lat: msg.lat, lng: msg.lng };
        overviewUntil = Date.now() + 15000;
        showOverview();
      }
      if (msg.type === 'FOLLOW_ME' || msg.type === 'CENTER_ON') overview = null;
      if (msg.type === 'CENTER_ON') {
        if (!msg.keepFollow) setFollowing(false);
        map.flyTo({ center: [msg.lng, msg.lat], zoom: msg.zoom || 15, pitch: msg.pitch == null ? map.getPitch() : msg.pitch, speed: 1.4 });
      }
      if (msg.type === 'FOCUS_FRIEND') {
        const target = friends.find(function (x) { return x.id === msg.id; });
        if (!target) return;
        const token = ++focusToken;
        setFollowing(false);
        overview = null;
        const announce = function () {
          if (token !== focusToken) return;
          focusToken += 1;
          const marker = friendMarkers[msg.id];
          if (!marker) return;
          const r = marker.getElement().getBoundingClientRect();
          sendToNative({ type: 'FRIEND_TAP', id: msg.id, x: r.left + r.width / 2, y: r.top });
          selectPin('friend:' + msg.id);
        };
        map.once('moveend', function () { requestAnimationFrame(announce); });
        map.flyTo({
          center: [target.lng, target.lat],
          offset: [0, -Math.round(map.getContainer().clientHeight * 0.26)],
          zoom: Math.max(map.getZoom(), 15),
          speed: 1.4,
        });
        setTimeout(announce, 4000);
      }
      if (msg.type === 'START_PLACING') {
        setFollowing(false);
        setPlacing(true);
        if (msg.lat != null && msg.lng != null) {
          sendToNative({ type: 'PIN_AT', lat: msg.lat, lng: msg.lng });
          map.flyTo({ center: [msg.lng, msg.lat], zoom: Math.max(map.getZoom(), 15), speed: 1.4 });
        } else {
          sendPin();
        }
      }
      if (msg.type === 'CANCEL_PLACING') setPlacing(false);
    }
    document.addEventListener('message', handleMessage);
    window.addEventListener('message', handleMessage);
    map.on('load', function () { sendToNative({ type: 'MAP_READY' }); });
    var mapBusy = true;
    function markBusy() {
      if (mapBusy) return;
      mapBusy = true;
      sendToNative({ type: 'MAP_BUSY' });
    }
    map.on('movestart', markBusy);
    map.on('dataloading', markBusy);
    map.on('idle', function () {
      if (HOLD_MOOD && applyMood()) return;
      mapBusy = false;
      reportIdle();
    });
  </script>
</body>
</html>`;
}
