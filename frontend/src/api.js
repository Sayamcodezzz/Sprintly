const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const ACCESS_TOKEN_KEY = 'sprintly-access-token'

const readResponse = async (response) => {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new Error(`The server returned an invalid response (${response.status}).`)
  }
  return response.json()
}

export const getAccessToken = () => sessionStorage.getItem(ACCESS_TOKEN_KEY)

export const setAccessToken = (token) => {
  if (token) {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
  } else {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  }
}

let refreshInFlight = null
let logoutInFlight = null

const requestNewAccessToken = async () => {
  const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
  const result = await readResponse(response)
  if (!response.ok) {
    setAccessToken(null)
    throw new Error(result.message || 'Your session has expired. Please sign in again.')
  }
  const token = result.data?.accessToken
  if (!token) {
    throw new Error('The server did not return an access token.')
  }
  setAccessToken(token)
  return token
}

const refreshAccessToken = () => {
  if (logoutInFlight) return Promise.reject(new Error('Logging out.'))
  if (!refreshInFlight) {
    refreshInFlight = requestNewAccessToken().finally(() => { refreshInFlight = null })
  }
  return refreshInFlight
}

export const apiRequest = async (path, options = {}) => {
  const { authenticated = false, ...requestOptions } = options
  if (authenticated && logoutInFlight) throw new Error('Logging out.')
  const send = (token) => {
    const headers = new Headers(requestOptions.headers || {})
    let body = requestOptions.body

    if (body !== undefined && typeof body !== 'string' && !(body instanceof FormData)) {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify(body)
    }
    if (authenticated && token) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    return fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      headers,
      body,
      credentials: 'include',
    })
  }

  let token = authenticated ? getAccessToken() : null
  if (authenticated && !token) {
    token = await refreshAccessToken()
  }

  let response = await send(token)
  if (authenticated && response.status === 401) {
    const latestToken = getAccessToken()
    token = latestToken && latestToken !== token ? latestToken : await refreshAccessToken()
    response = await send(token)
  }

  const result = await readResponse(response)
  if (!response.ok) {
    throw new Error(result.message || `Request failed (${response.status}).`)
  }
  return result
}

export const logoutSession = () => {
  if (!logoutInFlight) {
    logoutInFlight = (async () => {
      // Wait for any token rotation already underway before revoking the cookie session.
      if (refreshInFlight) await refreshInFlight.catch(() => {})
      await apiRequest('/api/auth/logout', { method: 'POST' })
      setAccessToken(null)
    })().finally(() => { logoutInFlight = null })
  }
  return logoutInFlight
}
