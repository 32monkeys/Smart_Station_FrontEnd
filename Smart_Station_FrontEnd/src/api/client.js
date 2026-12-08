// Import Axios so we can create one shared API client.
import axios from 'axios'

// Axios: configure the base URL and request timeout once for all API calls.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://smart-station-rest-d0db4913-f4c3exh7gxd6fvhh.westeurope-01.azurewebsites.net/api', 
  timeout: 10000,
})

// Export the configured Axios client for use by Vue components.
export default apiClient