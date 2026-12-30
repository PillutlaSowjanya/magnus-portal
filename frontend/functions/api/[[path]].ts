interface Env {
  BACKEND_ORIGIN?: string
}

interface PagesContext {
  request: Request
  env: Env
  params: { path?: string[] | string }
}

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
])

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request, env } = context
  const rawOrigin = env.BACKEND_ORIGIN?.trim()

  if (!rawOrigin) {
    return new Response(
      JSON.stringify({
        detail:
          'Cloudflare Pages proxy misconfigured: BACKEND_ORIGIN environment variable is not set.',
      }),
      {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      },
    )
  }

  const incomingUrl = new URL(request.url)
  const targetOrigin = rawOrigin.replace(/\/+$/, '')
  const targetUrl = `${targetOrigin}${incomingUrl.pathname}${incomingUrl.search}`

  const forwardedHeaders = new Headers()
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      forwardedHeaders.set(key, value)
    }
  })
  forwardedHeaders.set('X-Forwarded-Host', incomingUrl.host)
  forwardedHeaders.set('X-Forwarded-Proto', incomingUrl.protocol.replace(':', ''))

  const method = request.method.toUpperCase()
  const hasBody = method !== 'GET' && method !== 'HEAD'

  const upstreamResponse = await fetch(targetUrl, {
    method,
    headers: forwardedHeaders,
    body: hasBody ? request.body : undefined,
    redirect: 'manual',
  })

  const responseHeaders = new Headers()
  upstreamResponse.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      responseHeaders.append(key, value)
    }
  })

  // Preserve multiple Set-Cookie headers cleanly (access + refresh cookies)
  const rawSetCookies = (
    upstreamResponse.headers as Headers & { getSetCookie?: () => string[] }
  ).getSetCookie?.()
  if (rawSetCookies && rawSetCookies.length > 0) {
    responseHeaders.delete('set-cookie')
    for (const cookie of rawSetCookies) {
      responseHeaders.append('set-cookie', cookie)
    }
  }

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: responseHeaders,
  })
}
