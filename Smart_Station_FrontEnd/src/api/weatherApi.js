import apiClient from './client'

export async function getWeather(city){
    return apiClient.get('/weather', {params:{city:city}})
}