import express from 'express'
import cors from 'cors'
import fetch from 'node-fetch'
import dotenv from 'dotenv'
import { MultiFormatReader, BarcodeFormat, DecodeHintType, RGBLuminanceSource, BinaryBitmap, HybridBinarizer } from '@zxing/library'
import { Jimp } from 'jimp'
import crypto from 'crypto'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json({ limit: '10mb' }))

// ===== 진단 기록 (최근 100건, 서버 재시작하면 사라짐) =====
// 성분 텍스트 원문은 저장하지 않고 길이와 앞부분 40자만 남김
const debugLog = []
function dlog(entry) {
  debugLog.push({ t: new Date().toISOString(), ...entry })
  if (debugLog.length > 100) debugLog.shift()
}
app.post('/client-log', express.text({ type: '*/*', limit: '50kb' }), (req, res) => {
  try { dlog({ src: 'app', ...JSON.parse(req.body) }) } catch (e) { dlog({ src: 'app', raw: String(req.body).slice(0, 200) }) }
  res.sendStatus(204)
})
app.get('/debug/log', (req, res) => res.json(debugLog.slice(-60)))

// 서버 깨우기용 가벼운 주소 (앱을 열 때 호출 → 잠든 서버를 미리 깨움)
app.get('/health', (req, res) => res.json({ ok: true, t: Date.now() }))


// 방화벽(WAF) 우회: 프론트에서 base64로 포장한 텍스트를 풀어줌
function decodeText(body, plainKey, b64Key) {
  if (body && body[b64Key]) {
    try { return Buffer.from(body[b64Key], 'base64').toString('utf8') } catch (e) { /* fall through */ }
  }
  return (body && body[plainKey]) || ''
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

// ===== 캐싱 시스템 =====
const analysisCache = new Map()
const CACHE_MAX_SIZE = 500
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000 // 7일

// 바코드 → 제품 성분 캐시 (자체 DB 역할)
// 한 번이라도 성분을 찾은 바코드는 여기에 저장 → 다음 사용자는 API 호출 없이 즉시 응답
const barcodeCache = new Map()
const BARCODE_CACHE_MAX = 2000
const BARCODE_CACHE_TTL = 30 * 24 * 60 * 60 * 1000 // 30일

function getCacheKey(text) {
  const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ')
  return crypto.createHash('md5').update(normalized).digest('hex')
}

function getCachedResult(key) {
  const entry = analysisCache.get(key)
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    analysisCache.delete(key)
    return null
  }
  return entry.result
}

function setCachedResult(key, result) {
  if (analysisCache.size >= CACHE_MAX_SIZE) {
    const oldestKey = analysisCache.keys().next().value
    analysisCache.delete(oldestKey)
  }
  analysisCache.set(key, { result, timestamp: Date.now() })
}

function getCachedBarcode(barcode) {
  const entry = barcodeCache.get(barcode)
  if (!entry) return null
  if (Date.now() - entry.timestamp > BARCODE_CACHE_TTL) {
    barcodeCache.delete(barcode)
    return null
  }
  return entry
}

function setCachedBarcode(barcode, data) {
  if (barcodeCache.size >= BARCODE_CACHE_MAX) {
    const oldestKey = barcodeCache.keys().next().value
    barcodeCache.delete(oldestKey)
  }
  barcodeCache.set(barcode, { ...data, timestamp: Date.now() })
}

// ===== 사용량 추적 =====
const usageStats = {
  totalScans: 0,
  totalOCR: 0,
  totalBarcode: 0,
  cacheHits: 0,
  dailyStats: {},  // { '2026-08-14': { scans: 5, uniqueIPs: Set, ocr: 3, barcode: 2 } }
}

function trackUsage(type, req) {
  const today = new Date().toISOString().split('T')[0]
  if (!usageStats.dailyStats[today]) {
    usageStats.dailyStats[today] = { scans: 0, ocr: 0, barcode: 0, cacheHits: 0, uniqueIPs: new Set() }
  }

  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown'
  usageStats.dailyStats[today].uniqueIPs.add(ip)

  if (type === 'scan') {
    usageStats.totalScans++
    usageStats.dailyStats[today].scans++
  } else if (type === 'ocr') {
    usageStats.totalOCR++
    usageStats.dailyStats[today].ocr++
  } else if (type === 'barcode') {
    usageStats.totalBarcode++
    usageStats.dailyStats[today].barcode++
  } else if (type === 'barcode_lookup') {
    usageStats.dailyStats[today].barcode++
    usageStats.totalBarcode++
  } else if (type === 'cacheHit') {
    usageStats.cacheHits++
    usageStats.dailyStats[today].cacheHits++
  }

  // 30일 이상 된 통계 삭제
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 30)
  const cutoffStr = cutoff.toISOString().split('T')[0]
  for (const date of Object.keys(usageStats.dailyStats)) {
    if (date < cutoffStr) delete usageStats.dailyStats[date]
  }
}

