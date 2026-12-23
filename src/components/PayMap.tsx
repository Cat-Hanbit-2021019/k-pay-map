'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent,
} from 'react';
import MapboxMap, {
  Marker,
  Source,
  Layer,
  NavigationControl,
  GeolocateControl,
  type LayerProps,
  type MapMouseEvent,
  type MapRef,
} from 'react-map-gl/mapbox';
import type { Map as MapboxGLMap } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, MapPin, Store, LifeBuoy, Globe } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUserStore } from '@/store/useUserStore';
import { useLangStore } from '@/store/useLangStore';
import {
  LANG_OPTIONS,
  TRANSLATIONS,
  type LangCode,
} from '@/lib/i18n';
import ReportSheet, {
  type StoreItem,
  type PaymentMethod,
} from '@/components/ReportSheet';
import SosModal from '@/components/SosModal';
import AuthModal from '@/components/AuthModal';
interface GeoPlace {
  id: string;
  name: string;
  placeName: string;
  lng: number;
  lat: number;
}

type FilterMode = 'all' | 'verified' | 'green' | 'gray';

const FILTER_KEYS: readonly FilterMode[] = ['all', 'verified', 'green', 'gray'];

const SEOUL_HOTSPOTS = [
  { key: 'myeongdong', lng: 126.9845, lat: 37.5636, zoom: 15.6 },
  { key: 'gyeongbokgung', lng: 126.977, lat: 37.5775, zoom: 15.4 },
  { key: 'bukchon', lng: 126.9835, lat: 37.5824, zoom: 15.6 },
  { key: 'gwangjang', lng: 126.9997, lat: 37.5701, zoom: 16.2 },
  { key: 'dongdaemun', lng: 127.0095, lat: 37.5675, zoom: 15.5 },
  { key: 'namsan', lng: 126.9882, lat: 37.5512, zoom: 15.4 },
  { key: 'hongdae', lng: 126.924, lat: 37.5563, zoom: 15.6 },
  { key: 'hapjeong', lng: 126.9138, lat: 37.5495, zoom: 15.6 },
  { key: 'sinchon', lng: 126.9368, lat: 37.5558, zoom: 15.6 },
  { key: 'seongsu', lng: 127.0562, lat: 37.5442, zoom: 15.6 },
  { key: 'seoulforest', lng: 127.0435, lat: 37.5465, zoom: 15.5 },
  { key: 'gangnam', lng: 127.0276, lat: 37.4985, zoom: 15.6 },
  { key: 'coex', lng: 127.0595, lat: 37.5116, zoom: 15.8 },
] as const;

const JELLY_STYLE = {
  green: { bg: 'bg-emerald-400', ring: 'ring-emerald-200', emoji: '👍' },
  yellow: { bg: 'bg-amber-400', ring: 'ring-amber-200', emoji: '⚠️' },
  red: { bg: 'bg-rose-400', ring: 'ring-rose-200', emoji: '👎' },
  gray: { bg: 'bg-stone-400', ring: 'ring-stone-200', emoji: '❔' },
} as const;

// 결제 가능(초록) 구역 색칠 레이어
const ZONE_GREEN_LAYER: LayerProps = {
  id: 'zone-green-heatmap',
  type: 'heatmap',
  source: 'stores-source',
  filter: ['==', ['get', 'status_color'], 'green'],
  paint: {
    'heatmap-weight': 1,
    'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 15, 1.4],
    'heatmap-radius': [
      'interpolate',
      ['linear'],
      ['zoom'],
      11,
      22,
      13,
      34,
      15,
      48,
      17,
      56,
    ],
    'heatmap-color': [
      'interpolate',
      ['linear'],
      ['heatmap-density'],
      0,
      'rgba(16, 185, 129, 0)',
      0.15,
      'rgba(52, 211, 153, 0.28)',
      0.45,
      'rgba(16, 185, 129, 0.5)',
      0.8,
      'rgba(5, 150, 105, 0.68)',
      1,
      'rgba(4, 120, 87, 0.78)',
    ],
    'heatmap-opacity': [
      'interpolate',
      ['linear'],
      ['zoom'],
      14.5,
      0.85,
      16.5,
      0.2,
    ],
  },
};

