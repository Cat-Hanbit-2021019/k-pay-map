export type LangCode = 'en' | 'ja' | 'zh' | 'ko';

export const LANG_OPTIONS: ReadonlyArray<{
  code: LangCode;
  shortLabel: string;
  nativeLabel: string;
  mapboxField: string;
  geocodingLang: string;
}> = [
  {
    code: 'en',
    shortLabel: 'EN',
    nativeLabel: 'English',
    mapboxField: 'name_en',
    geocodingLang: 'en',
  },
  {
    code: 'ja',
    shortLabel: 'JP',
    nativeLabel: '日本語',
    mapboxField: 'name_ja',
    geocodingLang: 'ja',
  },
  {
    code: 'zh',
    shortLabel: 'CN',
    nativeLabel: '中文',
    mapboxField: 'name_zh-Hans',
    geocodingLang: 'zh-Hans',
  },
  {
    code: 'ko',
    shortLabel: 'KR',
    nativeLabel: '한국어',
    mapboxField: 'name_ko',
    geocodingLang: 'ko',
  },
];

export interface SosPhraseItem {
  id: string;
  tabLabel: string;
  korean: string;
  translated: string;
  hint: string;
}

export interface TranslationDict {
  searchPlaceholder: string;
  hotspotsTitle: string;
  registeredStoresTitle: string;
  seoulPlacesTitle: string;
  searching: string;
  noSearchResults: string;
  filters: {
    all: string;
    verified: string;
    green: string;
    gray: string;
  };
  statusBadge: {
    green: string;
    yellow: string;
    red: string;
    gray: string;
  };
  popupTag: string;
  gpsTestMode: string;
  gpsDistance: (meters: number) => string;
  gpsLocating: string;
  switchToRealGps: string;
  switchToTestMode: string;
  startReportBtn: string;
  outOfRangeBtn: string;
  step1Title: string;
  step2Title: (methodName: string) => string;
  paySuccess: string;
  payFail: string;
  popupCheckbox: string;
  reportDoneTitle: string;
  reportReward: (level: number, exp: number) => string;
  backToMap: string;
  errGuestInit: string;
  errNetwork: string;
  errReportFailed: string;
  sosSpeak: string;
  sosStop: string;
  sosUnsupported: string;
  sosSelectSituation: string;
  hotspots: Record<string, string>;
  sosPhrases: readonly SosPhraseItem[];
}

