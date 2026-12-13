import { useState, useEffect } from 'react'
import './App.css'

// ===== 다국어 번역 =====
const T = {
  ko: {
    appTitle: '성분 스캐너',
    appSubtitle: '성분표를 입력하거나 사진을 올려주세요',
    photoLabel: '사진 촬영 / 업로드',
    camera: '카메라',
    upload: '사진 업로드',
    barcode: '바코드',
    tipTitle: '바코드 촬영 팁',
    tipBody: '바코드가 화면 가득 차도록, 아래 숫자가 선명하게 보이도록 찍어주세요.',
    tipNumbers: '숫자가 선명하게',
    inputLabel: '성분표 입력',
    inputPlaceholder: '여기에 성분표를 입력해주세요...\n(여러 줄 입력 가능)',
    analyzeBtn: '성분 분석하기',
    analyzeDone: '성분 분석 완료',
    errorTitle: '⚠️ 분석 중 오류가 발생했어요',
    errorRetry: '잠시 후 성분 분석하기 버튼을 다시 눌러주세요.',
    resultTitle: '분석 결과',
    resultTotal: (n) => `총 ${n}개 성분 분석 완료`,
    categoryLabel: '추정 제품',
    danger: '위험',
    warning: '주의',
    safe: '안전',
    dangerLabel: '위험 성분',
    warningLabel: '주의 성분',
    safeLabel: '안전 성분',
    unit: '개',
    colName: '성분명',
    colLevel: '위험도',
    colDesc: '설명',
    disclaimer: '* 본 결과는 참고용이며, 개인차가 있을 수 있습니다.',
    youtubeTitle: '관련 YouTube 영상',
    youtubeSubtitle: '이 제품과 관련된 인기 영상을 찾아보세요',
    youtubeDisclaimer: '* 링크를 탭하면 YouTube에서 검색 결과가 열립니다.',
    debugTitle: '분석 결과 (디버그 모드)',
    tabHome: '홈',
    tabHistory: '히스토리',
    tabFavorites: '즐겨찾기',
    historyTitle: '최근 스캔',
    historySubtitle: (n) => `최대 ${n}개까지 저장됩니다`,
    historyEmpty: '아직 스캔한 제품이 없어요',
    historyEmptyDesc: '홈에서 성분표를 촬영하면 여기에 자동으로 저장돼요.',
    goHome: '홈으로 가기',
    favTitle: '즐겨찾기',
    favSubtitle: '자주 보는 제품을 저장하세요',
    favEmpty: '즐겨찾기가 비어있어요',
    favEmptyDesc: '분석 결과나 히스토리에서 ⭐ 버튼을 눌러 추가하세요.',
    goHistory: '히스토리 보기',
    saved: (n) => `${n}개 저장됨`,
    clearAll: '전체 삭제',
    confirmDeleteItem: '이 항목을 삭제할까요?',
    confirmDeleteFav: '즐겨찾기에서 삭제할까요?',
    confirmClearHistory: '히스토리를 모두 삭제할까요? 즐겨찾기는 유지됩니다.',
    confirmClearFav: '즐겨찾기를 모두 삭제할까요?',
    unknownProduct: '제품명 미상',
    loading: ['성분표를 읽는 중...', '유해 성분 확인 중...', '건강 영향 분석 중...', '결과 정리 중...'],
    barcodeScanning: '바코드 인식 중...',
    barcodeDesc: '사진 속 바코드를 읽고 있어요',
    productSearching: '제품 정보 조회 중...',
    dbSearching: (cat) => `${cat} 데이터베이스 검색 중`,
    analysisPreparing: '성분 분석 준비 중...',
    productFetched: (name) => `${name} 성분을 가져왔어요`,
    ocrTitle: '성분표 읽는 중...',
    ocrDesc: '이미지에서 텍스트를 추출하고 있어요',
    aiPreparing: 'AI 분석 준비 중...',
    aiDesc: '성분 정보를 분석에 넘기고 있어요',
    step: (s, t) => `단계 ${s} / ${t}`,
    wait: '잠시만 기다려주세요...',
    barcodeFail: '바코드를 인식하지 못했어요. 바코드 아래 숫자가 선명하게 나오도록 다시 찍어주세요.',
    barcodeError: '바코드 인식 중 오류가 발생했어요. 다시 시도해주세요.',
    notInDb: '데이터베이스에 없는 제품이에요. 성분표를 직접 찍어주세요.',
    autoScanPrompt: '이 제품이 데이터베이스에 없어요.\n성분표를 카메라로 직접 찍으면 자동으로 등록돼요!',
    scanLabelNow: '성분표 촬영하기',
    productLookup: '제품 성분 조회 중...',
    lookupDesc: 'USDA 및 글로벌 데이터베이스 검색 중',
    serverError: '서버 연결에 실패했어요. 인터넷 연결을 확인하고 다시 시도해주세요.',
    food: '식품',
    cosmeticClean: '화장품/세제',
    generalProduct: '일반 제품',
    justNow: '방금 전',
    minAgo: (n) => `${n}분 전`,
    hourAgo: (n) => `${n}시간 전`,
    dayAgo: (n) => `${n}일 전`,
  },
  en: {
    appTitle: 'Ingredient Scanner',
    appSubtitle: 'Enter ingredients or take a photo',
    photoLabel: 'Photo / Upload',
    camera: 'Camera',
    upload: 'Upload',
    barcode: 'Barcode',
    tipTitle: 'Barcode Tip',
    tipBody: 'Make sure the barcode fills the frame and the numbers below are clearly visible.',
    tipNumbers: 'numbers are clear',
    inputLabel: 'Enter Ingredients',
    inputPlaceholder: 'Paste or type ingredient list here...\n(multiple lines OK)',
    analyzeBtn: 'Analyze Ingredients',
    analyzeDone: 'Analysis Complete',
    errorTitle: '⚠️ Analysis Error',
    errorRetry: 'Please try the Analyze button again in a moment.',
    resultTitle: 'Analysis Results',
    resultTotal: (n) => `${n} ingredients analyzed`,
    categoryLabel: 'Estimated Product',
    danger: 'Danger',
    warning: 'Caution',
    safe: 'Safe',
    dangerLabel: 'Danger',
    warningLabel: 'Caution',
    safeLabel: 'Safe',
    unit: '',
    colName: 'Ingredient',
    colLevel: 'Risk',
    colDesc: 'Description',
    disclaimer: '* Results are for reference only. Individual sensitivity may vary.',
    youtubeTitle: 'Related YouTube Videos',
    youtubeSubtitle: 'Find popular videos about this product',
    youtubeDisclaimer: '* Tap a link to open YouTube search results.',
    debugTitle: 'Results (Debug Mode)',
    tabHome: 'Home',
    tabHistory: 'History',
    tabFavorites: 'Favorites',
    historyTitle: 'Recent Scans',
    historySubtitle: (n) => `Up to ${n} saved`,
    historyEmpty: 'No scans yet',
    historyEmptyDesc: 'Scan an ingredient label on the Home tab to start saving here.',
    goHome: 'Go to Home',
    favTitle: 'Favorites',
    favSubtitle: 'Save products you check often',
    favEmpty: 'No favorites yet',
    favEmptyDesc: 'Tap the ⭐ button on a result or history item to add it.',
    goHistory: 'View History',
    saved: (n) => `${n} saved`,
    clearAll: 'Clear All',
    confirmDeleteItem: 'Delete this item?',
    confirmDeleteFav: 'Remove from favorites?',
    confirmClearHistory: 'Clear all history? Favorites will be kept.',
    confirmClearFav: 'Clear all favorites?',
    unknownProduct: 'Unknown Product',
    loading: ['Reading ingredients...', 'Checking harmful substances...', 'Analyzing health impact...', 'Preparing results...'],
    barcodeScanning: 'Scanning barcode...',
    barcodeDesc: 'Reading the barcode from the photo',
    productSearching: 'Looking up product...',
    dbSearching: (cat) => `Searching ${cat} database`,
    analysisPreparing: 'Preparing analysis...',
    productFetched: (name) => `Found ingredients for ${name}`,
    ocrTitle: 'Reading label...',
    ocrDesc: 'Extracting text from the image',
    aiPreparing: 'Preparing AI analysis...',
    aiDesc: 'Sending ingredients for analysis',
    step: (s, t) => `Step ${s} / ${t}`,
    wait: 'Please wait...',
    barcodeFail: 'Could not read barcode. Make sure the numbers below the barcode are clearly visible.',
    barcodeError: 'Error scanning barcode. Please try again.',
    notInDb: 'Product not found in any database. Please take a photo of the ingredient label.',
    autoScanPrompt: 'This product isn\'t in our database yet.\nTake a photo of the ingredient label — it\'ll be saved for the next person!',
    scanLabelNow: 'Scan Label Now',
    productLookup: 'Looking up product...',
    lookupDesc: 'Searching USDA & global databases',
    serverError: 'Could not connect to server. Check your internet and try again.',
    food: 'Food',
    cosmeticClean: 'Cosmetics',
    generalProduct: 'General',
    justNow: 'Just now',
    minAgo: (n) => `${n}m ago`,
    hourAgo: (n) => `${n}h ago`,
    dayAgo: (n) => `${n}d ago`,
  },
}