// 부분 가능(노랑) 구역 색칠 레이어
const ZONE_YELLOW_LAYER: LayerProps = {
  id: 'zone-yellow-heatmap',
  type: 'heatmap',
  source: 'stores-source',
  filter: ['==', ['get', 'status_color'], 'yellow'],
  paint: {
    'heatmap-weight': 1,
    'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 15, 1.3],
    'heatmap-radius': [
      'interpolate',
      ['linear'],
      ['zoom'],
      11,
      20,
      13,
      30,
      15,
      42,
      17,
      50,
    ],
    'heatmap-color': [
      'interpolate',
      ['linear'],
      ['heatmap-density'],
      0,
      'rgba(245, 158, 11, 0)',
      0.2,
      'rgba(251, 191, 36, 0.25)',
      0.55,
      'rgba(245, 158, 11, 0.48)',
      1,
      'rgba(217, 119, 6, 0.68)',
    ],
    'heatmap-opacity': [
      'interpolate',
      ['linear'],
      ['zoom'],
      14.5,
      0.82,
      16.5,
      0.2,
    ],
  },
};

// 결제 불가(빨강) 구역 색칠 레이어 (초록 위에 그려져 주의 구역이 가려지지 않음)
const ZONE_RED_LAYER: LayerProps = {
  id: 'zone-red-heatmap',
  type: 'heatmap',
  source: 'stores-source',
  filter: ['==', ['get', 'status_color'], 'red'],
  paint: {
    'heatmap-weight': 1,
    'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 11, 0.85, 15, 1.45],
    'heatmap-radius': [
      'interpolate',
      ['linear'],
      ['zoom'],
      11,
      22,
      13,
      34,
      15,
      48,
      17,
      56,
    ],
    'heatmap-color': [
      'interpolate',
      ['linear'],
      ['heatmap-density'],
      0,
      'rgba(244, 63, 94, 0)',
      0.15,
      'rgba(251, 113, 133, 0.3)',
      0.45,
      'rgba(244, 63, 94, 0.54)',
      0.8,
      'rgba(225, 29, 72, 0.72)',
      1,
      'rgba(190, 18, 60, 0.82)',
    ],
    'heatmap-opacity': [
      'interpolate',
      ['linear'],
      ['zoom'],
      14.5,
      0.88,
      16.5,
      0.22,
    ],
  },
};

// 축소 상태의 미확인(gray) 매장: 거슬리지 않는 은은한 미니 점으로만 표시
const GRAY_OVERVIEW_LAYER: LayerProps = {
  id: 'gray-overview-dots',
  type: 'circle',
  source: 'stores-source',
  maxzoom: 14.5,
  filter: ['==', ['get', 'status_color'], 'gray'],
  paint: {
    'circle-color': '#a8a29e',
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 1.8, 14.5, 3.2],
    'circle-opacity': 0.32,
  },
};

// 확대 시 나타나는 클릭 가능한 개별 매장 핀
const UNCLUSTERED_POINT_LAYER: LayerProps = {
  id: 'unclustered-point',
  type: 'circle',
  source: 'stores-source',
  minzoom: 14.5,
  layout: {
    'circle-sort-key': [
      'case',
      ['==', ['get', 'status_color'], 'gray'],
      1,
      2,
    ],
  },
  paint: {
    'circle-color': [
      'match',
      ['get', 'status_color'],
      'green',
      '#10b981',
      'yellow',
      '#f59e0b',
      'red',
      '#f43f5e',
      '#a8a29e',
    ],
    'circle-radius': [
      'case',
      ['==', ['get', 'status_color'], 'gray'],
      6,
      9,
    ],
    'circle-stroke-width': 2.5,
    'circle-stroke-color': '#ffffff',
    'circle-opacity': [
      'case',
      ['==', ['get', 'status_color'], 'gray'],
      0.8,
      1,
    ],
  },
};

