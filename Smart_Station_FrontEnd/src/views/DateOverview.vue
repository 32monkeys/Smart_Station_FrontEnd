<script>
import { deleteJourney, getAllJourneys, saveJourney } from '../api/journeyApi'
import { getWeather } from '../api/weatherApi'

const WEATHER_CLASS_MAP = {
  0:  ["Clear sky", "wi-day-sunny"],
  1:  ["Mainly clear", "wi-day-sunny-overcast"],
  2:  ["Partly cloudy", "wi-day-cloudy"],
  3:  ["Overcast", "wi-cloudy"],
  45: ["Fog", "wi-fog"],
  48: ["Depositing rime fog", "wi-fog"],
  51: ["Light drizzle", "wi-sprinkle"],
  53: ["Moderate drizzle", "wi-sprinkle"],
  55: ["Dense drizzle", "wi-showers"],
  56: ["Light freezing drizzle", "wi-sleet"],
  57: ["Dense freezing drizzle", "wi-sleet"],
  61: ["Slight rain", "wi-rain"],
  63: ["Moderate rain", "wi-rain"],
  65: ["Heavy rain", "wi-rain"],
  66: ["Light freezing rain", "wi-sleet"],
  67: ["Heavy freezing rain", "wi-sleet"],
  71: ["Slight snowfall", "wi-snow"],
  73: ["Moderate snowfall", "wi-snow"],
  75: ["Heavy snowfall", "wi-snow-wind"],
  77: ["Snow grains", "wi-snowflake-cold"],
  80: ["Slight rain showers", "wi-showers"],
  81: ["Moderate rain showers", "wi-showers"],
  82: ["Violent rain showers", "wi-storm-showers"],
  85: ["Slight snow showers", "wi-snow"],
  86: ["Heavy snow showers", "wi-snow-wind"],
  95: ["Thunderstorm", "wi-thunderstorm"],
  96: ["Thunderstorm with slight hail", "wi-hail"],
  97: ["Heavy thunderstorm", "wi-thunderstorm"],
  99: ["Thunderstorm with heavy hail", "wi-hail"]
};