// 화면에 표시되는 버전 (배포할 때마다 올림 → 최신 앱인지 바로 확인 가능)
const APP_VERSION = 'v1.3.1'

const HISTORY_KEY = 'ingredient_scanner_history'
const FAVORITES_KEY = 'ingredient_scanner_favorites'
const FONTSIZE_KEY = 'ingredient_scanner_fontsize'
const LANG_KEY = 'ingredient_scanner_lang'
const MAX_HISTORY = 20
const FONT_SIZES = ['default', 'large', 'xl']

// SVG 아이콘들
const IconSearch = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
)

const IconCamera = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
)

const IconFolder = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
)

const IconBarcode = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14" />
  </svg>
)

const IconBulb = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.5.5.9 1.1 1 1.8v.5h6v-.5c.1-.7.5-1.3 1-1.8A7 7 0 0 0 12 2z" />
  </svg>
)

const IconLeaf = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19.2 2.96c1.4 9.3-.7 15.5-8.2 17.04M2 21c0-3 1.85-5.36 5.08-6" />
  </svg>
)

const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

const IconClipboard = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
    <rect x="9" y="3" width="6" height="4" rx="1" />
  </svg>
)

const IconPlay = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M8 5v14l11-7z" />
  </svg>
)

const IconExternal = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
)

const IconHome = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

const IconHistory = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <polyline points="3 3 3 8 8 8" />
    <polyline points="12 7 12 12 15 14" />
  </svg>
)

const IconStar = ({ filled }) => (
  <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
)

const IconTrash = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
)

const IconWarning = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)

// 제품 카테고리 이모지 매핑
const getCategoryEmoji = (productType) => {
  const map = {
    food: '🍽️',
    cosmetic: '💄',
    cleaning: '🧼',
    medicine: '💊',
    other: '📦',
  }
  return map[productType] || '📦'
}

