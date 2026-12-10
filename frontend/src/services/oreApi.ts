import type { V2HealthResponse, V2ValuateResponse } from '../types/ore'

export function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '')
  return trimmed || '/api'
}

export async function checkOreHealth(
  baseUrl: string
): Promise<V2HealthResponse> {
  const url = `${normalizeApiBaseUrl(baseUrl)}/v2/health`
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 5000)

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    })

    if (res.status === 404) {
      throw new Error(
        '서버에 /api/v2/health 엔드포인트가 없습니다. 백엔드를 최신 버전(be-v*)으로 배포해 주세요.'
      )
    }

    if (!res.ok) {
      throw new Error(`서버 상태 확인 실패 (HTTP ${res.status})`)
    }

    return (await res.json()) as V2HealthResponse
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('서버 응답 시간이 초과되었습니다 (5초).')
    }
    if (err instanceof TypeError) {
      throw new Error(
        'ORE 서버에 연결할 수 없습니다. API URL 또는 네트워크/CORS 설정을 확인하세요.'
      )
    }
    throw err
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function valuateWithOre(
  baseUrl: string,
  files: Record<string, string>,
  oreFile = 'ore.xml'
): Promise<V2ValuateResponse> {
  const url = `${normalizeApiBaseUrl(baseUrl)}/v2/valuate`
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 65000)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ files, oreFile }),
      signal: controller.signal,
    })

    if (res.status === 404) {
      throw new Error(
        '서버에 /api/v2/valuate 엔드포인트가 아직 배포되지 않았습니다. ore-sample 백엔드에 태그(git tag be-v...)를 푸시해 배포해 주세요.'
      )
    }

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(
        `평가 요청 오류 (HTTP ${res.status})${text ? `: ${text}` : ''}`
      )
    }

    return (await res.json()) as V2ValuateResponse
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('ORE 평가 요청 시간이 초과되었습니다 (65초).')
    }
    if (err instanceof TypeError) {
      throw new Error(
        'ORE 서버에 연결할 수 없습니다. 설정에서 API URL을 확인하세요.'
      )
    }
    throw err
  } finally {
    window.clearTimeout(timeout)
  }
}