// ===== 사용량 확인 API =====
app.get('/stats', (req, res) => {
  const summary = {}
  for (const [date, data] of Object.entries(usageStats.dailyStats)) {
    summary[date] = {
      scans: data.scans,
      ocr: data.ocr,
      barcode: data.barcode,
      cacheHits: data.cacheHits,
      uniqueUsers: data.uniqueIPs.size,
    }
  }

  res.json({
    total: {
      scans: usageStats.totalScans,
      ocr: usageStats.totalOCR,
      barcode: usageStats.totalBarcode,
      cacheHits: usageStats.cacheHits,
      cacheSize: analysisCache.size,
      barcodeCacheSize: barcodeCache.size,
    },
    daily: summary,
  })
})

// ===== 바코드 → 제품 성분 조회 (서버 측, USDA 우선) =====
async function lookupBarcode(barcode) {
  // 1) 자체 캐시 확인
  const cached = getCachedBarcode(barcode)
  if (cached) {
    console.log('Barcode cache hit:', barcode)
    return { found: true, source: 'cache', ...cached }
  }

  // 2) USDA FoodData Central (미국 식품 — API 키 필요)
  if (process.env.USDA_API_KEY) {
    try {
      const usdaUrl = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${process.env.USDA_API_KEY}&query=${barcode}&dataType=Branded&pageSize=1`
      const resp = await fetch(usdaUrl)
      const data = await resp.json()
      if (data.foods && data.foods.length > 0) {
        const food = data.foods[0]
        // gtinUpc가 바코드와 일치하는지 확인
        if (food.gtinUpc === barcode || food.gtinUpc?.endsWith(barcode) || barcode.endsWith(food.gtinUpc || '')) {
          const ingredientText = food.ingredients || ''
          const productName = food.description || food.brandName || 'Unknown Product'
          if (ingredientText) {
            const result = { productName, ingredients: ingredientText, source: 'USDA' }
            setCachedBarcode(barcode, result)
            return { found: true, ...result }
          }
        }
      }
    } catch (e) {
      console.error('USDA lookup error:', e.message)
    }
  }

  // 3) Open Food Facts
  try {
    const resp = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`)
    const data = await resp.json()
    if (data.status === 1 && data.product) {
      const ingredientText = data.product.ingredients_text || data.product.ingredients_text_en || ''
      const productName = data.product.product_name || data.product.product_name_en || 'Unknown Product'
      if (ingredientText) {
        const result = { productName, ingredients: ingredientText, source: 'Open Food Facts' }
        setCachedBarcode(barcode, result)
        return { found: true, ...result }
      }
    }
  } catch (e) {
    console.error('Open Food Facts error:', e.message)
  }

  // 4) Open Beauty Facts
  try {
    const resp = await fetch(`https://world.openbeautyfacts.org/api/v0/product/${barcode}.json`)
    const data = await resp.json()
    if (data.status === 1 && data.product) {
      const ingredientText = data.product.ingredients_text || data.product.ingredients_text_en || ''
      const productName = data.product.product_name || data.product.product_name_en || 'Unknown Product'
      if (ingredientText) {
        const result = { productName, ingredients: ingredientText, source: 'Open Beauty Facts' }
        setCachedBarcode(barcode, result)
        return { found: true, ...result }
      }
    }
  } catch (e) {
    console.error('Open Beauty Facts error:', e.message)
  }

  // 5) 없음 → 프론트에서 사진 스캔으로 전환하도록 알림
  return { found: false }
}

// ===== 바코드 제품 조회 API (새로 추가) =====
app.post('/lookup', async (req, res) => {
  try {
    const { barcode } = req.body
    trackUsage('barcode_lookup', req)
    const result = await lookupBarcode(barcode)
    res.json(result)
  } catch (error) {
    console.error('/lookup error:', error)
    res.status(500).json({ found: false, error: error.message })
  }
})