export default {
  props: {
    date: {
      type: String,
      required: true,
    },
  },
  data() {
    return {
      journeys: [],
      actionError: '',
      actionSuccess: '',
      deleting: false,
      savingExistingJourneyId: null,
      weatherData: []
    }
  },
  computed: {
    dateObject() {
      const [year, month, day] = this.date.split('-').map(Number)
      return new Date(year, month - 1, day)
    },
    formattedDate() {
      if (Number.isNaN(this.dateObject.getTime())) {
        return this.date
      }

      const formattedDate = new Intl.DateTimeFormat('da-DK', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(this.dateObject)

      return formattedDate.charAt(0).toLocaleUpperCase('da-DK') + formattedDate.slice(1)
    },
    journeyForDate() {
      return this.journeys.find(
        (journey) =>
          this.extractArrivalTime(journey).slice(0, 10) === this.date,
      )
    },
    previousJourneys() {
      const bySignature = new Map()

      this.journeys.forEach((journey) => {
        const arrivalTime = this.extractArrivalTime(journey)
        if (arrivalTime.slice(0, 10) === this.date) {
          return
        }

        const signature = this.journeySignature(journey)
        const existing = bySignature.get(signature)

        if (!existing || this.extractArrivalTime(existing) < arrivalTime) {
          bySignature.set(signature, journey)
        }
      })

      return Array.from(bySignature.values()).sort((left, right) =>
        this.extractArrivalTime(right).localeCompare(this.extractArrivalTime(left)),
      )
    },
  },
  mounted() {
    this.loadJourneys().then(this.loadWeather())
  },
  methods: {
    async loadWeather(){
      try{
        await getWeather('Copenhagen').then(weather => {console.log(this.weatherData);this.weatherData.push(weather.data)})
        
      }catch(error){

      }
    },
    extractArrivalTime(journey) {
      return String(journey.arrivalTime || journey.Date || journey.date || '')
    },
    formatTime(value) {
      const match = String(value ?? '').match(/(?:^|T)(\d{2}:\d{2})/)
      return match ? match[1] : 'Ikke angivet'
    },
    journeySignature(journey) {
      return [
        this.extractArrivalTime(journey).slice(11, 16),
        String(journey.startLocation || ''),
        String(journey.destination || ''),
        Number(journey.journeyMinutes),
        Number(journey.prepMinutes),
        String(journey.alarmTime ?? ''),
        Boolean(journey.alarmActive),
      ].join('|')
    },
    async loadJourneys() {
      try {
        const response = await getAllJourneys()
        this.journeys = Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Fejl ved indlæsning af rejser:', error)
        this.journeys = []
        this.$router.push('error-page')
      }
    },
    goBackToCalendar() {
      this.$router.push('/calendar-overview')
    },
    openAddJourney() {
      this.$router.push({
        name: 'add-journey',
        query: { date: this.date },
      })
    },
    openEditJourney() {
      const journeyId = this.journeyForDate?.id ?? this.journeyForDate?.Id

      if (journeyId == null) {
        this.actionError = 'Rejsen mangler et id og kan derfor ikke opdateres.'
        return
      }

      this.$router.push({
        name: 'add-journey',
        query: { date: this.date, journeyId: String(journeyId) },
      })
    },
    async removeJourney() {
      const journeyId = this.journeyForDate?.id ?? this.journeyForDate?.Id

      if (journeyId == null) {
        this.actionError = 'Rejsen mangler et id og kan derfor ikke slettes.'
        return
      }

      if (!window.confirm('Er du sikker på, at du vil slette denne rejse?')) {
        return
      }

      this.actionError = ''
      this.actionSuccess = ''
      this.deleting = true

      try {
        await deleteJourney(journeyId)
        this.$router.push({ name: 'calendar-overview' })
      } catch (error) {
        console.error('Fejl ved sletning af rejse:', error)
        this.actionError = 'Rejsen kunne ikke slettes. Prøv igen.'
      } finally {
        this.deleting = false
      }
    },
    async usePreviousJourney(journey) {
      const arrivalTime = this.extractArrivalTime(journey)
      const arrivalTimeWithSelectedDate = `${this.date}${arrivalTime.slice(10)}`

      if (
        !arrivalTime.includes('T') ||
        typeof journey.startLocation !== 'string' ||
        !journey.startLocation.trim() ||
        typeof journey.destination !== 'string' ||
        !journey.destination.trim() ||
        !Number.isInteger(Number(journey.journeyMinutes)) ||
        !Number.isInteger(Number(journey.prepMinutes)) ||
        (typeof journey.alarmActive !== 'boolean')
      ) {
        this.actionError = 'Den gemte rejse mangler nødvendige oplysninger.'
        return
      }

      this.actionError = ''
      this.actionSuccess = ''
      this.savingExistingJourneyId = journey.id ?? journey.Id

      try {
        await saveJourney({
          arrivalTime: arrivalTimeWithSelectedDate,
          startLocation: journey.startLocation.trim(),
          destination: journey.destination.trim(),
          prepMinutes: Number(journey.prepMinutes),
          journeyMinutes: Number(journey.journeyMinutes),
          alarmActive: journey.alarmActive
        })
        await this.loadJourneys()
        this.actionSuccess = 'Rejsen blev tilføjet. Du kan gå tilbage til kalenderen.'
      } catch (error) {
        console.error('Fejl ved tilføjelse af gemt rejse:', error)
        this.actionError = 'Den gemte rejse kunne ikke tilføjes. Prøv igen.'
      } finally {
        this.savingExistingJourneyId = null
      }
    },
    computeWeatherIcon(){
      const weatherCodeIndex = this.weatherData[0].hourly.time.findIndex(time => new Date(time).getDate() == new Date(this.journeyForDate.arrivalTime).getDate() && new Date(time).getHours() == new Date(this.journeyForDate.arrivalTime).getHours())
      const weatherCode = this.weatherData[0].hourly.weather_code[weatherCodeIndex]
      const [weatherName, weatherIcon] = WEATHER_CLASS_MAP[weatherCode]
      return weatherIcon
    }
  },
}
</script>

<template>
  <main class="date-overview">
    <button type="button" class="back-button" @click="goBackToCalendar">
      ← Tilbage til kalenderen
    </button>

    <h1>{{ formattedDate }}</h1>

    <button
      type="button"
      class="add-journey-button"
      :disabled="Boolean(journeyForDate)"
      @click="openAddJourney"
    >
      Tilføj rejse
    </button>

    <section v-if="journeyForDate" class="journey-card">
      <dl>
        <div>
          <dt>Ankomst</dt>
          <dd>{{ journeyForDate.arrivalTime || journeyForDate.Date || journeyForDate.date }}</dd>
        </div>
        <div>
          <dt>Vejr ved ankomst:</dt>
          <i v-if="journeys && journeys.length && weatherData && weatherData.length" class="wi" v-bind:class="computeWeatherIcon()"></i>
        </div>
        <div>
          <dt>Startsted</dt>
          <dd>{{ journeyForDate.startLocation || 'Ikke angivet' }}</dd>
        </div>
        <div>
          <dt>Destination</dt>
          <dd>{{ journeyForDate.destination }}</dd>
        </div>
        <div>
          <dt>Gøre klar</dt>
          <dd>{{ journeyForDate.prepMinutes }} minutter</dd>
        </div>
        <div>
          <dt>Rejsetid</dt>
          <dd>{{ journeyForDate.journeyMinutes ?? 'Ikke angivet' }}{{ journeyForDate.journeyMinutes != null ? ' minutter' : '' }}</dd>
        </div>
        <div>
          <dt>Alarm</dt>
          <dd>
            {{
              journeyForDate.alarmActive == null
                ? 'Ikke angivet'
                : journeyForDate.alarmActive
                  ? `Alarm sat til: ${formatTime(journeyForDate.alarmTime)}`
                  : 'Deaktiveret'
            }}
          </dd>
        </div>
      </dl>

    </section>

    <p v-else class="no-journey">Der er ingen rejse på denne dato.</p>

    <div class="journey-actions">
      <button
        type="button"
        class="edit-button"
        :disabled="!journeyForDate"
        @click="openEditJourney"
      >
        Opdater
      </button>
      <button
        type="button"
        class="delete-button"
        :disabled="!journeyForDate || deleting"
        @click="removeJourney"
      >
        {{ deleting ? 'Sletter...' : 'Slet' }}
      </button>
    </div>

    <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>
    <div v-if="actionSuccess" class="action-success" role="status">
      <p>{{ actionSuccess }}</p>
      <button type="button" class="back-button" @click="goBackToCalendar">
        Tilbage til kalenderen
      </button>
    </div>

    <section class="previous-journeys">
      <h2>Tidligere gemte rejser</h2>
      <p v-if="previousJourneys.length === 0" class="no-previous-journeys">
        Der er ingen tidligere gemte rejser.
      </p>
      <ul v-else class="previous-journey-list">
        <li
          v-for="journey in previousJourneys"
          :key="journeySignature(journey)"
          class="previous-journey"
        >
          <div>
            <strong>{{ String(journey.arrivalTime || journey.Date || journey.date).slice(11, 16) }}</strong>
            <span>Startsted: {{ journey.startLocation || 'Ikke angivet' }}</span>
            <span>Destination: {{ journey.destination }}</span>
            <span>{{ journey.prepMinutes }} minutter til at gøre klar</span>
            <span>
              Rejsetid:
              {{ journey.journeyMinutes ?? 'Ikke angivet' }}{{ journey.journeyMinutes != null ? ' minutter' : '' }}
            </span>
            <span>
              Alarm:
              {{
                journey.alarmActive == null
                  ? 'Ikke angivet'
                  : journey.alarmActive
                    ? 'Aktiveret'
                    : 'Deaktiveret'
              }}
            </span>
          </div>
          <button
            type="button"
            :disabled="Boolean(journeyForDate) || savingExistingJourneyId !== null"
            @click="usePreviousJourney(journey)"
          >
            {{
              savingExistingJourneyId === (journey.id ?? journey.Id)
                ? 'Tilføjer...'
                : 'Brug rejse'
            }}
          </button>
        </li>
      </ul>
    </section>


  </main>
</template>

<style scoped src="../styles/date-overview.css"></style>
<style scoped src="../styles/weather-icons.min.css"></style>