// JSON 파싱 (응답이 잘려도 완성된 성분까지는 살려서 보여줌)
function salvageItems(text) {
  const items = []
  // 필드 순서와 상관없이 {...} 성분 객체를 하나씩 꺼내서 살림
  const re = /\{[^{}]*"level"[^{}]*\}/g
  let m
  while ((m = re.exec(text)) !== null) {
    try {
      const o = JSON.parse(m[0])
      if (o && o.name && o.level) items.push(o)
    } catch (e) { /* skip */ }
  }
  const pick = (key) => {
    const mm = text.match(new RegExp('"' + key + '"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"'))
    return mm ? mm[1] : undefined
  }
  return { items, category: pick('category'), product_type: pick('product_type'), youtube_searches: [] }
}


// 방화벽(WAF) 차단 방지: 성분 텍스트를 base64로 포장해서 전송
// ===== 진단 기록: 각 단계를 서버로 보내서 Claude가 직접 확인할 수 있게 함 =====
// (성분 원문은 보내지 않고 길이/상태/시간만 보냄)
const LOG_URL = 'https://ingredient-scanner-server.onrender.com/client-log'
function clientLog(ev, data = {}) {
  try {
    fetch(LOG_URL, { method: 'POST', body: JSON.stringify({ ev, v: APP_VERSION, ...data }), keepalive: true }).catch(() => {})
  } catch (e) { /* 기록 실패는 무시 */ }
}
if (typeof window !== 'undefined' && !window.__logInit) {
  window.__logInit = true
  window.addEventListener('error', (e) => clientLog('js_error', { msg: String(e.message).slice(0, 200), line: e.lineno }))
  window.addEventListener('unhandledrejection', (e) => clientLog('promise_error', { msg: String((e.reason && e.reason.message) || e.reason).slice(0, 200) }))
  clientLog('app_open', { ua: navigator.userAgent.slice(0, 120), w: window.innerWidth })

  // ===== 서버 깨우기 =====
  // Render 무료 서버는 15분 동안 안 쓰면 잠들고, 깨어나는 데 30~50초 걸림.
  // 앱을 여는 순간 미리 깨워두면 사용자가 사진을 찍을 때쯤엔 준비가 끝나 있음.
  const wakeServer = (reason) => {
    const t0 = Date.now()
    fetch('https://ingredient-scanner-server.onrender.com/health', { cache: 'no-store' })
      .then((r) => clientLog('wake', { reason, status: r.status, ms: Date.now() - t0 }))
      .catch(() => {})
  }
  wakeServer('open')
  // 앱을 켜둔 동안 10분마다 (화면이 보일 때만)
  setInterval(() => { if (document.visibilityState === 'visible') wakeServer('interval') }, 10 * 60 * 1000)
  // 다른 앱에 갔다가 돌아왔을 때
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wakeServer('resume') })
}