// 줌 16 이상 매장 이름 라벨
const UNCLUSTERED_LABEL_LAYER: LayerProps = {
  id: 'unclustered-label',
  type: 'symbol',
  source: 'stores-source',
  minzoom: 16,
  layout: {
    'text-field': ['get', 'display_name'],
    'text-size': 11,
    'text-offset': [0, 1.35],
    'text-anchor': 'top',
    'text-max-width': 10,
    'text-optional': true,
  },
  paint: {
    'text-color': '#292524',
    'text-halo-color': '#ffffff',
    'text-halo-width': 1.6,
  },
};

const INTERACTIVE_LAYERS = ['unclustered-point'];

function applyPastelMapTheme(map: MapboxGLMap) {
  const safePaint = (layerId: string, prop: string, value: unknown) => {
    if (map.getLayer(layerId)) {
      try {
        map.setPaintProperty(layerId, prop as never, value as never);
      } catch {
        // 스타일 레이어 차이 무시
      }
    }
  };

  safePaint('land', 'background-color', '#f8f6f1');
  safePaint('landuse', 'fill-color', [
    'match',
    ['coalesce', ['get', 'class'], ''],
    ['park', 'pitch', 'grass', 'wood', 'scrub', 'garden', 'cemetery'],
    '#d5ecc8',
    ['school', 'hospital'],
    '#dceafb',
    ['commercial', 'retail'],
    '#fbe8d3',
    ['residential'],
    '#f6f4ef',
    '#f3f0ea',
  ]);
  safePaint('building', 'fill-color', [
    'match',
    ['coalesce', ['get', 'type'], ''],
    ['commercial', 'retail', 'supermarket', 'mall', 'hotel', 'office'],
    '#f9dec4',
    ['school', 'university', 'college', 'kindergarten', 'hospital', 'public', 'civic'],
    '#d3e5fa',
    ['apartments', 'residential', 'house', 'dormitory'],
    '#eeeae3',
    '#ece8e1',
  ]);
  safePaint('building', 'fill-outline-color', '#dcd6cc');
  safePaint('building', 'fill-opacity', 0.92);
  safePaint('water', 'fill-color', '#a9d6f8');
  safePaint('road-motorway-trunk', 'line-color', '#f5cb7d');
  safePaint('road-primary', 'line-color', '#fbe09e');
  safePaint('road-secondary-tertiary', 'line-color', '#fff5d6');
}

// Mapbox 기본 지도 라벨(지하철역·도로·구역명)을 선택 언어로 실시간 전환
function applyMapLanguage(map: MapboxGLMap, lang: LangCode) {
  const option = LANG_OPTIONS.find((item) => item.code === lang) ?? LANG_OPTIONS[0];
  const style = map.getStyle();
  if (!style?.layers) return;

  for (const layer of style.layers) {
    if (
      layer.type !== 'symbol' ||
      layer.id === 'cluster-count' ||
      layer.id === 'unclustered-label'
    ) {
      continue;
    }

    const textField = map.getLayoutProperty(layer.id, 'text-field');
    if (!textField) continue;

    const serialized = JSON.stringify(textField);
    if (serialized.includes('name')) {
      try {
        map.setLayoutProperty(layer.id, 'text-field', [
          'coalesce',
          ['get', option.mapboxField],
          ['get', 'name_en'],
          ['get', 'name'],
        ]);
      } catch {
        // 라벨 변경 불가 레이어 무시
      }
    }
  }
}

