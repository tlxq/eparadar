import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { currentPosition } from '@/lib/current-position';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MapColors } from '@eparadar/theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ActionSheet } from '@/components/action-sheet';
import { ErrorState } from '@/components/error-state';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { loadError, t } from '@/i18n';
import { MapControl } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MapActionBar } from '@/features/map/components/map-action-bar';
import { MapBanner } from '@/features/map/components/map-banner';
import { FriendsRow } from '@/features/map/components/friends-row';
import { MapFrame, type MapFrameHandle } from '@/features/map/components/map-frame';
import { MapList } from '@/features/map/components/map-list';
import { MapListButton } from '@/features/map/components/map-list-button';
import { MapTopBar } from '@/features/map/components/map-top-bar';
import { WarningNearbyBanner } from '@/features/map/components/warning-nearby-banner';
import { FriendStatusCard, hasActiveStatus } from '@/features/map/components/friend-status-card';
import { MeMenu } from '@/features/map/components/me-menu';
import { MeetKindSheet } from '@/features/map/components/meet-kind-sheet';
import { PlacingControls } from '@/features/map/components/placing-controls';
import { SpotSheet } from '@/features/map/components/spot-sheet';
import { buildMapHtml } from '@/features/map/map-html';
import { mapScheme } from '@/features/map/map-style';
import { type MeetupVibe } from '@/features/map/map-icons';
import { SpotComposer } from '@/features/map/spot-composer';
import { WarningKindSheet } from '@/features/map/components/warning-kind-sheet';
import { createSpot, setMapStatus } from '@/features/map/api';
import type { SpotKind, WarningType } from '@/features/map/spots';
import { StatusSheet } from '@/features/map/status-sheet';
import { PICTURE_RUN } from '@/lib/app-env';
import { visibilityOf } from '@/lib/hide-timer';
import { fixLocationAccess, locationGranted } from '@/features/map/use-device-position';
import { useOnceHint } from '@/features/map/use-once-hint';
import { useMapLoadTimeout } from '@/features/map/use-map-load-timeout';
import { hiddenFriendCount, useMapFilters, visibleLayers } from '@/store/map-filters';
import { mapBannerKind } from '@/features/map/map-banner-kind';
import { useMapLayers } from '@/features/map/use-map-layers';
import { useAfterClose } from '@/features/map/use-after-close';
import { useNearbyWarning } from '@/features/map/use-nearby-warning';
import { useHasNoPolare } from '@/features/friends/hooks';
import { updateMeetup } from '@/features/meetups/api';
import { useScreenReader } from '@/hooks/use-screen-reader';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useUserId } from '@/hooks/use-user-id';
import { queryKeys } from '@/lib/query-keys';
import { displayNow } from '@/lib/time';
import { openPerson } from '@/store/person-sheet';
import { showToast, showUndoToast } from '@/store/toast';
import { getErrorMessage } from '@/lib/errors';
import { ON_WEB } from '@/lib/platform';

type LatLng = { lat: number; lng: number };

const TOP_GAP = MapControl.gap;

type Placing = SpotKind | 'meet';

