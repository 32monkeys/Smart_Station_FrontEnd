import apiClient from './client'

export async function saveJourney(payload) {
  return apiClient.post('/alarm', payload)
}

export async function getAllJourneys() {
  return apiClient.get('/journeys')
}

export async function getJourney(id) {
  return apiClient.get(`/journeys/${id}`)
}

export async function updateJourney(id, payload) {
  return apiClient.put(`/journeys/${id}`, payload)
}

export async function deleteJourney(id) {
  return apiClient.delete(`/journeys/${id}`)
}