export const TRANSLATIONS: Record<LangCode, TranslationDict> = {
  en: {
    searchPlaceholder: 'Search Seoul shops or areas...',
    hotspotsTitle: 'Top Tourist Spots in Seoul',
    registeredStoresTitle: 'Registered Stores',
    seoulPlacesTitle: 'Places & Stations',
    searching: 'Searching...',
    noSearchResults: 'No matching stores or places found.',
    filters: {
      all: 'All',
      verified: 'Verified',
      green: 'Cards OK 👍',
      gray: 'Unverified ❔',
    },
    statusBadge: {
      green: 'Foreign Cards Accepted',
      yellow: 'Partial / Check Needed',
      red: 'Declined / Cash Only',
      gray: 'Unverified — Be the first!',
    },
    popupTag: 'Pop-up',
    gpsTestMode: 'Test Mode (GPS bypass)',
    gpsDistance: (m) => `~${m}m away (within 50m to report)`,
    gpsLocating: 'Checking your location...',
    switchToRealGps: 'Real GPS',
    switchToTestMode: 'Test Mode',
    startReportBtn: 'Report Payment Result (+10 EXP)',
    outOfRangeBtn: 'Must be within 50m of the store',
    step1Title: '1/2. Which payment method did you use?',
    step2Title: (m) => `2/2. Did ${m} work here?`,
    paySuccess: 'Payment Worked',
    payFail: 'Declined / No',
    popupCheckbox: 'This is a temporary pop-up store (14-day timer)',
    reportDoneTitle: 'Report saved! Pin updated.',
    reportReward: (lv, exp) => `+10 EXP (Lv.${lv} · Total ${exp} EXP)`,
    backToMap: 'Back to Map',
    errGuestInit: 'Could not initialize guest profile. Please refresh.',
    errNetwork: 'Network error occurred. Please try again.',
    errReportFailed: 'Failed to submit report',
    sosSpeak: 'Play Korean Audio (Speak)',
    sosStop: 'Stop Audio',
    sosUnsupported: 'Speech synthesis is not supported on this browser',
    sosSelectSituation: 'Select Situation',
    hotspots: {
      myeongdong: 'Myeongdong',
      gyeongbokgung: 'Gyeongbokgung',
      bukchon: 'Bukchon Hanok',
      gwangjang: 'Gwangjang Market',
      dongdaemun: 'Dongdaemun',
      namsan: 'N Seoul Tower',
      hongdae: 'Hongdae',
      hapjeong: 'Hapjeong',
      sinchon: 'Sinchon',
      seongsu: 'Seongsu',
      seoulforest: 'Seoul Forest',
      gangnam: 'Gangnam Stn.',
      coex: 'COEX Mall',
    },
    sosPhrases: [
      {
        id: 'overseas-card',
        tabLabel: 'Foreign Card',
        korean: '해외 카드(Visa / Master)로\n결제할 수 있나요?',
        translated: 'Can I pay with a foreign card (Visa / Mastercard)?',
        hint: 'Show this screen to the staff',
      },
      {
        id: 'apple-pay',
        tabLabel: 'Apple Pay / NFC',
        korean: '애플페이나 컨택리스(터치)\n결제가 되나요?',
        translated: 'Do you accept Apple Pay or contactless (NFC) payment?',
        hint: 'Tap-to-pay / NFC terminal check',
      },
      {
        id: 'retry-krw',
        tabLabel: 'Card Declined',
        korean: '카드가 거절되었어요.\n원화(KRW)로 다시 시도해 주실 수 있나요?',
        translated: 'My card was declined. Could you please retry in KRW?',
        hint: 'Often fixes foreign card terminal errors',
      },
      {
        id: 'cash-only',
        tabLabel: 'Cash / ATM',
        korean: '카드가 안 되면 현금만 가능한가요?\n가까운 ATM이 어디인가요?',
        translated: 'Is it cash only? Where is the nearest ATM?',
        hint: 'For markets, stalls & pop-ups',
      },
    ],
  },

  ja: {
    searchPlaceholder: 'ソウルの店舗・エリアを検索...',
    hotspotsTitle: 'ソウル人気観光エリア',
    registeredStoresTitle: '登録済み店舗',
    seoulPlacesTitle: 'エリア・駅へ移動',
    searching: '検索中...',
    noSearchResults: '一致する店舗や場所が見つかりません。',
    filters: {
      all: 'すべて',
      verified: '確認済み',
      green: '決済OK 👍',
      gray: '未確認 ❔',
    },
    statusBadge: {
      green: '海外カード決済OK',
      yellow: '一部可 / 要確認',
      red: '決済不可 / 現金のみ',
      gray: '未確認（最初の報告に挑戦！）',
    },
    popupTag: 'ポップアップ',
    gpsTestMode: 'テストモード（GPS制限解除）',
    gpsDistance: (m) => `店舗まで約${m}m（50m以内で報告可）`,
    gpsLocating: '現在地を確認中...',
    switchToRealGps: '実GPS',
    switchToTestMode: 'テスト',
    startReportBtn: '決済結果を報告する (+10 EXP)',
    outOfRangeBtn: '店舗から50m以内でのみ報告できます',
    step1Title: '1/2. どの決済方法を使いましたか？',
    step2Title: (m) => `2/2. ${m} で決済できましたか？`,
    paySuccess: '決済できた',
    payFail: '決済不可',
    popupCheckbox: '期間限定ポップアップストア（14日間自動タイマー）',
    reportDoneTitle: '報告完了！ピンが更新されました',
    reportReward: (lv, exp) => `+10 EXP (Lv.${lv}・累計 ${exp} EXP)`,
    backToMap: 'マップに戻る',
    errGuestInit: 'ゲスト情報を生成できませんでした。再読み込みしてください。',
    errNetwork: 'ネットワークエラーが発生しました。',
    errReportFailed: '報告の送信に失敗しました',
    sosSpeak: '韓国語音声で伝える (Speak)',
    sosStop: '音声を止める',
    sosUnsupported: 'このブラウザは音声読み上げに対応していません',
    sosSelectSituation: 'シチュエーションを選択',
    hotspots: {
      myeongdong: '明洞',
      gyeongbokgung: '景福宮',
      bukchon: '北村韓屋村',
      gwangjang: '広蔵市場',
      dongdaemun: '東大門',
      namsan: 'Nソウルタワー',
      hongdae: '弘大入口',
      hapjeong: '合井',
      sinchon: '新村',
      seongsu: '聖水',
      seoulforest: 'ソウルの森',
      gangnam: '江南駅',
      coex: 'COEXモール',
    },
    sosPhrases: [
      {
        id: 'overseas-card',
        tabLabel: '海外カード',
        korean: '해외 카드(Visa / Master)로\n결제할 수 있나요?',
        translated: '海外発行のカード（Visa / Master）は使えますか？',
        hint: '店員さんにこの画面を見せてください',
      },
      {
        id: 'apple-pay',
        tabLabel: 'Apple Pay・タッチ',
        korean: '애플페이나 컨택리스(터치)\n결제가 되나요?',
        translated: 'Apple Payやタッチ決済（NFC）は使えますか？',
        hint: 'タッチ決済・NFC端末の確認',
      },
      {
        id: 'retry-krw',
        tabLabel: '決済エラー',
        korean: '카드가 거절되었어요.\n원화(KRW)로 다시 시도해 주실 수 있나요?',
        translated: 'カードがエラーになりました。韓国ウォン(KRW)決済で再試行できますか？',
        hint: '海外カードエラー時に有効です',
      },
      {
        id: 'cash-only',
        tabLabel: '現金・ATM',
        korean: '카드가 안 되면 현금만 가능한가요?\n가까운 ATM이 어디인가요?',
        translated: '現金のみですか？一番近いATMはどこにありますか？',
        hint: '屋台・伝統市場での確認用',
      },
    ],
  },

  zh: {
    searchPlaceholder: '搜索首尔店铺或景点...',
    hotspotsTitle: '首尔热门旅游商圈',
    registeredStoresTitle: '已收录店铺',
    seoulPlacesTitle: '地点与地铁站',
    searching: '搜索中...',
    noSearchResults: '未找到匹配的店铺或地点。',
    filters: {
      all: '全部',
      verified: '已验证',
      green: '可刷卡 👍',
      gray: '未确认 ❔',
    },
    statusBadge: {
      green: '支持外卡/移动支付',
      yellow: '部分可用 / 需确认',
      red: '无法刷卡 / 仅限现金',
      gray: '暂无信息（来做第一位反馈者！）',
    },
    popupTag: '快闪店',
    gpsTestMode: '测试模式（已解除GPS限制）',
    gpsDistance: (m) => `距店铺约 ${m}米（50米内可反馈）`,
    gpsLocating: '正在获取当前位置...',
    switchToRealGps: '真实GPS',
    switchToTestMode: '测试模式',
    startReportBtn: '反馈支付结果 (+10 EXP)',
    outOfRangeBtn: '需在店铺50米范围内才能反馈',
    step1Title: '1/2. 您使用了哪种支付方式？',
    step2Title: (m) => `2/2. ${m} 在这里支付成功了吗？`,
    paySuccess: '支付成功',
    payFail: '无法支付',
    popupCheckbox: '这是限时快闪店（14天自动过期）',
    reportDoneTitle: '反馈成功！地图状态已更新',
    reportReward: (lv, exp) => `+10 EXP (Lv.${lv} · 累计 ${exp} EXP)`,
    backToMap: '返回地图',
    errGuestInit: '无法创建访客信息，请刷新页面重试。',
    errNetwork: '网络异常，请稍后重试。',
    errReportFailed: '反馈提交失败',
    sosSpeak: '播放韩语语音 (Speak)',
    sosStop: '停止播放',
    sosUnsupported: '当前浏览器不支持语音播报',
    sosSelectSituation: '选择当前场景',
    hotspots: {
      myeongdong: '明洞',
      gyeongbokgung: '景福宫',
      bukchon: '北村韩屋村',
      gwangjang: '广藏市场',
      dongdaemun: '东大门',
      namsan: 'N首尔塔',
      hongdae: '弘大入口',
      hapjeong: '合井',
      sinchon: '新村',
      seongsu: '圣水洞',
      seoulforest: '首尔林',
      gangnam: '江南站',
      coex: 'COEX商场',
    },
    sosPhrases: [
      {
        id: 'overseas-card',
        tabLabel: '境外卡',
        korean: '해외 카드(Visa / Master)로\n결제할 수 있나요?',
        translated: '请问可以刷境外银行卡（Visa / Mastercard）吗？',
        hint: '请将此屏幕展示给店员看',
      },
      {
        id: 'apple-pay',
        tabLabel: 'Apple Pay/NFC',
        korean: '애플페이나 컨택리스(터치)\n결제가 되나요?',
        translated: '请问支持 Apple Pay 或非接触式感应（NFC）支付吗？',
        hint: '确认感应刷卡终端',
      },
      {
        id: 'retry-krw',
        tabLabel: '刷卡被拒',
        korean: '카드가 거절되었어요.\n원화(KRW)로 다시 시도해 주실 수 있나요?',
        translated: '我的卡被拒了，请问可以用韩元（KRW）结算再试一次吗？',
        hint: '通常可解决外卡刷卡报错',
      },
      {
        id: 'cash-only',
        tabLabel: '现金/ATM',
        korean: '카드가 안 되면 현금만 가능한가요?\n가까운 ATM이 어디인가요?',
        translated: '这里只能用现金吗？请问最近的ATM机在哪里？',
        hint: '适用于传统市场与摊位',
      },
    ],
  },

  ko: {
    searchPlaceholder: '서울 매장·명소 검색 (명동, 광장시장...)',
    hotspotsTitle: '서울 주요 관광지 바로가기',
    registeredStoresTitle: '등록된 매장',
    seoulPlacesTitle: '서울 지역·명소 이동',
    searching: '검색 중...',
    noSearchResults: '일치하는 매장이나 지역이 없습니다.',
    filters: {
      all: '전체',
      verified: '제보됨',
      green: '결제가능 👍',
      gray: '미확인 ❔',
    },
    statusBadge: {
      green: '해외카드 결제 원활',
      yellow: '부분 가능 / 확인 필요',
      red: '결제 불가 / 현금 전용',
      gray: '결제 정보 미확인 (첫 제보 도전!)',
    },
    popupTag: '팝업',
    gpsTestMode: '테스트 모드 (GPS 제한 해제)',
    gpsDistance: (m) => `약 ${m}m 거리 (50m 이내 제보)`,
    gpsLocating: '현재 위치 확인 중...',
    switchToRealGps: '실제 GPS',
    switchToTestMode: '테스트 모드',
    startReportBtn: '결제 결과 제보하기 (+10 EXP)',
    outOfRangeBtn: '매장 반경 50m 이내에서만 제보 가능',
    step1Title: '1/2. 어떤 결제 수단을 사용했나요?',
    step2Title: (m) => `2/2. ${m} 결제가 잘 되었나요?`,
    paySuccess: '결제 성공',
    payFail: '결제 불가',
    popupCheckbox: '임시 팝업스토어입니다 (14일 자동 만료 적용)',
    reportDoneTitle: '제보 완료! 핀 상태가 업데이트되었습니다',
    reportReward: (lv, exp) => `+10 EXP (Lv.${lv} · 누적 ${exp} EXP)`,
    backToMap: '지도로 돌아가기',
    errGuestInit: '익명 유저 정보를 생성하지 못했습니다. 새로고침 후 다시 시도하세요.',
    errNetwork: '네트워크 오류가 발생했습니다.',
    errReportFailed: '제보 실패',
    sosSpeak: '한국어 음성으로 들려주기 (Speak)',
    sosStop: '음성 멈추기 (Stop)',
    sosUnsupported: '이 브라우저에서는 음성을 지원하지 않습니다',
    sosSelectSituation: '상황 선택 (Select Situation)',
    hotspots: {
      myeongdong: '명동',
      gyeongbokgung: '경복궁',
      bukchon: '북촌한옥마을',
      gwangjang: '광장시장',
      dongdaemun: '동대문',
      namsan: 'N서울타워',
      hongdae: '홍대입구',
      hapjeong: '합정',
      sinchon: '신촌',
      seongsu: '성수',
      seoulforest: '서울숲',
      gangnam: '강남역',
      coex: '코엑스몰',
    },
    sosPhrases: [
      {
        id: 'overseas-card',
        tabLabel: '해외카드',
        korean: '해외 카드(Visa / Master)로\n결제할 수 있나요?',
        translated: 'Can I pay with a foreign card (Visa / Mastercard)?',
        hint: '점원에게 이 화면을 보여주세요',
      },
      {
        id: 'apple-pay',
        tabLabel: '애플페이·NFC',
        korean: '애플페이나 컨택리스(터치)\n결제가 되나요?',
        translated: 'Do you accept Apple Pay or contactless (NFC) payment?',
        hint: '터치 결제 / NFC 단말기 확인',
      },
      {
        id: 'retry-krw',
        tabLabel: '결제 거절됨',
        korean: '카드가 거절되었어요.\n원화(KRW)로 다시 시도해 주실 수 있나요?',
        translated: 'My card was declined. Could you please retry in KRW?',
        hint: '해외카드 승인 거절 시 원화 결제 재시도',
      },
      {
        id: 'cash-only',
        tabLabel: '현금 확인',
        korean: '카드가 안 되면 현금만 가능한가요?\n가까운 ATM이 어디인가요?',
        translated: 'Is it cash only? Where is the nearest ATM?',
        hint: '전통시장·노점·팝업스토어 확인용',
      },
    ],
  },
};