export default function MapScreen() {
  const focused = useIsFocused();
  const tabBarInset = useTabBarInset();
  const screenReader = useScreenReader();
  const userId = useUserId();
  const webviewRef = useRef<MapFrameHandle>(null);
  const queryClient = useQueryClient();
  const theme = useTheme();
  const scheme = mapScheme(useColorScheme());
  const mapHtml = useMemo(() => buildMapHtml(scheme), [scheme]);
  const insets = useSafeAreaInsets();
  const barTop = insets.top + TOP_GAP;
  const belowTop = barTop + MapControl.size + MapControl.gap;
  const {
    devicePosition,
    deviceMotion,
    locationAccess,
    recheckLocation,
    friendLocations,
    myLocation,
    loadFailed,
    retryFailed,
    spots,
    heat,
    layers,
  } = useMapLayers();
  const heatHint = useOnceHint('eparadar.map.heatHintSeen');
  const holdTip = useOnceHint('eparadar.map.holdTipSeen');
  const hiddenLayers = useMapFilters((state) => state.hidden);
  const toggleLayer = useMapFilters((state) => state.toggle);
  const shown = useMemo(() => visibleLayers(layers, hiddenLayers), [layers, hiddenLayers]);
  const hiddenFriends = hiddenFriendCount(layers.friends, hiddenLayers);
  const [friendsHintClosed, setFriendsHintClosed] = useState(false);
  const [noFriendsClosed, setNoFriendsClosed] = useState(false);
  const [locationBannerClosed, setLocationBannerClosed] = useState(false);
  const noFriends = useHasNoPolare();
  const visibility = visibilityOf(myLocation);
  const nearbyWarning = useNearbyWarning({
    position: devicePosition,
    heading: deviceMotion.heading,
    moving: deviceMotion.moving,
    spots: layers.spots,
    enabled: !hiddenLayers.includes('warnings'),
  });

  const { focus, focusLat, focusLng, meetup, move, meMenu } = useLocalSearchParams<{
    meMenu?: string;
    focus?: string;
    focusLat?: string;
    focusLng?: string;
    meetup?: string;
    move?: string;
  }>();
  const hasCentered = useRef(!!focus || !!focusLat);
  const wantFollowRef = useRef(false);
  const overviewRef = useRef<{ lat?: number; lng?: number } | null>({});
  const [friendAnchor, setFriendAnchor] = useState<{
    id: string;
    x: number;
    y: number;
    at: number;
  } | null>(null);
  const [meAnchor, setMeAnchor] = useState<{ x: number; y: number } | null>(null);
  const [meFromBarTap, setMeFromBar] = useState(false);
  const meFromBar = meFromBarTap || !!meMenu;
  const [holdPoint, setHoldPoint] = useState<LatLng | null>(null);
  const [movingMeetupId, setMovingMeetupId] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [composer, setComposer] = useState<LatLng | null>(null);
  const [warningPoint, setWarningPoint] = useState<LatLng | null>(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [listOpenedAt, setListOpenedAt] = useState<number | null>(null);
  const afterListClose = useAfterClose();
  const [placing, setPlacing] = useState<Placing | null>(null);
  const [placingVibe, setPlacingVibe] = useState<MeetupVibe | null>(null);
  const [placingWarning, setPlacingWarning] = useState<WarningType | null>(null);
  const [kindPoint, setKindPoint] = useState<LatLng | null>(null);
  const [pinAt, setPinAt] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [following, setFollowing] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapIdle, setMapIdle] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const mapTimedOut = useMapLoadTimeout(mapReady, loadAttempt);

  const sentToMap = useRef(0);
  const postToMap = useCallback((message: object) => {
    const view = webviewRef.current;
    if (!view) return;
    sentToMap.current += 1;
    view.postMessage(JSON.stringify(message));
  }, []);

  const centerOnMe = useCallback(
    async (overview = false) => {
      const granted = await locationGranted({ ask: !overview });
      if (!overview) recheckLocation();
      if (!granted) return;

      wantFollowRef.current = !overview;
      if (!overview) postToMap({ type: 'FOLLOW_ME' });

      if (!overview) overviewRef.current = null;
      const centerOn = (lat: number, lng: number) => {
        if (overview) {
          overviewRef.current = { lat, lng };
          postToMap({ type: 'OVERVIEW', lat, lng });
        } else {
          postToMap({ type: 'CENTER_ON', lat, lng, zoom: 15.5, pitch: 45, keepFollow: true });
        }
      };

      const lastKnown = await Location.getLastKnownPositionAsync().catch(() => null);
      if (lastKnown) centerOn(lastKnown.coords.latitude, lastKnown.coords.longitude);

      setLocating(true);
      const position = await currentPosition();
      setLocating(false);
      if (position) centerOn(position.coords.latitude, position.coords.longitude);
      else if (!lastKnown) showToast({ tone: 'error', message: t('map.noPosition') });
    },
    [postToMap, recheckLocation],
  );

  const fixLocation = async () => {
    const granted = await fixLocationAccess(locationAccess);
    recheckLocation();
    if (granted) centerOnMe();
  };

  useEffect(() => {
    if (hasCentered.current) return;
    hasCentered.current = true;
    centerOnMe(true);
  }, [centerOnMe]);

  useEffect(() => {
    postToMap({ type: 'SET_FRIENDS', friends: shown.friends });
  }, [postToMap, shown.friends]);

  useEffect(() => {
    postToMap({ type: 'SET_ME', me: layers.me });
  }, [postToMap, layers.me]);

  useEffect(() => {
    const me = layers.me;
    if (!me || focus || focusLat || !overviewRef.current || overviewRef.current.lat !== undefined) {
      return;
    }
    overviewRef.current = { lat: me.lat, lng: me.lng };
    postToMap({ type: 'OVERVIEW', lat: me.lat, lng: me.lng });
  }, [postToMap, layers.me, focus, focusLat]);

  useEffect(() => {
    postToMap({ type: 'SET_MEETUPS', meetups: shown.meetups });
  }, [postToMap, shown.meetups]);

  useEffect(() => {
    postToMap({ type: 'SET_SPOTS', spots: shown.spots });
  }, [postToMap, shown.spots]);

  useEffect(() => {
    postToMap({ type: 'SET_HEAT', cells: heat });
  }, [postToMap, heat]);

  useEffect(() => {
    postToMap({ type: 'SET_POSTS', posts: layers.posts });
  }, [postToMap, layers.posts]);

  useEffect(() => {
    if (!mapReady) return;
    postToMap({ type: 'SET_INSETS', top: belowTop, bottom: tabBarInset });
  }, [mapReady, postToMap, belowTop, tabBarInset]);

  useEffect(() => {
    if (!focusLat || !focusLng || !mapReady) return;
    const lat = Number(focusLat);
    const lng = Number(focusLng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      postToMap({ type: 'CENTER_ON', lat, lng, zoom: 16 });
    }
    router.setParams({ focusLat: undefined, focusLng: undefined });
  }, [focusLat, focusLng, mapReady, postToMap]);

  useEffect(() => {
    if (!focus || !mapReady) return;
    const friend = friendLocations?.find((f) => f.user_id === focus);
    if (!friend) return;
    if (hiddenLayers.includes('friends')) toggleLayer('friends');
    postToMap({ type: 'CENTER_ON', lat: friend.lat, lng: friend.lng, zoom: 15.5 });
    router.setParams({ focus: undefined });
  }, [focus, mapReady, friendLocations, postToMap, hiddenLayers, toggleLayer]);

  useEffect(() => {
    if (!meetup || !mapReady) return;
    const target = layers.meetups.find((m) => m.id === meetup);
    if (!target) return;
    hasCentered.current = true;
    if (hiddenLayers.includes('meets')) toggleLayer('meets');
    postToMap({ type: 'CENTER_ON', lat: target.lat, lng: target.lng, zoom: 16 });
    router.setParams({ meetup: undefined });
  }, [meetup, mapReady, layers.meetups, postToMap, hiddenLayers, toggleLayer]);

  const beginMove = useCallback(
    (meetupId: string, at: LatLng) => {
      setMovingMeetupId(meetupId);
      setPlacing('meet');
      setPinAt(null);
      postToMap({ type: 'START_PLACING', lat: at.lat, lng: at.lng });
    },
    [postToMap],
  );

  useEffect(() => {
    if (!move || !mapReady) return;
    const target = layers.meetups.find((m) => m.id === move);
    if (!target) return;
    hasCentered.current = true;
    const frame = requestAnimationFrame(() => {
      beginMove(move, target);
      router.setParams({ move: undefined });
    });
    return () => cancelAnimationFrame(frame);
  }, [move, mapReady, layers.meetups, beginMove]);

  const sendAll = () => {
    postToMap({ type: 'SET_FRIENDS', friends: shown.friends });
    postToMap({ type: 'SET_ME', me: layers.me });
    postToMap({ type: 'SET_MEETUPS', meetups: shown.meetups });
    postToMap({ type: 'SET_SPOTS', spots: shown.spots });
    postToMap({ type: 'SET_HEAT', cells: heat });
    postToMap({ type: 'SET_POSTS', posts: layers.posts });
  };

  const openComposer = (at: LatLng) => {
    postToMap({ type: 'SHOW_DRAFT_SPOT', lat: at.lat, lng: at.lng });
    setComposer(at);
  };

  const placeWarning = async (at: LatLng, warningType: WarningType) => {
    if (!userId) return;
    try {
      await createSpot({
        creatorId: userId,
        kind: 'varning',
        lat: at.lat,
        lng: at.lng,
        warningType,
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.spots() });
      showToast({ tone: 'success', message: t('map.warningPlaced') });
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    }
  };

  const closeComposer = () => {
    postToMap({ type: 'CLEAR_DRAFT_SPOT' });
    setComposer(null);
  };

  const closeHoldSheet = () => {
    setHoldPoint(null);
    postToMap({ type: 'CLEAR_DRAFT_SPOT' });
  };

  const addAtHoldPoint = (kind: SpotKind | 'meet') => {
    const at = holdPoint;
    setHoldPoint(null);
    if (!at) return;
    if (kind === 'meet') {
      postToMap({ type: 'CLEAR_DRAFT_SPOT' });
      setKindPoint(at);
      return;
    }
    if (kind === 'varning') {
      postToMap({ type: 'CLEAR_DRAFT_SPOT' });
      setWarningPoint(at);
      return;
    }
    openComposer(at);
  };

  const startPlacing = (
    kind: Placing,
    vibe: MeetupVibe | null = null,
    warning: WarningType | null = null,
  ) => {
    setPlacing(kind);
    setPlacingVibe(vibe);
    setPlacingWarning(warning);
    setPinAt(null);
    postToMap({ type: 'START_PLACING', ...devicePosition });
    holdTip.show();
  };

  const endPlacing = () => {
    setPlacing(null);
    setPinAt(null);
    setMovingMeetupId(null);
    holdTip.dismiss();
  };

  const cancelPlacing = () => {
    const moved = movingMeetupId;
    endPlacing();
    postToMap({ type: 'CANCEL_PLACING' });
    if (moved) router.push(`/meetups/${moved}`);
  };

  const moveMeetupTo = async (meetupId: string, at: LatLng) => {
    try {
      await updateMeetup(meetupId, { lat: at.lat, lng: at.lng });
      queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });
      queryClient.invalidateQueries({ queryKey: queryKeys.meetupDetail(meetupId) });
      showToast({ tone: 'success', message: t('map.meetMoved') });
      router.push(`/meetups/${meetupId}`);
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    }
  };

  const confirmPlacement = () => {
    const at = pinAt;
    const kind = placing;
    const moved = movingMeetupId;
    if (!at || !kind) return;
    postToMap({ type: 'CANCEL_PLACING' });
    endPlacing();
    if (moved) {
      moveMeetupTo(moved, at);
    } else if (kind === 'meet') {
      router.push({
        pathname: '/meetups/create',
        params: {
          lat: String(at.lat),
          lng: String(at.lng),
          ...(placingVibe ? { vibe: placingVibe } : {}),
        },
      });
    } else if (kind === 'varning') {
      if (placingWarning) placeWarning(at, placingWarning);
    } else {
      openComposer(at);
    }
  };

  const reloadMap = () => {
    setMapReady(false);
    setMapIdle(false);
    setLoadAttempt((n) => n + 1);
    webviewRef.current?.reload();
  };

  const handleWebViewMessage = (data: string) => {
    try {
      const msg = JSON.parse(data);
      if (msg.type === 'MAP_READY') {
        sentToMap.current = 0;
        setMapReady(true);
        sendAll();
        if (wantFollowRef.current) postToMap({ type: 'FOLLOW_ME' });
        postToMap({ type: 'SET_INSETS', top: belowTop, bottom: tabBarInset });
        if (overviewRef.current) postToMap({ type: 'OVERVIEW', ...overviewRef.current });
      } else if (msg.type === 'MAP_IDLE') {
        setMapIdle(!PICTURE_RUN || msg.handled >= sentToMap.current);
      } else if (msg.type === 'MAP_BUSY') {
        setMapIdle(false);
      } else if (msg.type === 'FOLLOW_CHANGED') {
        wantFollowRef.current = !!msg.following;
        setFollowing(!!msg.following);
      } else if (msg.type === 'FRIEND_TAP') {
        const tapped = shown.friends.find((f) => f.id === msg.id);
        if (tapped && hasActiveStatus(tapped)) {
          setFriendAnchor({
            id: msg.id,
            x: Number(msg.x) || 0,
            y: Number(msg.y) || 0,
            at: displayNow(),
          });
        } else {
          openPerson(msg.id, { fromMap: true });
        }
      } else if (msg.type === 'ME_TAP') {
        setMeAnchor({ x: Number(msg.x) || 0, y: Number(msg.y) || 0 });
      } else if (msg.type === 'POST_TAP') {
        router.push(`/post/${msg.id}`);
      } else if (msg.type === 'SPOT_TAP') {
        setSelectedSpotId(msg.id);
      } else if (msg.type === 'MAP_LONG_PRESS') {
        postToMap({ type: 'SHOW_DRAFT_SPOT', lat: msg.lat, lng: msg.lng });
        setHoldPoint({ lat: msg.lat, lng: msg.lng });
      } else if (msg.type === 'HEAT_IN_VIEW') {
        heatHint.show();
      } else if (msg.type === 'MEETUP_TAP') {
        router.push(`/meetups/${msg.id}`);
      } else if (msg.type === 'PIN_AT') {
        setPinAt({ lat: msg.lat, lng: msg.lng });
      }
    } catch {
      return;
    }
  };

  const locationOff =
    locationAccess === 'ask' || locationAccess === 'blocked' || locationAccess === 'off';
  const banner = mapBannerKind({
    placing: !!placing,
    noFriends: noFriends && !noFriendsClosed,
    locationOff: locationOff && !locationBannerClosed,
    loadFailed,
    hasWarning: !!nearbyWarning.warning,
    heatHint: heatHint.visible,
    hiddenFriends: hiddenFriends > 0 && !friendsHintClosed,
  });
  const selectedSpot = spots?.find((spot) => spot.id === selectedSpotId) ?? null;
  const selectedSpotHereNow = layers.spots.find((spot) => spot.id === selectedSpotId)?.hereNow ?? 0;

  return (
    <ScreenBackground style={styles.container}>
      {focused ? <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} /> : null}
      <View style={styles.safeArea} testID={mapIdle ? 'map-idle' : 'map-busy'}>
        <MapFrame
          ref={webviewRef}
          html={mapHtml}
          style={styles.webview}
          onMessage={handleWebViewMessage}
        />

        <LinearGradient
          pointerEvents="none"
          colors={
            scheme === 'dark'
              ? [MapColors.scrimTop, MapColors.scrimClear]
              : [theme.background, theme.backgroundClear]
          }
          style={[styles.topScrim, { height: belowTop }]}
        />

        {mapReady ? null : (
          <View
            pointerEvents={mapTimedOut ? 'auto' : 'none'}
            style={[styles.mapLoading, { backgroundColor: theme.background }]}
          >
            {mapTimedOut ? (
              <ErrorState message={loadError('map')} onRetry={reloadMap} />
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                {t('words.mapLoading')}
              </ThemedText>
            )}
          </View>
        )}

        {placing ? null : (
          <MapTopBar
            top={barTop}
            visibility={visibility}
            meOpen={meFromBar}
            onMe={() => setMeFromBar(true)}
          />
        )}

        {banner === 'noFriends' ? (
          <MapBanner
            top={belowTop}
            icon="users"
            iconColor={theme.brandOnSurface}
            title={t('friends.emptyTitle')}
            message={t('map.noFriendsMessage')}
            actionLabel={t('words.addFriend')}
            onAction={() => router.push('/friends/add')}
            onClose={() => setNoFriendsClosed(true)}
          />
        ) : banner === 'location' ? (
          <MapBanner
            top={belowTop}
            icon="map-pin"
            iconColor={theme.brandOnSurface}
            title={
              locationAccess === 'off'
                ? t('map.locationOffTitle')
                : ON_WEB && locationAccess === 'blocked'
                  ? t('map.locationBlockedWebTitle')
                  : t('map.locationDeniedTitle')
            }
            message={
              ON_WEB && locationAccess === 'blocked'
                ? t('map.locationBlockedWebMessage')
                : t('map.locationMessage')
            }
            actionLabel={
              ON_WEB && locationAccess === 'blocked'
                ? t('common.retry')
                : locationAccess === 'ask' ||
                    (locationAccess === 'off' && Platform.OS === 'android')
                  ? t('map.turnOnLocation')
                  : t('common.openSettings')
            }
            onAction={fixLocation}
            onClose={() => setLocationBannerClosed(true)}
          />
        ) : banner === 'loadFailed' ? (
          <MapBanner
            top={belowTop}
            icon="cloud-slash"
            iconColor={theme.textSecondary}
            title={t('map.loadFailedTitle')}
            message={t('map.loadFailedMessage')}
            actionLabel={t('common.retry')}
            onAction={retryFailed}
          />
        ) : banner === 'warning' && nearbyWarning.warning ? (
          <WarningNearbyBanner
            warning={nearbyWarning.warning}
            top={belowTop}
            onClose={nearbyWarning.dismiss}
          />
        ) : banner === 'heat' ? (
          <MapBanner
            top={belowTop}
            icon="fire"
            iconColor={theme.brandOnSurface}
            title={t('map.heatTitle')}
            message={t('map.heatMessage')}
            actionLabel={t('map.gotIt')}
            onAction={heatHint.dismiss}
          />
        ) : banner === 'hiddenFriends' ? (
          <MapBanner
            top={belowTop}
            icon="eye-slash"
            iconColor={theme.textSecondary}
            title={t('map.hiddenFriendsTitle')}
            message={t('map.hiddenFriends', { count: hiddenFriends })}
            actionLabel={t('map.showFriends')}
            onAction={() => toggleLayer('friends')}
            onClose={() => setFriendsHintClosed(true)}
          />
        ) : null}

        {placing ? (
          <PlacingControls
            bottom={tabBarInset}
            ready={!!pinAt}
            moving={!!movingMeetupId}
            tip={holdTip.visible ? t('placing.holdTip') : undefined}
            onCancel={cancelPlacing}
            onConfirm={confirmPlacement}
          />
        ) : (
          <MapActionBar
            bottom={tabBarInset}
            onPlaceRagga={() => startPlacing('ragg')}
            onPlaceWarning={(type) => startPlacing('varning', null, type)}
            onPlaceMeet={(vibe) => startPlacing('meet', vibe)}
            onLocate={() => centerOnMe()}
            following={following}
            locating={locating}
          />
        )}
        {placing || !mapReady ? null : (
          <FriendsRow
            friends={shown.friends}
            bottom={tabBarInset}
            left={MapControl.edge + (screenReader ? MapControl.size + MapControl.gap : 0)}
            right={MapControl.edge + MapControl.size + MapControl.gap}
            onPick={(id) => postToMap({ type: 'FOCUS_FRIEND', id })}
          />
        )}
        {placing ? null : (
          <MapListButton bottom={tabBarInset} onPress={() => setListOpenedAt(displayNow())} />
        )}
        <MapList
          visible={listOpenedAt !== null}
          now={listOpenedAt ?? 0}
          layers={shown}
          position={devicePosition}
          onClose={() => setListOpenedAt(null)}
          onOpenFriend={(id) => {
            setListOpenedAt(null);
            afterListClose(() => openPerson(id, { fromMap: true }));
          }}
          onOpenSpot={(id) => {
            setListOpenedAt(null);
            afterListClose(() => setSelectedSpotId(id));
          }}
          onOpenMeetup={(id) => {
            setListOpenedAt(null);
            afterListClose(() => router.push(`/meetups/${id}`));
          }}
          onOpenPost={(id) => {
            setListOpenedAt(null);
            afterListClose(() => router.push(`/post/${id}`));
          }}
        />
        <ActionSheet
          visible={!!holdPoint}
          title={t('map.addHere')}
          onClose={closeHoldSheet}
          actions={[
            {
              label: t('words.ragga'),
              icon: 'sparkle',
              hint: t('map.raggaHint'),
              onPress: () => addAtHoldPoint('ragg'),
            },
            {
              label: t('words.warning'),
              icon: 'warning-circle',
              hint: t('map.warningHint'),
              onPress: () => addAtHoldPoint('varning'),
            },
            {
              label: t('words.meet'),
              icon: 'calendar-blank',
              hint: t('map.meetHint'),
              onPress: () => addAtHoldPoint('meet'),
            },
          ]}
        />
        <MeetKindSheet
          visible={!!kindPoint}
          onClose={() => setKindPoint(null)}
          onPick={(vibe) => {
            const at = kindPoint;
            setKindPoint(null);
            if (!at) return;
            router.push({
              pathname: '/meetups/create',
              params: { lat: String(at.lat), lng: String(at.lng), vibe },
            });
          }}
        />
        <WarningKindSheet
          visible={!!warningPoint}
          onClose={() => setWarningPoint(null)}
          onPick={(type) => {
            const at = warningPoint;
            setWarningPoint(null);
            if (at) placeWarning(at, type);
          }}
        />
        <SpotSheet
          spot={selectedSpot}
          hereNow={selectedSpotHereNow}
          myPosition={devicePosition}
          onClose={() => setSelectedSpotId(null)}
        />
        {statusOpen && userId ? (
          <StatusSheet
            userId={userId}
            current={myLocation?.status_text ?? null}
            visibility={visibility}
            onClose={() => setStatusOpen(false)}
            onSaved={(text) => {
              const previous = myLocation?.status_text ?? null;
              setStatusOpen(false);
              queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
              if (text || !previous) {
                showToast({ tone: 'success', message: t('map.statusOut') });
                return;
              }
              showUndoToast({
                message: t('map.statusRemoved'),
                onUndo: async () => {
                  try {
                    await setMapStatus(userId, previous);
                  } catch (error) {
                    showToast({ tone: 'error', message: getErrorMessage(error) });
                  }
                  queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
                },
              });
            }}
          />
        ) : null}
        {composer && userId ? (
          <SpotComposer
            at={composer}
            creatorId={userId}
            onClose={closeComposer}
            onCreated={(name) => {
              closeComposer();
              queryClient.invalidateQueries({ queryKey: queryKeys.spots() });
              showToast({ tone: 'success', message: t('map.spotPlaced', { name }) });
            }}
          />
        ) : null}
        <FriendStatusCard
          friend={shown.friends.find((f) => f.id === friendAnchor?.id) ?? null}
          anchor={friendAnchor}
          onClose={() => setFriendAnchor(null)}
          onOpenProfile={(id) => openPerson(id, { fromMap: true })}
        />
        <MeMenu
          visible={meAnchor !== null || meFromBar}
          anchor={meAnchor}
          top={meFromBar ? barTop + MapControl.size + MapControl.gap : undefined}
          location={myLocation}
          onClose={() => {
            setMeAnchor(null);
            setMeFromBar(false);
            if (meMenu) router.setParams({ meMenu: undefined });
          }}
          onStatus={() => setStatusOpen(true)}
        />
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  webview: { flex: 1 },
  topScrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  mapLoading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
