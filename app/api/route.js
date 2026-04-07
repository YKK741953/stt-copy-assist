import { cleanInput } from '../../lib/utils'

const DEFAULT_TIMEOUT_MS = 60 * 1000

function parseSegmentsFromVtt(vtt = '') {
    const lines = vtt.split('\n')
    const segments = []
    let currentSegment = null

    for (const rawLine of lines) {
        const line = rawLine.trim()

        if (!line || line === 'WEBVTT') {
            continue
        }

        if (line.includes('-->')) {
            if (currentSegment) {
                segments.push(currentSegment)
            }

            currentSegment = {
                timestamp: line,
                text: '',
            }
            continue
        }

        if (currentSegment) {
            currentSegment.text = currentSegment.text ? `${currentSegment.text} ${line}` : line
        }
    }

    if (currentSegment) {
        segments.push(currentSegment)
    }

    return segments.filter((item) => item.text)
}

function normalizeSegments(payload) {
    if (Array.isArray(payload?.segments) && payload.segments.length > 0) {
        return payload.segments
            .map((segment, index) => {
                const start = typeof segment.start === 'number' ? segment.start.toFixed(2) : segment.start
                const end = typeof segment.end === 'number' ? segment.end.toFixed(2) : segment.end
                const timestamp = segment.timestamp || ((start !== undefined && end !== undefined) ? `${start}s -> ${end}s` : `segment-${index + 1}`)

                return {
                    timestamp,
                    text: cleanInput(segment.text || segment.content || ''),
                }
            })
            .filter((item) => item.text)
    }

    if (typeof payload?.data === 'string' && payload.data.includes('-->')) {
        return parseSegmentsFromVtt(payload.data)
    }

    if (typeof payload?.text === 'string' && payload.text.trim()) {
        return [{
            timestamp: 'full text',
            text: payload.text.trim(),
        }]
    }

    return []
}

function normalizeText(payload, segments) {
    if (typeof payload?.text === 'string' && payload.text.trim()) {
        return payload.text.trim()
    }

    if (segments.length > 0) {
        return segments.map((item) => item.text).join('\n')
    }

    if (typeof payload?.data === 'string') {
        return payload.data
            .split('\n')
            .filter((line) => line.trim() && !line.includes('-->') && line.trim() !== 'WEBVTT')
            .join('\n')
            .trim()
    }

    return ''
}

export async function POST(req) {
    const sttApiUrl = cleanInput(process.env.STT_API_URL)
    const sttModel = cleanInput(process.env.STT_MODEL || 'stt-ja-fast')

    if (!sttApiUrl) {
        return Response.json({
            message: 'STT_API_URL is not configured.',
        }, {
            status: 500,
        })
    }

    const incoming = await req.formData()

    const blob = incoming.get('file')
    const name = cleanInput(incoming.get('name'))
    const datetime = cleanInput(incoming.get('datetime'))
    const rawOptions = cleanInput(incoming.get('options'))

    if (!blob || !name || !datetime) {
        return new Response('Bad Request', {
            status: 400,
        })
    }

    let options = {}

    try {
        options = rawOptions ? JSON.parse(rawOptions) : {}
    } catch {
        return Response.json({
            message: 'Invalid options payload.',
        }, {
            status: 400,
        })
    }

    const upstreamFormData = new FormData()
    upstreamFormData.append('file', blob, `${name}.webm`)
    upstreamFormData.append('model', sttModel)
    upstreamFormData.append('response_format', 'verbose_json')
    upstreamFormData.append('timestamp_granularities', 'segment')

    if (options.language) {
        upstreamFormData.append('language', cleanInput(options.language))
    }

    if (options.prompt) {
        upstreamFormData.append('prompt', cleanInput(options.prompt))
    }

    const timeoutMs = Number.parseInt(process.env.STT_API_TIMEOUT_MS || `${DEFAULT_TIMEOUT_MS}`, 10)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), Number.isFinite(timeoutMs) ? timeoutMs : DEFAULT_TIMEOUT_MS)

    try {
        const headers = {
            Accept: 'application/json',
        }

        if (process.env.STT_API_KEY) {
            headers.Authorization = `Bearer ${process.env.STT_API_KEY}`
        }

        const upstreamResponse = await fetch(sttApiUrl, {
            method: 'POST',
            headers,
            body: upstreamFormData,
            signal: controller.signal,
            cache: 'no-store',
        })

        const contentType = upstreamResponse.headers.get('content-type') || ''
        const upstreamPayload = contentType.includes('application/json')
            ? await upstreamResponse.json()
            : { text: await upstreamResponse.text() }

        if (!upstreamResponse.ok) {
            return Response.json({
                message: cleanInput(upstreamPayload?.message || upstreamPayload?.detail) || 'Failed to transcribe audio.',
            }, {
                status: upstreamResponse.status,
            })
        }

        const segments = normalizeSegments(upstreamPayload)
        const text = normalizeText(upstreamPayload, segments)

        return Response.json({
            datetime,
            filename: `${name}.webm`,
            text,
            segments,
            elapsed_ms: upstreamPayload?.elapsed_ms ?? null,
            request_id: upstreamPayload?.request_id ?? null,
        })
    } catch (error) {
        const message = error?.name === 'AbortError'
            ? 'Timed out while waiting for the STT backend.'
            : 'Unable to reach the STT backend.'

        return Response.json({ message }, { status: 502 })
    } finally {
        clearTimeout(timeout)
    }
}