// ===== 사진 분석 후 바코드 캐시에 저장 (사용자 기여) =====
app.post('/barcode-save', async (req, res) => {
  try {
    const { barcode, productName } = req.body
    const ingredients = decodeText(req.body, 'ingredients', 'ingredients_b64')
    if (barcode && ingredients) {
      setCachedBarcode(barcode, { productName: productName || 'User Scanned', ingredients, source: 'user_scan' })
      console.log('Barcode saved by user scan:', barcode)
      res.json({ saved: true })
    } else {
      res.json({ saved: false })
    }
  } catch (error) {
    res.status(500).json({ saved: false, error: error.message })
  }
})

// ===== Claude API 호출 (Sonnet 5.5) =====
async function callAnthropicAPI(ingredients, maxRetries = 3, lang = 'ko') {
  const isKo = lang !== 'en'
  const langRules = isKo ? [
    'OUTPUT LANGUAGE: Korean (for Korean users).',
    '- "name": the ingredient name in natural Korean exactly as it is written on Korean product labels (식품 원재료명 / 화장품 전성분 표기). Do NOT transliterate or translate word-by-word. Use the standard term Koreans actually see on packages.',
    '  Examples: Soybean Oil → 대두유, Palm Oil → 팜유, Salt → 정제소금, Sugar → 설탕, Enriched Wheat Flour → 밀가루(강화), Potato Starch → 감자전분, Monosodium Glutamate → L-글루탐산나트륨(MSG), Disodium Inosinate → 5\'-이노신산이나트륨, Disodium Guanylate → 5\'-구아닐산이나트륨, Potassium Carbonate → 탄산칼륨, Sodium Carbonate → 탄산나트륨, Hydrolyzed Soy Protein → 대두가수분해단백, Yeast Extract → 효모추출물, Maltodextrin → 말토덱스트린, Tocopherols → 토코페롤(비타민E), Caramel Color → 카라멜색소, Citric Acid → 구연산, Guar Gum → 구아검, Water/Aqua → 정제수, Glycerin → 글리세린, Fragrance/Parfum → 향료, Sodium Laureth Sulfate → 소듐라우레스설페이트',
    '- "original": the ingredient name exactly as written in the input text (usually English). Keep it short.',
    '- "description": Korean, one short sentence.',
    '- "category": Korean (e.g. 소고기맛 라면, 양조간장, 클렌징 폼).',
    '- "youtube_searches": Korean search queries Korean users would type.',
  ] : [
    'OUTPUT LANGUAGE: English (for US users).',
    '- "name": the common English ingredient name.',
    '- "original": the ingredient name exactly as written in the input text.',
    '- "description", "category", "youtube_searches": English.',
  ]
  const prompt = [
    'Analyze the following ingredient list. For each ingredient, rate the risk level (위험/주의/안전) and explain why.',
    '',
    'Also estimate what type of product this is and suggest 3-5 related YouTube search terms.',
    '',
    'Respond ONLY in the JSON format below, with no other text before or after:',
    '',
    '{',
    '  "items": [',
    '    {',
    '      "name": "Ingredient name (see OUTPUT LANGUAGE)",',
    '      "original": "Ingredient name as written in the input",',
    '      "level": "위험" or "주의" or "안전",',
    '      "description": "ONE sentence: why it is rated this level (the specific concern and who should be careful, or why it is safe)"',
    '    }',
    '  ],',
    '  "category": "Estimated product",',
    '  "product_type": "food" or "cosmetic" or "cleaning" or "medicine" or "other",',
    '  "youtube_searches": ["query 1", "query 2", "query 3"]',
    '}',
    '',
    ...langRules,
    '',
    'Rules:',
    '- "level" MUST be exactly one of: "위험", "주의", "안전" (always keep these Korean values, in every language)',
    '- 위험 (Danger): allergens, suspected carcinogens, endocrine disruptors, known harmful substances',
    '- 주의 (Caution): may be problematic in high concentrations, for sensitive skin, or specific conditions',
    '- 안전 (Safe): generally recognized as safe',
    '- Every description MUST give the reason: for 위험/주의 say exactly what the concern is (e.g. allergen, irritation, suspected carcinogen, high sodium) and who should be careful; for 안전 say why it is considered safe',
    '- Descriptions: exactly ONE short sentence. Never leave description empty',
    '- Never use double quote characters inside any string value (use single quotes instead)',
    '- If the same ingredient appears more than once, list it only once',
    '- The text comes from a photo of a package. Ignore everything that is not an ingredient: nutrition facts, serving info, company names, addresses, websites, storage instructions, warnings, numbers. Only analyze real ingredients',
    '',
    'YouTube search query rules:',
    '- Food → popular recipe searches using that product',
    '- Cosmetics → product reviews, how-to-use, skin care tips',
    '- Cleaning products → usage tips, comparisons',
    '- Never suggest searches that recommend a specific medicine; for medicine use general information searches only',
    '- 3 to 5 queries',
    '',
    'Ingredient list:',
    ingredients
  ].join('\n')

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-5-5',
          max_tokens: 8000,
          messages: [{ role: 'user', content: prompt }]
        })
      })

      const data = await response.json()

      if (Array.isArray(data.content) && data.content.length > 0) {
        if (data.stop_reason === 'max_tokens') console.warn('Claude response truncated (max_tokens)')
        // 답변은 여러 블록으로 올 수 있음 (예: 생각 블록 + 텍스트 블록).
        // 첫 블록만 쓰면 결과가 비어버리므로, 텍스트 블록을 모두 모아서 사용
        const textOut = data.content.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('')
        dlog({ src: 'server', ev: 'claude_ok', attempt, stop_reason: data.stop_reason, out_tokens: data.usage && data.usage.output_tokens, blocks: data.content.map((b) => b && b.type).join(','), textLen: textOut.length })
        if (textOut.trim()) return { success: true, result: textOut }
        if (attempt < maxRetries) continue
        return { success: false, error: 'AI가 빈 답변을 보냈어요. 다시 시도해주세요.' }
      }

      if (data.error && (data.error.type === 'overloaded_error' || data.error.type === 'rate_limit_error')) {
        console.log('Attempt ' + attempt + '/' + maxRetries + ': ' + data.error.type + ', retrying...')
        if (attempt < maxRetries) {
          await sleep(2000 * attempt)
          continue
        }
        return { success: false, error: '지금 AI 서버가 많이 붐비고 있어요. 30초 정도 후 다시 시도해주세요.' }
      }

      dlog({ src: 'server', ev: 'claude_error', attempt, http: response.status, detail: JSON.stringify(data).slice(0, 300) })
      return { success: false, error: '분석 중 오류가 발생했어요: ' + (data.error?.message || JSON.stringify(data)) }
    } catch (error) {
      console.error('Attempt ' + attempt + ' error:', error.message)
      dlog({ src: 'server', ev: 'claude_exception', attempt, msg: error.message })
      if (attempt < maxRetries) {
        await sleep(2000 * attempt)
        continue
      }
      return { success: false, error: '서버 연결에 실패했어요: ' + error.message }
    }
  }
  return { success: false, error: '알 수 없는 오류가 발생했어요.' }
}

