import axios from 'axios'

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (!axios.isAxiosError(err)) return fallback

  const data = err.response?.data
  if (!data) return fallback

  if (Array.isArray(data.errors)) {
    return data.errors.join(', ')
  }
  if (typeof data.errors === 'string' && data.errors.trim()) {
    return data.errors
  }
  if (typeof data.error === 'string' && data.error.trim()) {
    return data.error
  }
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message
  }

  return fallback
}
