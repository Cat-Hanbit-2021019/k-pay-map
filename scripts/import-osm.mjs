import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ .env.local에 NEXT_PUBLIC_SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY가 필요합니다.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

// 서울 외국인 주요 관광 14대 거점 (Overpass 타임아웃 방지용 분할 구성)
const AREAS = [
  // 도심권 (명동·경복궁·북촌·광장시장·동대문·남산)
  { name: '명동 일대 (을지로입구·명동거리)', bbox: '37.5585,126.9765,37.5675,126.9910' },
  { name: '경복궁·서촌·광화문', bbox: '37.5720,126.9680,37.5835,126.9800' },
  { name: '북촌한옥마을·안국·삼청동', bbox: '37.5730,126.9800,37.5865,126.9905' },
  { name: '광장시장·종로5가', bbox: '37.5670,126.9945,37.5735,127.0050' },
  { name: '동대문·동대문시장·DDP', bbox: '37.5625,127.0050,37.5740,127.0185' },
  { name: 'N서울타워·남산 일대', bbox: '37.5470,126.9810,37.5575,126.9945' },

  // 서북권 (홍대·합정·신촌)
  { name: '합정 일대', bbox: '37.5465,126.9085,37.5555,126.9185' },
  { name: '홍대 남서 (서교·상수)', bbox: '37.5480,126.9185,37.5560,126.9255' },
  { name: '홍대 남동 (홍대앞·와우산로)', bbox: '37.5480,126.9255,37.5560,126.9320' },
  { name: '홍대입구·연남동', bbox: '37.5560,126.9185,37.5640,126.9320' },
  { name: '신촌 일대', bbox: '37.5525,126.9320,37.5615,126.9445' },

  // 동북권 (서울숲·성수)
  { name: '서울숲·뚝섬 일대', bbox: '37.5400,127.0380,37.5510,127.0510' },
  { name: '성수 일대 (연무장길·성수역)', bbox: '37.5380,127.0510,37.5505,127.0645' },

  // 강남권 (강남역·코엑스몰)
  { name: '강남역 남측', bbox: '37.4925,127.0215,37.4990,127.0345' },
  { name: '강남역 북측·신논현', bbox: '37.4990,127.0215,37.5065,127.0345' },
  { name: '코엑스몰·삼성역 일대', bbox: '37.5065,127.0540,37.5160,127.0660' },
];

// 전통시장·푸드코트·기념품·쇼핑몰 포함 업종 필터
const AMENITY_REGEX =
  '^(cafe|restaurant|fast_food|bar|pub|ice_cream|bakery|food_court|marketplace|tea)$';
const SHOP_REGEX =
  '^(clothes|cosmetics|bakery|coffee|convenience|gift|souvenir|shoes|bag|boutique|department_store|mall|jewelry|books|beauty|variety_store|supermarket|kiosk)$';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

function buildOverpassQuery(bbox) {
  return `
    [out:json][timeout:45];
    (
      node["amenity"~"${AMENITY_REGEX}"]["name"](${bbox});
      way["amenity"~"${AMENITY_REGEX}"]["name"](${bbox});
      node["shop"~"${SHOP_REGEX}"]["name"](${bbox});
      way["shop"~"${SHOP_REGEX}"]["name"](${bbox});
    );
    out center;
  `;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchFromOverpass(query) {
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Accept: 'application/json',
          'User-Agent': 'KPayMapSeeder/1.1 (https://github.com/k-pay-map)',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(45000),
      });

      if (res.ok) {
        const text = await res.text();
        try {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed.elements)) return parsed;
        } catch {
          console.warn(`⚠️ ${endpoint} JSON 파싱 실패, 다음 서버 시도...`);
        }
      } else {
        console.warn(`⚠️ ${endpoint} 응답 오류 (${res.status}), 다음 서버 시도...`);
      }
    } catch (err) {
      console.warn(`⚠️ ${endpoint} 연결 실패 (${err.message}), 다음 서버 시도...`);
    }

    await sleep(2000);
  }
  return null;
}

function inferInitialStatus(tags) {
  if (tags['payment:cash'] === 'only' || tags['payment:credit_cards'] === 'no') {
    return 'red';
  }
  if (
    tags['payment:contactless'] === 'yes' ||
    tags['payment:apple_pay'] === 'yes' ||
    tags['payment:visa'] === 'yes' ||
    tags['payment:credit_cards'] === 'yes'
  ) {
    return 'green';
  }
  return 'gray';
}

function buildAddress(tags) {
  if (tags['addr:full']) return tags['addr:full'];
  const parts = [
    tags['addr:city'],
    tags['addr:district'],
    tags['addr:street'],
    tags['addr:housenumber'],
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : null;
}

async function saveRows(rows) {
  const BATCH_SIZE = 100;
  let saved = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const { error } = await supabase
      .from('stores')
      .upsert(batch, { onConflict: 'osm_id', ignoreDuplicates: true });

    if (error) {
      console.error(`   ❌ 배치 저장 실패:`, error.message);
      continue;
    }
    saved += batch.length;
  }
  return saved;
}

async function main() {
  // 예: node --env-file=.env.local scripts/import-osm.mjs 명동
  const keyword = process.argv[2]?.trim();
  const targetAreas = keyword
    ? AREAS.filter((a) => a.name.includes(keyword))
    : AREAS;

  if (targetAreas.length === 0) {
    console.error(`❌ '${keyword}'와 일치하는 구역이 없습니다.`);
    process.exit(1);
  }

  console.log(`🚀 총 ${targetAreas.length}개 구역 수집을 시작합니다.`);

  let grandTotal = 0;
  const failedAreas = [];

  for (const area of targetAreas) {
    console.log(`\n🔍 [${area.name}] 수집 중...`);
    const data = await fetchFromOverpass(buildOverpassQuery(area.bbox));

    if (!data) {
      console.error(`❌ [${area.name}] 수집 실패 — 다음 구역으로 계속 진행합니다.`);
      failedAreas.push(area.name);
      await sleep(3500);
      continue;
    }

    const storeMap = new Map();
    for (const el of data.elements) {
      const tags = el.tags ?? {};
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      const name = tags.name?.trim();

      if (!name || typeof lat !== 'number' || typeof lng !== 'number') continue;

      const osmId = `${el.type}/${el.id}`;
      storeMap.set(osmId, {
        osm_id: osmId,
        name,
        name_en: tags['name:en']?.trim() || null,
        category: tags.amenity || tags.shop || 'etc',
        address: buildAddress(tags),
        location: `SRID=4326;POINT(${lng} ${lat})`,
        is_popup: false,
        status_color: inferInitialStatus(tags),
      });
    }

    const rows = Array.from(storeMap.values());
    console.log(`   -> ${rows.length}개 추출 완료, Supabase 저장 중...`);

    const saved = await saveRows(rows);
    grandTotal += saved;
    console.log(`   ✅ ${saved}개 처리 완료 (누적 ${grandTotal}개)`);

    await sleep(4000);
  }

  console.log(`\n🎉 적재 종료! 총 ${grandTotal}개 매장 처리 완료.`);
  if (failedAreas.length > 0) {
    console.log(`⚠️ 실패한 구역 (${failedAreas.length}개):`);
    failedAreas.forEach((name) => console.log(`   - ${name}`));
    console.log('   실패한 구역은 아래처럼 키워드만 지정해 빠르게 재수집할 수 있습니다:');
    console.log('   node --env-file=.env.local scripts/import-osm.mjs 강남');
  }
}

main().catch((err) => {
  console.error('❌ 실행 에러:', err.message);
  process.exit(1);
});