function isValidAnalysisJSON(text) {
  try {
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '')
    const parsed = JSON.parse(cleaned.substring(cleaned.indexOf('{'), cleaned.lastIndexOf('}') + 1))
    return Array.isArray(parsed.items) && parsed.items.length > 0
  } catch (e) {
    return false
  }
}

// ===== 성분 분석 API =====
app.post('/analyze', async (req, res) => {
  try {
    const ingredients = decodeText(req.body, 'ingredients', 'ingredients_b64')
    const lang = req.body.lang === 'en' ? 'en' : 'ko'
    trackUsage('scan', req)
    const t0 = Date.now()
    dlog({ src: 'server', ev: 'analyze_in', lang, len: ingredients.length, b64: !!req.body.ingredients_b64, head: ingredients.slice(0, 40), origin: req.headers.origin || '' })

    // 캐시 확인
    const cacheKey = getCacheKey(lang + '|' + ingredients)
    const cached = getCachedResult(cacheKey)
    if (cached) {
      trackUsage('cacheHit', req)
      console.log('Cache hit for:', cacheKey.substring(0, 8))
      return res.json({ result: cached })
    }

    const result = await callAnthropicAPI(ingredients, 3, lang)
    dlog({ src: 'server', ev: 'analyze_done', ok: result.success, valid: result.success ? isValidAnalysisJSON(result.result) : false, ms: Date.now() - t0, err: result.error || '' })

    if (result.success) {
      // JSON이 완전할 때만 캐시에 저장 (잘린 응답이 7일간 캐시되는 문제 방지)
      if (isValidAnalysisJSON(result.result)) {
        setCachedResult(cacheKey, result.result)
      } else {
        console.warn('Invalid/truncated JSON — not cached')
      }
      res.json({ result: result.result })
    } else {
      res.json({ error: result.error })
    }
  } catch (error) {
    console.error('/analyze error:', error)
    dlog({ src: 'server', ev: 'analyze_exception', msg: error.message })
    res.status(500).json({ error: '서버 오류가 발생했어요: ' + error.message })
  }
})

