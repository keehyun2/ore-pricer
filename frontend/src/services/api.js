import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const api = {
  getExamples: async () => {
    const response = await apiClient.get('/examples')
    return response.data
  },

  switchExample: async (example) => {
    const response = await apiClient.post(`/examples/${example}`)
    return response.data
  },

  getInputFiles: async (example) => {
    const response = await apiClient.get(`/examples/${example}/input/files`)
    return response.data
  },

  getInputFile: async (example, filename) => {
    const response = await apiClient.get(`/examples/${example}/input/${filename}`)
    return response.data
  },

  updateInputFile: async (example, filename, content) => {
    const response = await apiClient.post(`/examples/${example}/input/${filename}`, {
      filename,
      content,
    })
    return response.data
  },

  runORE: async (example) => {
    const response = await apiClient.post(`/examples/${example}/run`)
    return response.data
  },

  getResults: async (example) => {
    const response = await apiClient.get(`/examples/${example}/results`)
    return response.data
  },

  getOutputFile: async (example, filename) => {
    const response = await apiClient.get(`/examples/${example}/output/${filename}`)
    return response.data
  },

  resetInputFiles: async (example) => {
    const response = await apiClient.post(`/examples/${example}/reset`)
    return response.data
  },

  getConfig: async () => {
    const response = await apiClient.get('/config')
    return response.data
  },
}
