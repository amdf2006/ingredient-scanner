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

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

// ===== 캐싱 시스템 =====
// 같은 성분표가 들어오면 API 호출 없이 캐시된 결과 반환
const analysisCache = new Map()
const CACHE_MAX_SIZE = 500
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000 // 7일

function getCacheKey(text) {
  // 공백/줄바꿈 차이를 무시하고 같은 내용이면 같은 키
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
  // 캐시 크기 제한 — 가장 오래된 것부터 삭제
  if (analysisCache.size >= CACHE_MAX_SIZE) {
    const oldestKey = analysisCache.keys().next().value
    analysisCache.delete(oldestKey)
  }
  analysisCache.set(key, { result, timestamp: Date.now() })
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
    },
    daily: summary,
  })
})

// ===== Claude API 호출 =====
async function callAnthropicAPI(ingredients, maxRetries = 3) {
  const prompt = [
    '다음 성분표를 분석해줘. 각 성분마다 위험도(위험/주의/안전)와 짧은 설명을 붙여줘.',
    '',
    '그리고 이 제품이 어떤 종류인지 추정하고, 관련된 YouTube 검색어를 3~5개 제안해줘.',
    '',
    '반드시 아래 JSON 형식으로만 답변하고, JSON 앞뒤에 다른 설명은 절대 넣지 마.',
    '',
    '{',
    '  "items": [',
    '    {',
    '      "name": "성분명 (영문/원문)",',
    '      "level": "위험" 또는 "주의" 또는 "안전",',
    '      "description": "왜 그런지 짧게 한 문장"',
    '    }',
    '  ],',
    '  "category": "이 제품이 무엇인지 추정 (예: 토마토 파스타 소스, 클렌징 폼, 세탁 세제 등)",',
    '  "product_type": "food" 또는 "cosmetic" 또는 "cleaning" 또는 "medicine" 또는 "other",',
    '  "youtube_searches": [',
    '    "YouTube에서 사용자가 관심가질 만한 검색어 1",',
    '    "YouTube에서 사용자가 관심가질 만한 검색어 2",',
    '    "YouTube에서 사용자가 관심가질 만한 검색어 3"',
    '  ]',
    '}',
    '',
    '규칙:',
    '- "level"은 반드시 "위험", "주의", "안전" 셋 중 하나만 사용',
    '- 위험: 알레르기 유발, 발암성 의심, 내분비 교란 등 명확한 우려',
    '- 주의: 특정 조건(고농도, 민감 피부 등)에서 문제 가능',
    '- 안전: 일반적으로 안전한 성분',
    '- description은 30자 이내로 간결하게',
    '- 물, 향료 같은 흔한 성분도 반드시 포함',
    '',
    'YouTube 검색어 규칙:',
    '- 식품 재료 → 그 재료로 만드는 인기 레시피 검색어',
    '  예: 토마토 소스 → ["토마토 파스타 만들기", "홈메이드 토마토 소스 레시피", "간단 이탈리안 요리"]',
    '- 화장품 → 그 제품 종류의 사용법/리뷰 검색어',
    '  예: 클렌징 폼 → ["클렌징 폼 추천", "올바른 세안법", "민감성 피부 세안"]',
    '- 세제/청소용품 → 사용법/비교 검색어',
    '- 언어: 한국 사용자 대상이므로 한국어로 작성 (다만 영어 제품이면 영어 섞어도 OK)',
    '- 3개 이상 5개 이하',
    '',
    '성분표:',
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
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 2000,
          messages: [{ role: 'user', content: prompt }]
        })
      })

      const data = await response.json()

      if (data.content && data.content[0]) {
        return { success: true, result: data.content[0].text }
      }

      if (data.error && (data.error.type === 'overloaded_error' || data.error.type === 'rate_limit_error')) {
        console.log('Attempt ' + attempt + '/' + maxRetries + ': ' + data.error.type + ', retrying...')
        if (attempt < maxRetries) {
          await sleep(2000 * attempt)
          continue
        }
        return { success: false, error: '지금 AI 서버가 많이 붐비고 있어요. 30초 정도 후 다시 시도해주세요.' }
      }

      return { success: false, error: '분석 중 오류가 발생했어요: ' + (data.error?.message || JSON.stringify(data)) }
    } catch (error) {
      console.error('Attempt ' + attempt + ' error:', error.message)
      if (attempt < maxRetries) {
        await sleep(2000 * attempt)
        continue
      }
      return { success: false, error: '서버 연결에 실패했어요: ' + error.message }
    }
  }
  return { success: false, error: '알 수 없는 오류가 발생했어요.' }
}

// ===== 성분 분석 API =====
app.post('/analyze', async (req, res) => {
  try {
    const { ingredients } = req.body
    trackUsage('scan', req)

    // 캐시 확인
    const cacheKey = getCacheKey(ingredients)
    const cached = getCachedResult(cacheKey)
    if (cached) {
      trackUsage('cacheHit', req)
      console.log('Cache hit for:', cacheKey.substring(0, 8))
      return res.json({ result: cached })
    }

    const result = await callAnthropicAPI(ingredients)

    if (result.success) {
      // 성공한 결과만 캐시에 저장
      setCachedResult(cacheKey, result.result)
      res.json({ result: result.result })
    } else {
      res.json({ error: result.error })
    }
  } catch (error) {
    console.error('/analyze error:', error)
    res.status(500).json({ error: '서버 오류가 발생했어요: ' + error.message })
  }
})

// ===== OCR API =====
app.post('/ocr', async (req, res) => {
  try {
    const { imageData } = req.body
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '')
    trackUsage('ocr', req)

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

    if (data.responses && data.responses[0] && data.responses[0].fullTextAnnotation) {
      const text = data.responses[0].fullTextAnnotation.text
      res.json({ text })
    } else {
      res.json({ text: '' })
    }
  } catch (error) {
    console.error('OCR error:', error)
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

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log('Server running: http://localhost:' + PORT)
  console.log('Stats available at: /stats')
})