// ===== OCR API =====
app.post('/ocr', async (req, res) => {
  try {
    const { imageData } = req.body
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '')
    trackUsage('ocr', req)
    const tOcr = Date.now()

    const response = await fetch(
      'https://vision.googleapis.com/v1/images:annotate?key=' + process.env.GOOGLE_VISION_API_KEY,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: base64Data },
            features: [{ type: 'TEXT_DETECTION', maxResults: 1 }]
          }]
        })
      }
    )

    const data = await response.json()
    const visionErr = data.error ? JSON.stringify(data.error).slice(0, 200) : (data.responses && data.responses[0] && data.responses[0].error ? JSON.stringify(data.responses[0].error).slice(0, 200) : '')
    const textLen = data.responses && data.responses[0] && data.responses[0].fullTextAnnotation ? data.responses[0].fullTextAnnotation.text.length : 0
    dlog({ src: 'server', ev: 'ocr', imgKB: Math.round(base64Data.length * 0.75 / 1024), http: response.status, textLen, ms: Date.now() - tOcr, visionErr })

    if (data.responses && data.responses[0] && data.responses[0].fullTextAnnotation) {
      const text = data.responses[0].fullTextAnnotation.text
      res.json({ text })
    } else {
      res.json({ text: '' })
    }
  } catch (error) {
    console.error('OCR error:', error)
    dlog({ src: 'server', ev: 'ocr_exception', msg: error.message })
    res.status(500).json({ text: '', error: error.message })
  }
})

// ===== 바코드 인식 =====
async function tryZxing(base64Data) {
  try {
    const buffer = Buffer.from(base64Data, 'base64')
    const image = await Jimp.read(buffer)

    const angles = [0, 90, 180, 270]

    for (const angle of angles) {
      const rotated = angle === 0 ? image.clone() : image.clone().rotate(angle)
      const { width, height, data } = rotated.bitmap

      const luminances = new Uint8ClampedArray(width * height)
      for (let i = 0, j = 0; i < data.length; i += 4, j++) {
        luminances[j] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0
      }

      const source = new RGBLuminanceSource(luminances, width, height)
      const bitmap = new BinaryBitmap(new HybridBinarizer(source))

      const hints = new Map()
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.EAN_8,
      ])
      hints.set(DecodeHintType.TRY_HARDER, true)

      const reader = new MultiFormatReader()
      reader.setHints(hints)

      try {
        const result = reader.decode(bitmap)
        if (result) return result.getText()
      } catch (e) {
        // 이 각도에선 못 찾음
      }
    }
    return null
  } catch (e) {
    console.error('ZXing error:', e.message)
    return null
  }
}

async function tryOcrBarcode(base64Data) {
  try {
    const response = await fetch(
      'https://vision.googleapis.com/v1/images:annotate?key=' + process.env.GOOGLE_VISION_API_KEY,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: base64Data },
            features: [{ type: 'TEXT_DETECTION', maxResults: 1 }]
          }]
        })
      }
    )
    const data = await response.json()
    if (!data.responses?.[0]?.fullTextAnnotation) return null
    const text = data.responses[0].fullTextAnnotation.text

    const cleaned = text.replace(/[\s.\-]/g, '')
    const match13 = cleaned.match(/\d{13}/)
    if (match13) return match13[0]
    const match12 = cleaned.match(/\d{12}/)
    if (match12) return match12[0]
    const match8 = cleaned.match(/\d{8}/)
    if (match8) return match8[0]
    return null
  } catch (e) {
    console.error('OCR barcode error:', e.message)
    return null
  }
}

app.post('/barcode', async (req, res) => {
  try {
    const { imageData } = req.body
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '')
    trackUsage('barcode', req)

    let barcode = await tryZxing(base64Data)
    if (barcode) {
      console.log('ZXing success:', barcode)
      return res.json({ barcode, method: 'zxing' })
    }

    barcode = await tryOcrBarcode(base64Data)
    if (barcode) {
      console.log('OCR success:', barcode)
      return res.json({ barcode, method: 'ocr' })
    }

    console.log('Barcode recognition failed')
    res.json({ barcode: null })
  } catch (error) {
    console.error('Barcode error:', error)
    res.status(500).json({ barcode: null, error: error.message })
  }
})

app.use((err, req, res, next) => {
  dlog({ src: 'server', ev: 'express_error', path: req.path, type: err.type || '', status: err.status || 500, msg: String(err.message).slice(0, 200) })
  res.status(err.status || 500).json({ error: '서버 오류: ' + err.message })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log('Server running: http://localhost:' + PORT)
  console.log('Stats available at: /stats')
})