function toB64(str) {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function parseAnalysisResult(text) {
  if (!text) return { data: null, debug: 'text is empty' }
  let cleaned = text.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '')
  cleaned = cleaned.replace(/\s*```\s*$/i, '')
  cleaned = cleaned.trim()
  try {
    const firstBrace = cleaned.indexOf('{')
    const lastBrace = cleaned.lastIndexOf('}')
    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      return { data: null, debug: '중괄호 없음. 앞 200자: ' + cleaned.substring(0, 200) }
    }

    const jsonStr = cleaned.substring(firstBrace, lastBrace + 1)
    const parsed = JSON.parse(jsonStr)

    if (!parsed.items || !Array.isArray(parsed.items)) {
      return { data: null, debug: 'items 배열 없음. 파싱된 키: ' + Object.keys(parsed).join(', ') }
    }

    return { data: parsed, debug: null }
  } catch (e) {
    const salvaged = salvageItems(cleaned)
    if (salvaged.items.length > 0) return { data: salvaged, debug: null }
    return { data: null, debug: '파싱 오류: ' + e.message + '\n\n원본 시작 부분:\n' + text.substring(0, 300) }
  }
}

// 이미지 파일을 작은 썸네일 (Base64) 로 변환
function fileToThumbnail(file, maxSize = 200) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let w = img.width
        let h = img.height
        if (w > h) {
          if (w > maxSize) { h = h * (maxSize / w); w = maxSize }
        } else {
          if (h > maxSize) { w = w * (maxSize / h); h = maxSize }
        }
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.6))
        } catch {
          resolve(null)
        }
      }
      img.onerror = () => resolve(null)
      img.src = e.target.result
    }
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
}

// localStorage 안전 저장
function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch (e) {
    try {
      const hist = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
      if (hist.length > 1) {
        const trimmed = hist.slice(0, Math.floor(hist.length / 2))
        localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed))
        localStorage.setItem(key, value)
        return true
      }
    } catch (err) {
      console.error('localStorage 저장 실패:', err)
    }
    return false
  }
}

function App() {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem(LANG_KEY) || 'ko' } catch { return 'ko' }
  })
  const [fontSize, setFontSize] = useState(() => {
    try { return localStorage.getItem(FONTSIZE_KEY) || 'default' } catch { return 'default' }
  })
  const [activeTab, setActiveTab] = useState('home')
  const [ingredients, setIngredients] = useState('')
  const [result, setResult] = useState(null)
  const [rawResult, setRawResult] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState('')
  const [progress, setProgress] = useState(0)
  const [preview, setPreview] = useState(null)
  const [analyzedText, setAnalyzedText] = useState('')
  const [busyOverlay, setBusyOverlay] = useState({ show: false, title: '', subtitle: '', step: 0, totalSteps: 0 })
  const [busyProgress, setBusyProgress] = useState(0)

  const [history, setHistory] = useState([])
  const [favorites, setFavorites] = useState([])
  const [currentThumbnail, setCurrentThumbnail] = useState(null)
  const [currentId, setCurrentId] = useState(null)

  const t = T[lang] || T.ko

  // 언어 전환
  const toggleLang = () => {
    const next = lang === 'ko' ? 'en' : 'ko'
    setLang(next)
    try { localStorage.setItem(LANG_KEY, next) } catch {}
  }

  // 폰트 사이즈 변경
  const changeFontSize = (dir) => {
    const idx = FONT_SIZES.indexOf(fontSize)
    const nextIdx = dir === 'up' ? Math.min(idx + 1, FONT_SIZES.length - 1) : Math.max(idx - 1, 0)
    const next = FONT_SIZES[nextIdx]
    setFontSize(next)
    try { localStorage.setItem(FONTSIZE_KEY, next) } catch {}
  }

  // 초기 로드
  useEffect(() => {
    try {
      const h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
      const f = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]')
      setHistory(h)
      setFavorites(f)
    } catch (e) {
      console.error('저장된 데이터 불러오기 실패:', e)
    }
  }, [])

  useEffect(() => {
    if (!loading) return
    setProgress(0)
    setLoadingMsg(t.loading[0])

    let msgIndex = 0
    const msgInterval = setInterval(() => {
      msgIndex = (msgIndex + 1) % t.loading.length
      setLoadingMsg(t.loading[msgIndex])
    }, 1500)

    const progressInterval = setInterval(() => {
      setProgress(prev => prev < 90 ? prev + 2 : prev)
    }, 100)

    return () => {
      clearInterval(msgInterval)
      clearInterval(progressInterval)
    }
  }, [loading, lang])

  const showOverlay = (title, subtitle, step, totalSteps) => {
    setBusyOverlay({ show: true, title, subtitle, step, totalSteps })
    // 단계에 따라 목표 퍼센트 설정
    const targetPercent = Math.round((step / totalSteps) * 90)
    setBusyProgress(prev => Math.max(prev, targetPercent))
  }

  const hideOverlay = () => {
    setBusyProgress(100)
    setTimeout(() => {
      setBusyOverlay({ show: false, title: '', subtitle: '', step: 0, totalSteps: 0 })
      setBusyProgress(0)
    }, 300)
  }

  // busyProgress 부드러운 증가 애니메이션
  useEffect(() => {
    if (!busyOverlay.show) return
    const target = Math.round((busyOverlay.step / busyOverlay.totalSteps) * 90)
    const interval = setInterval(() => {
      setBusyProgress(prev => {
        if (prev >= target) { clearInterval(interval); return prev }
        // 목표에 가까울수록 천천히
        const increment = Math.max(1, Math.floor((target - prev) / 10))
        return Math.min(prev + increment, target)
      })
    }, 120)
    return () => clearInterval(interval)
  }, [busyOverlay.show, busyOverlay.step, busyOverlay.totalSteps])

  // 히스토리에 저장
  const saveToHistory = (parsedResult, ingredientText, thumbnail) => {
    const id = Date.now().toString()
    const dangerCount = parsedResult.items.filter(i => i.level === '위험').length
    const warningCount = parsedResult.items.filter(i => i.level === '주의').length
    const safeCount = parsedResult.items.filter(i => i.level === '안전').length

    const entry = {
      id,
      date: new Date().toISOString(),
      productName: parsedResult.category || t.unknownProduct,
      productType: parsedResult.product_type || 'other',
      dangerCount,
      warningCount,
      safeCount,
      thumbnail: thumbnail || null,
      ingredients: ingredientText,
      result: parsedResult,
    }

    setHistory(prev => {
      const next = [entry, ...prev].slice(0, MAX_HISTORY)
      safeSetItem(HISTORY_KEY, JSON.stringify(next))
      return next
    })

    setCurrentId(id)
    return id
  }

  // 즐겨찾기 토글
  const toggleFavorite = (id) => {
    const inFav = favorites.some(f => f.id === id)
    if (inFav) {
      const next = favorites.filter(f => f.id !== id)
      setFavorites(next)
      safeSetItem(FAVORITES_KEY, JSON.stringify(next))
    } else {
      let entry = history.find(h => h.id === id)
      if (entry) {
        const next = [entry, ...favorites]
        setFavorites(next)
        safeSetItem(FAVORITES_KEY, JSON.stringify(next))
      }
    }
  }

  // 항목 열기
  const openEntry = (entry) => {
    setIngredients(entry.ingredients)
    setResult(entry.result)
    setAnalyzedText(entry.ingredients)
    setPreview(entry.thumbnail || null)
    setCurrentThumbnail(entry.thumbnail || null)
    setCurrentId(entry.id)
    setRawResult('')
    setErrorMsg('')
    setActiveTab('home')
    window.scrollTo(0, 0)
  }

  // 삭제
  const deleteHistoryItem = (id) => {
    if (!confirm(t.confirmDeleteItem)) return
    const next = history.filter(h => h.id !== id)
    setHistory(next)
    safeSetItem(HISTORY_KEY, JSON.stringify(next))
  }

  const deleteFavoriteItem = (id) => {
    if (!confirm(t.confirmDeleteFav)) return
    const next = favorites.filter(f => f.id !== id)
    setFavorites(next)
    safeSetItem(FAVORITES_KEY, JSON.stringify(next))
  }

  const clearAllHistory = () => {
    if (!confirm(t.confirmClearHistory)) return
    setHistory([])
    localStorage.removeItem(HISTORY_KEY)
  }

  const clearAllFavorites = () => {
    if (!confirm(t.confirmClearFav)) return
    setFavorites([])
    localStorage.removeItem(FAVORITES_KEY)
  }

  const runOCR = async (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = async (e) => {
        const imageData = e.target.result
        const tOcr = Date.now()
        clientLog('ocr_start', { kb: Math.round(imageData.length * 0.75 / 1024) })
        try {
          const response = await fetch('https://ingredient-scanner-server.onrender.com/ocr', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageData })
          })
          const data = await response.json()
          clientLog('ocr_done', { status: response.status, textLen: (data.text || '').length, ms: Date.now() - tOcr, err: data.error || '' })
          resolve(data.text || '')
        } catch (error) {
          clientLog('ocr_fail', { msg: String(error && error.message).slice(0, 200), ms: Date.now() - tOcr })
          resolve('')
        }
      }
      reader.readAsDataURL(file)
    })
  }

  const [pendingBarcode, setPendingBarcode] = useState(null)
  const [showScanPrompt, setShowScanPrompt] = useState(false)

  const scanBarcode = async (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = async (e) => {
        const imageData = e.target.result
        try {
          const response = await fetch('https://ingredient-scanner-server.onrender.com/barcode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageData })
          })
          const data = await response.json()
          if (data.barcode) {
            await fetchProductByBarcode(data.barcode)
          } else {
            hideOverlay()
            setErrorMsg(t.barcodeFail)
          }
        } catch (error) {
          hideOverlay()
          setErrorMsg(t.barcodeError)
        }
        resolve()
      }
      reader.readAsDataURL(file)
    })
  }

  const fetchProductByBarcode = async (barcode) => {
    // 서버에서 USDA → Open Food Facts → Open Beauty Facts 순차 조회
    showOverlay(t.productLookup, t.lookupDesc, 2, 3)

    try {
      const response = await fetch('https://ingredient-scanner-server.onrender.com/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode })
      })
      const data = await response.json()

      if (data.found && data.ingredients) {
        setIngredients(data.ingredients)
        showOverlay(t.analysisPreparing, t.productFetched(data.productName || barcode), 3, 3)
        await analyzeIngredients(data.ingredients, true)
        return
      }
    } catch (err) {
      console.error('Barcode lookup error:', err)
    }

    // 못 찾음 → 사진 스캔 화면으로 자동 전환
    hideOverlay()
    setPendingBarcode(barcode)
    setShowScanPrompt(true)
  }

  // 바코드 제품 못 찾았을 때 사진 스캔으로 전환
  const handleBarcodeFallbackScan = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setShowScanPrompt(false)
    setPreview(URL.createObjectURL(file))

    showOverlay(t.ocrTitle, t.ocrDesc, 1, 3)
    fileToThumbnail(file).then(thumb => setCurrentThumbnail(thumb))

    const text = await runOCR(file)
    setIngredients(text)

    if (text.trim()) {
      // 성분표 분석하고, 결과를 이 바코드 번호로 서버에 저장 (다음 사용자를 위해)
      showOverlay(t.aiPreparing, t.aiDesc, 2, 3)
      await analyzeIngredients(text, true)

      // 분석 성공 후 → 바코드와 성분을 서버 캐시에 저장
      if (pendingBarcode && text.trim()) {
        try {
          await fetch('https://ingredient-scanner-server.onrender.com/barcode-save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              barcode: pendingBarcode,
              productName: '',
              ingredients_b64: toB64(text.trim())
            })
          })
          console.log('Barcode saved for future users:', pendingBarcode)
        } catch (e) {
          // 저장 실패해도 사용자 경험에 영향 없음
        }
      }
      setPendingBarcode(null)
    } else {
      hideOverlay()
    }
  }

  const resetResults = () => {
    setIngredients('')
    setResult(null)
    setRawResult('')
    setErrorMsg('')
    setAnalyzedText('')
    setCurrentId(null)
    setCurrentThumbnail(null)
    setShowScanPrompt(false)
    setPendingBarcode(null)
  }

  const handlePhotoCapture = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    clientLog('photo_camera', { kb: Math.round(file.size / 1024), type: file.type })

    setPreview(URL.createObjectURL(file))
    resetResults()

    // 로딩을 즉시 먼저 띄움!
    showOverlay(t.ocrTitle, t.ocrDesc, 1, 3)

    // 썸네일은 백그라운드로 (기다리지 않음)
    fileToThumbnail(file).then(thumb => setCurrentThumbnail(thumb))

    const text = await runOCR(file)
    setIngredients(text)

    if (text.trim()) {
      showOverlay(t.aiPreparing, t.aiDesc, 2, 3)
      await analyzeIngredients(text, true)
    } else {
      hideOverlay()
    }
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    clientLog('photo_upload', { kb: Math.round(file.size / 1024), type: file.type })

    setPreview(URL.createObjectURL(file))
    resetResults()

    // 로딩을 즉시 먼저 띄움!
    showOverlay(t.ocrTitle, t.ocrDesc, 1, 3)

    // 썸네일은 백그라운드로
    fileToThumbnail(file).then(thumb => setCurrentThumbnail(thumb))

    const text = await runOCR(file)
    setIngredients(text)

    if (text.trim()) {
      showOverlay(t.aiPreparing, t.aiDesc, 2, 3)
      await analyzeIngredients(text, true)
    } else {
      hideOverlay()
    }
  }

  const handleBarcodeCapture = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setPreview(URL.createObjectURL(file))
    resetResults()

    // 로딩을 즉시 먼저 띄움!
    showOverlay(t.barcodeScanning, t.barcodeDesc, 1, 3)

    // 썸네일은 백그라운드로
    fileToThumbnail(file).then(thumb => setCurrentThumbnail(thumb))

    await scanBarcode(file)
  }

  const analyzeIngredients = async (text, skipOverlayHide = false) => {
    clientLog('analyze_start', { len: (text || '').length, empty: !(text || '').trim(), lang })
    const tA = Date.now()
    if (!text.trim()) {
      if (!skipOverlayHide) hideOverlay()
      return
    }
    setLoading(true)
    setResult(null)
    setRawResult('')
    setErrorMsg('')

    // 분석 단계로 오버레이 업데이트 (끄지 않음!)
    showOverlay(t.loading[1], t.loading[2], 3, 3)

    // 언어는 서버에 따로 알려줌 (ko: 한국 라벨 표기 성분명, en: 영어)
    const textToSend = text

    try {
      const response = await fetch('https://ingredient-scanner-server.onrender.com/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ingredients_b64: toB64(textToSend), lang })
      })

      clientLog('analyze_response', { status: response.status, ms: Date.now() - tA })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const data = await response.json()
      setProgress(100)
      setTimeout(() => {
        hideOverlay()
        if (data.error) {
          clientLog('analyze_server_error', { err: String(data.error).slice(0, 200) })
          setErrorMsg(data.error)
        } else if (data.result) {
          const { data: parsed, debug } = parseAnalysisResult(data.result)
          clientLog('analyze_parsed', { ok: !!parsed, items: parsed ? parsed.items.length : 0, debug: debug ? String(debug).slice(0, 150) : '' })
          if (parsed) {
            setResult(parsed)
            setAnalyzedText(text)
            saveToHistory(parsed, text, currentThumbnail)
          } else {
            setRawResult('[디버그 정보]\n' + debug + '\n\n[원본 응답]\n' + data.result)
            setAnalyzedText(text)
          }
        }
        if (!data.error && !data.result) {
          clientLog('analyze_empty', { keys: Object.keys(data || {}).join(',') })
          setErrorMsg(t.serverError + ' [empty response]')
        }
        setLoading(false)
        setProgress(0)
      }, 300)
    } catch (error) {
      hideOverlay()
      clientLog('analyze_fail', { msg: String(error && error.message).slice(0, 200), ms: Date.now() - tA })
      // 화면에 실제 원인을 같이 표시 (예: HTTP 403, Failed to fetch)
      setErrorMsg(t.serverError + ' [' + (error && error.message ? error.message : 'unknown') + ']')
      setLoading(false)
      setProgress(0)
    }
  }

  const analyze = async () => {
    await analyzeIngredients(ingredients)
  }

  const isAnalyzed = (result || rawResult) && ingredients.trim() === analyzedText.trim()

  const counts = result ? {
    danger: result.items.filter(i => i.level === '위험').length,
    warning: result.items.filter(i => i.level === '주의').length,
    safe: result.items.filter(i => i.level === '안전').length,
    total: result.items.length,
  } : null

  const buildYouTubeSearchUrl = (query) => {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query)
  }

  // 분석 결과/오류가 나오면 화면을 자동으로 그 위치까지 내려줌
  // (사진 미리보기와 긴 성분표 때문에 결과가 화면 밖에 있어서 안 보이던 문제)
  useEffect(() => {
    if (activeTab !== 'home') return
    if (!result && !rawResult && !errorMsg) return
    const timer = setTimeout(() => {
      const el = document.querySelector('.result-card, .error-message')
      clientLog('screen_shown', { cards: document.querySelectorAll('.ingredient-item').length, errorBox: !!document.querySelector('.error-message'), debugBox: !!rawResult })
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 150)
    return () => clearTimeout(timer)
  }, [result, rawResult, errorMsg, activeTab])

  const isFavorited = currentId && favorites.some(f => f.id === currentId)

  // 날짜 포맷
  const formatDate = (isoString) => {
    const d = new Date(isoString)
    const now = new Date()
    const diffMs = now - d
    const diffMin = Math.floor(diffMs / 60000)
    const diffHour = Math.floor(diffMs / 3600000)
    const diffDay = Math.floor(diffMs / 86400000)

    if (diffMin < 1) return t.justNow
    if (diffMin < 60) return t.minAgo(diffMin)
    if (diffHour < 24) return t.hourAgo(diffHour)
    if (diffDay < 7) return t.dayAgo(diffDay)
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  }

  // 위험도 레이블 번역
  const levelLabel = (level) => {
    if (level === '위험') return t.danger
    if (level === '주의') return t.warning
    if (level === '안전') return t.safe
    return level
  }

  // 리스트 아이템 렌더링
  const renderListItem = (entry, onDelete) => {
    const hasDanger = entry.dangerCount > 0
    const inFav = favorites.some(f => f.id === entry.id)
    return (
      <div key={entry.id} className="list-item" onClick={() => openEntry(entry)}>
        <div className="list-item-thumb">
          {entry.thumbnail ? (
            <img src={entry.thumbnail} alt="" />
          ) : (
            <span className="list-item-emoji">{getCategoryEmoji(entry.productType)}</span>
          )}
          {hasDanger && (
            <span className="list-item-warning-badge" title={t.danger}>
              <IconWarning />
            </span>
          )}
        </div>
        <div className="list-item-body">
          <div className="list-item-title">{entry.productName}</div>
          <div className="list-item-date">{formatDate(entry.date)}</div>
          <div className="list-item-counts">
            <span className="mini-count mini-danger">{t.danger} {entry.dangerCount}</span>
            <span className="mini-count mini-warning">{t.warning} {entry.warningCount}</span>
            <span className="mini-count mini-safe">{t.safe} {entry.safeCount}</span>
          </div>
        </div>
        <div className="list-item-actions" onClick={(e) => e.stopPropagation()}>
          <button
            className={`icon-btn star-btn ${inFav ? 'star-active' : ''}`}
            onClick={() => toggleFavorite(entry.id)}
          >
            <IconStar filled={inFav} />
          </button>
          <button
            className="icon-btn trash-btn"
            onClick={() => onDelete(entry.id)}
          >
            <IconTrash />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`app-wrapper fs-${fontSize}`}>
      <div className="container">
        {loading && (
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        )}

        {busyOverlay.show && (
          <div className="busy-overlay">
            <div className="busy-modal">
              <div className="busy-progress-ring">
                <svg viewBox="0 0 100 100">
                  <circle className="ring-bg" cx="50" cy="50" r="42" />
                  <circle
                    className="ring-fill"
                    cx="50" cy="50" r="42"
                    strokeDasharray={`${busyProgress * 2.64} 264`}
                  />
                </svg>
                <span className="ring-number">{busyProgress}%</span>
              </div>
              <h3 className="busy-title">{busyOverlay.title}</h3>
              <p className="busy-subtitle">{busyOverlay.subtitle}</p>
              <div className="busy-bar-wrap">
                <div className="busy-bar-fill" style={{ width: `${busyProgress}%` }} />
              </div>
              <p className="busy-hint">{t.wait}</p>
            </div>
          </div>
        )}

        {/* ========== 상단 컨트롤 바 ========== */}
        <div className="control-bar">
          <div className="font-controls">
            <button
              className="ctrl-btn"
              onClick={() => changeFontSize('down')}
              disabled={fontSize === 'default'}
            >
              A-
            </button>
            <button
              className="ctrl-btn"
              onClick={() => changeFontSize('up')}
              disabled={fontSize === 'xl'}
            >
              A+
            </button>
          </div>
          <span style={{ fontSize: 12, color: '#7a8a7c', fontWeight: 600 }}>{APP_VERSION}</span>
          <button className="ctrl-btn lang-btn" onClick={toggleLang}>
            {lang === 'ko' ? 'EN' : 'Korean'}
          </button>
        </div>

        {/* ========== 홈 탭 ========== */}
        {activeTab === 'home' && (
          <>
            <div className="header">
              <div className="header-icon">
                <IconSearch />
              </div>
              <div>
                <h1 className="header-title">{t.appTitle}</h1>
                <p className="header-subtitle">{t.appSubtitle}</p>
              </div>
            </div>

            <div className="card">
              <label className="label">{t.photoLabel}</label>

              <div className="upload-buttons">
                <label className="button-webcam">
                  <IconCamera />
                  <span>{t.camera}</span>
                  <input type="file" accept="image/*" capture="environment" onChange={handlePhotoCapture} style={{ display: 'none' }} />
                </label>
                <label className="button-upload">
                  <IconFolder />
                  <span>{t.upload}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                </label>
                <label className="button-webcam">
                  <IconBarcode />
                  <span>{t.barcode}</span>
                  <input type="file" accept="image/*" capture="environment" onChange={handleBarcodeCapture} style={{ display: 'none' }} />
                </label>
              </div>

              <div className="tip-box">
                <IconBulb />
                <div>
                  <b>{t.tipTitle}</b>: {t.tipBody}
                </div>
              </div>

              {preview && <img src={preview} alt="" className="preview-img" />}
            </div>

            {/* 바코드 제품 없을 때 → 사진 스캔 유도 (맨 위에 눈에 띄게) */}
            {showScanPrompt && (
              <div className="card scan-prompt-card">
                <div className="scan-prompt-emoji">📸</div>
                <p className="scan-prompt-text">{t.autoScanPrompt}</p>
                <label className="button scan-prompt-btn">
                  <IconCamera />
                  <span>{t.scanLabelNow}</span>
                  <input type="file" accept="image/*" capture="environment" onChange={handleBarcodeFallbackScan} style={{ display: 'none' }} />
                </label>
              </div>
            )}

            <div className="card">
              <label className="label">{t.inputLabel}</label>
              <textarea
                className="textarea"
                placeholder={t.inputPlaceholder}
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                disabled={loading}
              />
              <button
                className={`button ${loading ? 'button-loading' : ''}`}
                onClick={analyze}
                disabled={loading || busyOverlay.show || isAnalyzed}
                style={isAnalyzed ? { background: '#4caf50', color: '#fff', cursor: 'not-allowed' } : undefined}
              >
                {loading ? (
                  <span className="loading-content">
                    <span className="spinner" />
                    {loadingMsg} ({progress}%)
                  </span>
                ) : isAnalyzed ? (
                  <><IconCheck /> {t.analyzeDone}</>
                ) : (
                  <><IconLeaf /> {t.analyzeBtn}</>
                )}
              </button>
            </div>

            {errorMsg && (
              <div className="card">
                <div className="error-message">
                  <strong>{t.errorTitle}</strong><br />
                  {errorMsg}<br /><br />
                  {t.errorRetry}
                </div>
              </div>
            )}

            {result && counts && (
              <>
                <div className="card result-card">
                  <div className="result-header">
                    <span className="result-header-icon"><IconClipboard /></span>
                    <h2 className="result-title">{t.resultTitle}</h2>
                    {currentId && (
                      <button
                        className={`icon-btn star-btn header-star ${isFavorited ? 'star-active' : ''}`}
                        onClick={() => toggleFavorite(currentId)}
                      >
                        <IconStar filled={isFavorited} />
                      </button>
                    )}
                  </div>
                  <p className="result-subtitle">{t.resultTotal(counts.total)}</p>

                  {result.category && (
                    <div className="category-badge">
                      <span className="category-emoji">{getCategoryEmoji(result.product_type)}</span>
                      <div>
                        <div className="category-label">{t.categoryLabel}</div>
                        <div className="category-name">{result.category}</div>
                      </div>
                    </div>
                  )}

                  <div className="count-cards">
                    <div className="count-card count-danger">
                      <div className="count-card-label">{t.dangerLabel}</div>
                      <div className="count-card-number">{counts.danger}{t.unit}</div>
                    </div>
                    <div className="count-card count-warning">
                      <div className="count-card-label">{t.warningLabel}</div>
                      <div className="count-card-number">{counts.warning}{t.unit}</div>
                    </div>
                    <div className="count-card count-safe">
                      <div className="count-card-label">{t.safeLabel}</div>
                      <div className="count-card-number">{counts.safe}{t.unit}</div>
                    </div>
                  </div>

                  <div className="ingredient-list">
                    {[...result.items].sort((a, b) => { const order = { "위험": 0, "주의": 1, "안전": 2 }; return (order[a.level] ?? 3) - (order[b.level] ?? 3) }).map((item, idx) => {
                      const cls = item.level === '위험' ? 'danger' : item.level === '주의' ? 'warning' : 'safe'
                      return (
                        <div key={idx} className={`ingredient-item ingredient-${cls}`}>
                          <div className="ingredient-top">
                            <span className="ingredient-name">
                              {item.name}
                              {item.original && item.original.trim().toLowerCase() !== String(item.name).trim().toLowerCase() && (
                                <span className="ingredient-orig">{item.original}</span>
                              )}
                            </span>
                            <span className={`level-badge level-${cls}`}>{levelLabel(item.level)}</span>
                          </div>
                          {item.description && <p className="ingredient-desc">{item.description}</p>}
                        </div>
                      )
                    })}
                  </div>

                  <p className="result-disclaimer">{t.disclaimer}</p>
                </div>

                {result.youtube_searches && result.youtube_searches.length > 0 && (
                  <div className="card youtube-card">
                    <div className="result-header">
                      <span className="result-header-icon youtube-icon-color"><IconPlay /></span>
                      <h2 className="result-title">{t.youtubeTitle}</h2>
                    </div>
                    <p className="result-subtitle">{t.youtubeSubtitle}</p>

                    <div className="youtube-links">
                      {result.youtube_searches.map((query, idx) => (
                        <a
                          key={idx}
                          href={buildYouTubeSearchUrl(query)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="youtube-link"
                        >
                          <span className="youtube-link-play"><IconPlay /></span>
                          <span className="youtube-link-text">{query}</span>
                          <span className="youtube-link-arrow"><IconExternal /></span>
                        </a>
                      ))}
                    </div>

                    <p className="result-disclaimer">{t.youtubeDisclaimer}</p>
                  </div>
                )}
              </>
            )}

            {!result && rawResult && (
              <div className="card result-card">
                <div className="result-header">
                  <span className="result-header-icon"><IconClipboard /></span>
                  <h2 className="result-title">{t.debugTitle}</h2>
                </div>
                <div className="result-text">
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0, fontSize: 14 }}>{rawResult}</pre>
                </div>
              </div>
            )}
          </>
        )}

        {/* ========== 히스토리 탭 ========== */}
        {activeTab === 'history' && (
          <>
            <div className="header">
              <div className="header-icon">
                <IconHistory />
              </div>
              <div style={{ flex: 1 }}>
                <h1 className="header-title">{t.historyTitle}</h1>
                <p className="header-subtitle">{t.historySubtitle(MAX_HISTORY)}</p>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="card empty-state">
                <div className="empty-emoji">📋</div>
                <h3 className="empty-title">{t.historyEmpty}</h3>
                <p className="empty-desc">{t.historyEmptyDesc}</p>
                <button className="button empty-btn" onClick={() => setActiveTab('home')}>
                  {t.goHome}
                </button>
              </div>
            ) : (
              <>
                <div className="list-toolbar">
                  <span className="list-count">{t.saved(history.length)}</span>
                  <button className="text-btn text-btn-danger" onClick={clearAllHistory}>
                    <IconTrash /> {t.clearAll}
                  </button>
                </div>
                <div className="list-wrap">
                  {history.map(entry => renderListItem(entry, deleteHistoryItem))}
                </div>
              </>
            )}
          </>
        )}

        {/* ========== 즐겨찾기 탭 ========== */}
        {activeTab === 'favorites' && (
          <>
            <div className="header">
              <div className="header-icon" style={{ color: '#e8a63a' }}>
                <IconStar filled={true} />
              </div>
              <div style={{ flex: 1 }}>
                <h1 className="header-title">{t.favTitle}</h1>
                <p className="header-subtitle">{t.favSubtitle}</p>
              </div>
            </div>

            {favorites.length === 0 ? (
              <div className="card empty-state">
                <div className="empty-emoji">⭐</div>
                <h3 className="empty-title">{t.favEmpty}</h3>
                <p className="empty-desc">{t.favEmptyDesc}</p>
                <button className="button empty-btn" onClick={() => setActiveTab('history')}>
                  {t.goHistory}
                </button>
              </div>
            ) : (
              <>
                <div className="list-toolbar">
                  <span className="list-count">{t.saved(favorites.length)}</span>
                  <button className="text-btn text-btn-danger" onClick={clearAllFavorites}>
                    <IconTrash /> {t.clearAll}
                  </button>
                </div>
                <div className="list-wrap">
                  {favorites.map(entry => renderListItem(entry, deleteFavoriteItem))}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* ========== 하단 탭바 ========== */}
      <nav className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'home' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('home')}
        >
          <IconHome />
          <span>{t.tabHome}</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'history' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <IconHistory />
          <span>{t.tabHistory}</span>
          {history.length > 0 && <span className="tab-badge">{history.length}</span>}
        </button>
        <button
          className={`tab-btn ${activeTab === 'favorites' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('favorites')}
        >
          <IconStar filled={activeTab === 'favorites'} />
          <span>{t.tabFavorites}</span>
          {favorites.length > 0 && <span className="tab-badge">{favorites.length}</span>}
        </button>
      </nav>
    </div>
  )
}

export default App