export default function PayMap() {
  const mapRef = useRef<MapRef | null>(null);
  const moveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { user, initUser, updateProgress } = useUserStore();
  const { lang, initLang, setLang } = useLangStore();
  const t = TRANSLATIONS[lang];
  const currentLangOption =
    LANG_OPTIONS.find((item) => item.code === lang) ?? LANG_OPTIONS[0];

  const [mapReady, setMapReady] = useState(false);
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedStore, setSelectedStore] = useState<StoreItem | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [cursor, setCursor] = useState<'auto' | 'pointer'>('auto');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [dbSearchResults, setDbSearchResults] = useState<StoreItem[]>([]);
  const [geoResults, setGeoResults] = useState<GeoPlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    initLang();
    void initUser();
  }, [initLang, initUser]);

  // 언어 변경 시 Mapbox 지도 지명 라벨 + HTML lang 속성 동시 반영
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    if (mapReady) {
      const map = mapRef.current?.getMap();
      if (map) applyMapLanguage(map, lang);
    }
  }, [lang, mapReady]);

  useEffect(() => {
    const fetchMethods = async () => {
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .order('id');
      if (!error && data) {
        setPaymentMethods(data as PaymentMethod[]);
      }
    };
    void fetchMethods();
  }, []);

  const fetchStoresInView = useCallback(async (mode: FilterMode) => {
    const map = mapRef.current?.getMap();
    if (!map) return;

    const bounds = map.getBounds();
    if (!bounds) return;

    const { data, error } = await supabase.rpc('get_stores_in_bounds', {
      min_lat: bounds.getSouth(),
      min_lng: bounds.getWest(),
      max_lat: bounds.getNorth(),
      max_lng: bounds.getEast(),
      p_filter: mode,
      p_limit: 2000,
    });

    if (error) {
      setErrorMsg(`DB Error: ${error.message}`);
      return;
    }

    setErrorMsg(null);
    if (data) {
      setStores(data as StoreItem[]);
    }
  }, []);

  useEffect(() => {
    if (mapReady) {
      void fetchStoresInView(filterMode);
    }
  }, [filterMode, mapReady, fetchStoresInView]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {},
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // 선택한 언어로 서울 전역 DB + Mapbox 통합 검색
  useEffect(() => {
    const trimmed = searchQuery.trim();
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

    if (!trimmed) {
      setDbSearchResults([]);
      setGeoResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);

    const timer = setTimeout(async () => {
      try {
        const safeQuery = trimmed.replace(/[,%()]/g, '');

        const dbPromise = safeQuery
          ? supabase
              .from('stores_with_coords')
              .select(
                'id, name, name_en, address, category, is_popup, popup_end_date, status_color, lat, lng'
              )
              .or(
                `name.ilike.%${safeQuery}%,name_en.ilike.%${safeQuery}%,address.ilike.%${safeQuery}%`
              )
              .limit(6)
          : Promise.resolve({ data: [], error: null });

        const geoPromise = token
          ? fetch(
              `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
                trimmed
              )}.json?country=KR&language=${currentLangOption.geocodingLang}&proximity=126.9780,37.5665&limit=4&access_token=${token}`,
              { signal: controller.signal }
            ).then((r) => (r.ok ? r.json() : null))
          : Promise.resolve(null);

        const [dbRes, geoJson] = await Promise.all([dbPromise, geoPromise]);

        if (!controller.signal.aborted) {
          setDbSearchResults((dbRes.data as StoreItem[]) ?? []);

          const features = (
            geoJson as {
              features?: Array<{
                id: string;
                text: string;
                place_name: string;
                center: [number, number];
              }>;
            } | null
          )?.features;

          setGeoResults(
            (features ?? []).map((f) => ({
              id: f.id,
              name: f.text,
              placeName: f.place_name,
              lng: f.center[0],
              lat: f.center[1],
            }))
          );
        }
      } catch {
        // 취소된 요청 무시
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, currentLangOption.geocodingLang]);

  const storeById = useMemo(() => {
    const map = new Map<string, StoreItem>();
    for (const s of stores) {
      map.set(s.id, s);
    }
    return map;
  }, [stores]);

  const storesGeoJson = useMemo(() => {
    const validStores = stores.filter(
      (s) => Number.isFinite(s.lng) && Number.isFinite(s.lat)
    );

    return {
      type: 'FeatureCollection' as const,
      features: validStores.map((store) => ({
        type: 'Feature' as const,
        properties: {
          id: store.id,
          display_name:
            lang !== 'ko' && store.name_en ? store.name_en : store.name,
          status_color: store.status_color,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [Number(store.lng), Number(store.lat)] as [number, number],
        },
      })),
    };
  }, [stores, lang]);

  const handleMapLoad = () => {
    const map = mapRef.current?.getMap();
    if (map) {
      applyPastelMapTheme(map);
      applyMapLanguage(map, lang);
      setMapReady(true);
      void fetchStoresInView(filterMode);
    }
  };

  const handleMoveEnd = () => {
    if (moveTimerRef.current) clearTimeout(moveTimerRef.current);
    moveTimerRef.current = setTimeout(() => {
      void fetchStoresInView(filterMode);
    }, 220);
  };

 const flyToLocation = (
    lng: number,
    lat: number,
    zoom = 16.2,
    offsetY = 0
  ) => {
    mapRef.current?.flyTo({
      center: [lng, lat],
      zoom,
      offset: [0, offsetY],
      duration: 900,
    });
  };

const handleSelectStore = (store: StoreItem) => {
    setIsSearchOpen(false);
    setIsLangMenuOpen(false);
    setSelectedStore(store);
    const currentZoom = mapRef.current?.getZoom() ?? 15.5;
    // -70: 상단 검색바와 하단 바텀 시트 사이 '보이는 영역'의 정중앙 (배율 무관)
    // 0으로 바꾸면 화면 전체의 완전한 정중앙으로 이동
    flyToLocation(store.lng, store.lat, Math.max(currentZoom, 16.5), -70);
  };
  const handleMapClick = (e: MapMouseEvent) => {
    setIsSearchOpen(false);
    setIsLangMenuOpen(false);

    const rawFeature = e.features?.[0];
    if (!rawFeature) {
      setSelectedStore(null);
      return;
    }

    const feature = rawFeature as unknown as {
      layer?: { id?: string };
      properties?: Record<string, unknown> | null;
    };

    if (feature.layer?.id === 'unclustered-point') {
      const storeId = String(feature.properties?.id ?? '');
      const found = storeById.get(storeId);
      if (found) handleSelectStore(found);
    }
  };

  const handleMouseEnter = () => setCursor('pointer');
  const handleMouseLeave = () => setCursor('auto');

  const handleFilterClick = (e: MouseEvent<HTMLButtonElement>) => {
    const mode = e.currentTarget.dataset.filter as FilterMode | undefined;
    if (!mode) return;
    setFilterMode(mode);
    setSelectedStore(null);
  };

  const handleToggleLangMenu = () => {
    setIsSearchOpen(false);
    setIsLangMenuOpen((prev) => !prev);
  };

  const handleSelectLang = (e: MouseEvent<HTMLButtonElement>) => {
    const code = e.currentTarget.dataset.lang as LangCode | undefined;
    if (!code) return;
    setLang(code);
    setIsLangMenuOpen(false);
  };

  const handleSelectGeoPlace = (place: GeoPlace) => {
    setSearchQuery(place.name);
    setIsSearchOpen(false);
    setSelectedStore(null);
    flyToLocation(place.lng, place.lat, 15.5);
  };

  const handleHotspotClick = (e: MouseEvent<HTMLButtonElement>) => {
    const key = e.currentTarget.dataset.key;
    const spot = SEOUL_HOTSPOTS.find((item) => item.key === key);
    if (!spot) return;

    setSearchQuery(t.hotspots[spot.key] ?? spot.key);
    setIsSearchOpen(false);
    setSelectedStore(null);
    flyToLocation(spot.lng, spot.lat, spot.zoom);
  };

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setIsSearchOpen(true);
    setIsLangMenuOpen(false);
  };

  const handleSearchFocus = () => {
    setIsSearchOpen(true);
    setIsLangMenuOpen(false);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setDbSearchResults([]);
    setGeoResults([]);
  };

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (dbSearchResults.length > 0) {
      handleSelectStore(dbSearchResults[0]);
      return;
    }
    if (geoResults.length > 0) {
      handleSelectGeoPlace(geoResults[0]);
    }
  };

  const handleStoreResultClick = (e: MouseEvent<HTMLButtonElement>) => {
    const storeId = e.currentTarget.dataset.storeId;
    const found = dbSearchResults.find((s) => s.id === storeId);
    if (found) handleSelectStore(found);
  };

  const handleGeoResultClick = (e: MouseEvent<HTMLButtonElement>) => {
    const geoId = e.currentTarget.dataset.geoId;
    const found = geoResults.find((g) => g.id === geoId);
    if (found) handleSelectGeoPlace(found);
  };

  const handleCloseSheet = () => setSelectedStore(null);

  const handleOpenSos = () => {
    setSelectedStore(null);
    setIsSearchOpen(false);
    setIsLangMenuOpen(false);
    setIsSosOpen(true);
  };

  const handleCloseSos = () => setIsSosOpen(false);
    const handleOpenAuth = () => {
    setSelectedStore(null);
    setIsSearchOpen(false);
    setIsLangMenuOpen(false);
    setIsAuthOpen(true);
  };

  const handleCloseAuth = () => setIsAuthOpen(false);
  const handleReportSuccess = (
    storeId: string,
    newColor: 'green' | 'yellow' | 'red',
    newExp: number,
    newLevel: number
  ) => {
    updateProgress(newExp, newLevel);
    setStores((prev) =>
      prev.map((item) =>
        item.id === storeId ? { ...item, status_color: newColor } : item
      )
    );
    setSelectedStore((prev) =>
      prev && prev.id === storeId ? { ...prev, status_color: newColor } : prev
    );
  };

  const trimmedQuery = searchQuery.trim();
  const expInLevel = (user?.exp ?? 0) % 50;
  const ringCircumference = 2 * Math.PI * 14;
  const ringOffset = ringCircumference * (1 - expInLevel / 50);
  const selectedStyle = selectedStore
    ? (JELLY_STYLE[selectedStore.status_color] ?? JELLY_STYLE.gray)
    : null;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#f8f6f1] select-none">
      {/* 상단 오버레이: EXP 링 + 서울 검색창 + 언어 전환기 + 필터 칩 */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
        <div className="mx-auto max-w-xl space-y-2">
          <div className="relative z-30 flex items-center gap-1.5 sm:gap-2">
            {/* 좌측: 미니멀 EXP 링 (클릭 시 로그인/회원가입·프로필) */}
            <button
              type="button"
              onClick={handleOpenAuth}
              aria-label="Account"
              className="pointer-events-auto relative flex shrink-0 touch-manipulation items-center gap-1 rounded-full bg-white/95 py-1 pr-2.5 pl-1 shadow-lg backdrop-blur-md active:scale-95"
            >
              <div className="relative flex h-8 w-8 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="#e7e5e4"
                    strokeWidth="4"
                  />
                  <motion.circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    animate={{ strokeDashoffset: ringOffset }}
                    transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                  />
                </svg>
                <span className="absolute text-[10px] font-black text-stone-800">
                  L{user?.level ?? 1}
                </span>
              </div>
              <span className="text-xs font-extrabold text-stone-900">
                {user?.exp ?? 0}
              </span>
              {user?.is_registered && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              )}
            </button>

            {/* 중앙: 다국어 통합 검색창 */}
            <div className="pointer-events-auto relative min-w-0 flex-1">
              <form
                onSubmit={handleSearchSubmit}
                className="flex h-10 items-center gap-2 rounded-full bg-white/95 px-3 shadow-lg backdrop-blur-md ring-1 ring-stone-200/80 focus-within:ring-2 focus-within:ring-stone-900"
              >
                <Search className="h-4 w-4 shrink-0 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onFocus={handleSearchFocus}
                  placeholder={t.searchPlaceholder}
                  className="min-w-0 w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="rounded-full p-0.5 text-stone-400 active:bg-stone-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </form>

              {/* 검색 드롭다운 */}
              <AnimatePresence>
                {isSearchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="absolute inset-x-0 top-12 max-h-80 overflow-y-auto rounded-2xl bg-white/98 p-2 shadow-2xl ring-1 ring-stone-200/80 backdrop-blur-md"
                  >
                    {!trimmedQuery && (
                      <div className="p-1.5">
                        <p className="mb-2 text-[11px] font-bold text-stone-400">
                          {t.hotspotsTitle}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {SEOUL_HOTSPOTS.map((spot) => (
                            <button
                              key={spot.key}
                              type="button"
                              data-key={spot.key}
                              onClick={handleHotspotClick}
                              className="touch-manipulation rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 active:bg-stone-900 active:text-white"
                            >
                              {t.hotspots[spot.key]}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {dbSearchResults.length > 0 && (
                      <div className="mb-1">
                        <p className="px-2.5 py-1 text-[11px] font-bold text-stone-400">
                          {t.registeredStoresTitle}
                        </p>
                        {dbSearchResults.map((store) => (
                          <button
                            key={store.id}
                            type="button"
                            data-store-id={store.id}
                            onClick={handleStoreResultClick}
                            className="flex w-full touch-manipulation items-center gap-2.5 rounded-xl px-2.5 py-2 text-left active:bg-stone-100 sm:hover:bg-stone-50"
                          >
                            <Store className="h-4 w-4 shrink-0 text-emerald-500" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-stone-900">
                                {lang !== 'ko' && store.name_en
                                  ? store.name_en
                                  : store.name}
                              </p>
                              <p className="truncate text-[11px] text-stone-500">
                                {lang !== 'ko' && store.name_en
                                  ? store.name
                                  : (store.address ?? '')}
                              </p>
                            </div>
                            <span className="text-sm">
                              {(JELLY_STYLE[store.status_color] ?? JELLY_STYLE.gray).emoji}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {trimmedQuery && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-bold text-stone-400">
                          {t.seoulPlacesTitle}
                        </p>
                        {isSearching && geoResults.length === 0 ? (
                          <p className="px-2.5 py-2 text-xs text-stone-400">
                            {t.searching}
                          </p>
                        ) : geoResults.length > 0 ? (
                          geoResults.map((place) => (
                            <button
                              key={place.id}
                              type="button"
                              data-geo-id={place.id}
                              onClick={handleGeoResultClick}
                              className="flex w-full touch-manipulation items-center gap-2.5 rounded-xl px-2.5 py-2 text-left active:bg-stone-100 sm:hover:bg-stone-50"
                            >
                              <MapPin className="h-4 w-4 shrink-0 text-stone-400" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-stone-800">
                                  {place.name}
                                </p>
                                <p className="truncate text-[11px] text-stone-400">
                                  {place.placeName}
                                </p>
                              </div>
                            </button>
                          ))
                        ) : dbSearchResults.length === 0 ? (
                          <p className="px-2.5 py-2 text-xs text-stone-400">
                            {t.noSearchResults}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 우측: 콤팩트 🌐 언어 전환 버튼 */}
            <div className="pointer-events-auto relative shrink-0">
              <button
                type="button"
                onClick={handleToggleLangMenu}
                aria-label="Change language"
                className="flex h-10 touch-manipulation items-center gap-1 rounded-full bg-white/95 px-2.5 text-xs font-extrabold text-stone-800 shadow-lg ring-1 ring-stone-200/80 backdrop-blur-md active:bg-stone-100"
              >
                <Globe className="h-3.5 w-3.5 text-stone-500" />
                <span>{currentLangOption.shortLabel}</span>
              </button>

              <AnimatePresence>
                {isLangMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className="absolute top-12 right-0 w-32 overflow-hidden rounded-2xl bg-white/98 p-1.5 shadow-2xl ring-1 ring-stone-200/80 backdrop-blur-md"
                  >
                    {LANG_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        data-lang={opt.code}
                        onClick={handleSelectLang}
                        className={`flex w-full touch-manipulation items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${
                          lang === opt.code
                            ? 'bg-stone-900 text-white'
                            : 'text-stone-700 active:bg-stone-100 sm:hover:bg-stone-50'
                        }`}
                      >
                        <span>{opt.nativeLabel}</span>
                        <span className="text-[10px] opacity-70">
                          {opt.shortLabel}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 상태 필터 칩 바 */}
          <div
            className={`relative z-10 flex gap-1.5 overflow-x-auto pb-1 transition-opacity duration-150 ${
              isSearchOpen
                ? 'pointer-events-none opacity-0'
                : 'pointer-events-auto opacity-100'
            }`}
          >
            {FILTER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                data-filter={key}
                onClick={handleFilterClick}
                className={`shrink-0 touch-manipulation rounded-full px-3 py-1.5 text-xs font-bold shadow-sm backdrop-blur-md transition ${
                  filterMode === key
                    ? 'bg-stone-900 text-white'
                    : 'bg-white/90 text-stone-700 active:bg-stone-200'
                }`}
              >
                {t.filters[key]}
              </button>
            ))}
          </div>
        </div>
      </header>

      {errorMsg && (
        <div className="absolute inset-x-4 top-28 z-20 mx-auto max-w-sm rounded-xl bg-rose-500 px-4 py-2 text-center text-xs font-medium text-white shadow-md">
          {errorMsg}
        </div>
      )}

      <MapboxMap
        ref={mapRef}
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''}
        initialViewState={{
          longitude: 126.9845,
          latitude: 37.5636,
          zoom: 13.5,
        }}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        cursor={cursor}
        interactiveLayerIds={INTERACTIVE_LAYERS}
        onLoad={handleMapLoad}
        onMoveEnd={handleMoveEnd}
        onClick={handleMapClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <NavigationControl position="bottom-right" />
        <GeolocateControl
          position="bottom-right"
          trackUserLocation
          showUserHeading
        />

        <Source id="stores-source" type="geojson" data={storesGeoJson}>
          <Layer {...GRAY_OVERVIEW_LAYER} />
          <Layer {...ZONE_GREEN_LAYER} />
          <Layer {...ZONE_YELLOW_LAYER} />
          <Layer {...ZONE_RED_LAYER} />
          <Layer {...UNCLUSTERED_POINT_LAYER} />
          <Layer {...UNCLUSTERED_LABEL_LAYER} />
        </Source>

        {selectedStore && selectedStyle && (
          <Marker
            longitude={selectedStore.lng}
            latitude={selectedStore.lat}
            anchor="bottom"
          >
            <motion.div
              key={selectedStore.id}
              initial={{ scale: 0.4, y: -16 }}
              animate={{ scale: 1.2, y: 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 16 }}
              className="pointer-events-none flex flex-col items-center"
            >
              <div
                className={`relative flex h-11 w-11 items-center justify-center rounded-full ${selectedStyle.bg} ring-4 ${selectedStyle.ring} shadow-[0_8px_18px_rgba(0,0,0,0.28)]`}
              >
                <span className="absolute top-1.5 left-2 h-2.5 w-2.5 rounded-full bg-white/60 blur-[0.5px]" />
                <span className="text-lg leading-none">{selectedStyle.emoji}</span>
              </div>
              <div className="mt-1 h-1.5 w-6 rounded-full bg-black/25 blur-[2px]" />
            </motion.div>
          </Marker>
        )}
      </MapboxMap>

      {/* 좌측 하단 SOS 패닉 버튼 */}
      <AnimatePresence>
        {!selectedStore && (
          <motion.button
            type="button"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleOpenSos}
            className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-4 z-10 flex h-12 touch-manipulation items-center gap-2 rounded-full bg-rose-500 px-4 text-sm font-extrabold text-white shadow-[0_8px_20px_rgba(244,63,94,0.45)] ring-4 ring-rose-500/20 active:bg-rose-600"
          >
            <LifeBuoy className="h-5 w-5 shrink-0" />
            <span>SOS</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* SOS 전체화면 모달 */}
      <AnimatePresence>
        {isSosOpen && <SosModal onClose={handleCloseSos} />}
      </AnimatePresence>
      {/* 로그인 / 회원가입 / 프로필 모달 */}
      <AnimatePresence>
        {isAuthOpen && <AuthModal onClose={handleCloseAuth} />}
      </AnimatePresence>
      {/* 모바일 바텀 시트 */}
      <AnimatePresence>
        {selectedStore && (
          <ReportSheet
            key={selectedStore.id}
            store={selectedStore}
            paymentMethods={paymentMethods}
            userCoords={userCoords}
            onClose={handleCloseSheet}
            onReportSuccess={handleReportSuccess}
          />
        )}
      </AnimatePresence>
    </div>
  );
}