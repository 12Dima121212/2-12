
// Окремий клієнт HTTP API.
// Pinia та IndexedDB поки не змінюємо.

const API_BASE_URL =
  import.meta.env.VITE_TASKFLOW_API_URL || 'http://localhost:8787'

async function apiRequest(path, options = {}, timeoutMs = 10000) {
  const controller = new AbortController()

  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeoutMs)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      const error = new Error(
        data?.message || data?.error || 'Помилка API',
      )

      error.status = response.status
      error.details = data

      throw error
    }

    return data
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        `Час очікування відповіді API перевищено (${timeoutMs} мс).`,
      )
    }

    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

export function getHealth() {
  return apiRequest('/api/health')
}

export function getTasks({ status = '', search = '' } = {}) {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (search) params.set('q', search)

  const query = params.toString()

  return apiRequest(`/api/tasks${query ? `?${query}` : ''}`)
}

export function getTask(id) {
  return apiRequest(`/api/tasks/${encodeURIComponent(id)}`)
}

export function validateTask(task) {
  return apiRequest('/api/tasks/validate', {
    method: 'POST',
    body: JSON.stringify(task),
  })
}
