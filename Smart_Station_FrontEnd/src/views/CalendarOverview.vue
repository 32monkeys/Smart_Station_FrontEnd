<script>
import { getAllJourneys } from '../api/journeyApi'
import { getWeather } from '../api/weatherApi'

const MONTH_NAMES = [
  'Januar',
  'Februar',
  'Marts',
  'April',
  'Maj',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'December',
]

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
  data() {
    return {
      weekDays: [
        'Mandag',
        'Tirsdag',
        'Onsdag',
        'Torsdag',
        'Fredag',
        'Lørdag',
        'Søndag',
      ],
      // Dummy config: start month fixed to October for preview-only calendar.
      startMonthIndex: 11,
      startYear: new Date().getFullYear(),
      visibleMonthOffset: 0,
      // Dummy config: only show a 6-month browsing window.
      totalMonths: 6,
      journeys: [],
      weather: [],
      weatherDates: [],
    }
  },
  computed: {
    displayedMonthIndex() {
      return (this.startMonthIndex + this.visibleMonthOffset) % 12
    },
    displayedYear() {
      return this.startYear + Math.floor((this.startMonthIndex + this.visibleMonthOffset) / 12)
    },
    displayedMonthLabel() {
      return `${MONTH_NAMES[this.displayedMonthIndex]} ${this.displayedYear}`
    },
    calendarWeeks() {
      const firstDayOfMonth = new Date(this.displayedYear, this.displayedMonthIndex, 1)
      const daysInMonth = new Date(this.displayedYear, this.displayedMonthIndex + 1, 0).getDate()
      const mondayBasedFirstDay = (firstDayOfMonth.getDay() + 6) % 7
      const cells = []

      for (let index = 0; index < mondayBasedFirstDay; index += 1) {
        cells.push(null)
      }

      for (let dayNumber = 1; dayNumber <= daysInMonth; dayNumber += 1) {
        cells.push({
          dayNumber,
          hasJourney: this.journeyExists(dayNumber),
        })
      }

      while (cells.length % 7 !== 0) {
        cells.push(null)
      }

      const weeks = []
      for (let index = 0; index < cells.length; index += 7) {
        weeks.push(cells.slice(index, index + 7))
      }

      return weeks
    },
    canGoPrevious() {
      return this.visibleMonthOffset > 0
    },
    canGoNext() {
      return this.visibleMonthOffset < this.totalMonths - 1
    },
  },
  async mounted() {
    await this.loadAll()
    this.weatherDates = this.dateRange(3,6)
    await this.checkWeathers()
    console.log(this.weatherDates)
  },
  methods: {
    async loadAll(){
      const hasJourneys = await this.loadJourneys()
      if(hasJourneys){
        console.log('we loaded journeys, weather time')
        console.log(this.journeys)
        await this.loadWeather()
      }
    },
    async checkWeathers(){
      this.weatherDates.forEach(date => {
        const foundJourney = this.checkDateHasJourney(date)
        //console.log(`${date} is ${foundJourney}`)
        if(foundJourney != undefined){
          date.setHours((new Date(foundJourney.arrivalTime)).getHours())
        }
      })
    },
    checkDateHasJourney(date){
      //console.log(this.journeys);
      return this.journeys.find(journey => {console.log('test'); const journeyDate = Date.parse(journey.arrivalTime); return (new Date(journeyDate)).getFullYear()==date.getFullYear() && (new Date(journeyDate)).getMonth()==date.getMonth() && (new Date(journeyDate)).getDate()==date.getDate()})
    },
    async loadJourneys() {
      try {
        const response = await getAllJourneys()
        this.journeys = Array.isArray(response.data) ? response.data : []
        return true
      } catch (error) {
        console.error('Fejl ved indlæsning af rejser:', error)
        this.journeys = []
        this.$router.push('error-page')
        return false
      }
    },
    async loadWeather() {
      try {
        const cities = []
        //this.journeys.forEach(journey => cities.push(journey.Destination)) //this needs to actually pull out the city from the destination address - how?
        if(cities.length < 1){
          cities.push('Copenhagen')
        }
        const weatherPromises = []
        for(const city of cities){
          const weatherCall = getWeather(city)
          weatherCall.then(result => this.weather.push(result.data))
          weatherPromises.push(weatherCall)
        }
        const allWeatherPromise = Promise.all(weatherPromises)
        await allWeatherPromise
        console.log(this.weather)
      }catch(error){
        console.error('Fejl ved indlæsning af vejr:', error)
        this.weather = []
      }
    },
    dateRange(daysAgo, daysAhead) {
      const start = new Date();
      start.setHours(12, 0, 0, 0); // optional: snap to local midnight

      return Array.from({ length: daysAgo + daysAhead + 1 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() - daysAgo + i);
        return d;
      });
    },
    formatDate(dayNumber) {
      const month = String(this.displayedMonthIndex + 1).padStart(2, '0')
      const day = String(dayNumber).padStart(2, '0')
      return `${this.displayedYear}-${month}-${day}`
    },
    journeyExists(dayNumber) {
      const date = this.formatDate(dayNumber)

      return this.journeys.some(
        (journey) =>
          String(journey.arrivalTime || journey.Date || journey.date || '').slice(0, 10) === date,
      )
    },
    openDate(dayNumber) {
      this.$router.push({
        name: 'date-overview',
        params: { date: this.formatDate(dayNumber) },
      })
    },
    goToPreviousMonth() {
      if (this.canGoPrevious) {
        this.visibleMonthOffset -= 1
      }
    },
    goToNextMonth() {
      if (this.canGoNext) {
        this.visibleMonthOffset += 1
      }
    },
    dateWeatherCheck(day){
      const thisDay = new Date(day)
      return this.weatherDates.some(date => date.getDate() == thisDay.getDate())
    },
    computeWeatherIcon(dayNumber){
      const dayJourney = this.journeys.find(journey => new Date(journey.arrivalTime).getDate() == new Date(this.formatDate(dayNumber)).getDate())
      const dayWeather = this.weather.find(weather => weather.cityName == 'Copenhagen') //PLACEHOLDER!!
      const weatherCodeIndex = dayWeather.hourly.time.findIndex(time => this.weatherDates.some(date => date.getTime() == new Date(time).getTime() && date.getDate() == dayNumber))//this.weatherDates.includes(new Date(time))
      const weatherCode = dayWeather.hourly.weather_code[weatherCodeIndex]
      const [weatherName, weatherIcon] = WEATHER_CLASS_MAP[weatherCode]
      console.log(weatherIcon)
      return weatherIcon
    }
  },
}
</script>

<template>
  <div class="calendar-overview">
    <div class="calendar-header">
      <button type="button" class="month-arrow" :disabled="!canGoPrevious" @click="goToPreviousMonth">
        ←
      </button>
      <h1>{{ displayedMonthLabel }}</h1>
      <button type="button" class="month-arrow" :disabled="!canGoNext" @click="goToNextMonth">
        →
      </button>
    </div>

    <table class="calendar-table">
        <thead>
            <tr>
                <th v-for="day in weekDays" :key="day">{{ day }}</th>
            </tr>
        </thead>
        <tbody>
            <tr v-for="(week, weekIndex) in calendarWeeks" :key="weekIndex">
              <td
                v-for="(day, dayIndex) in week"
                :key="`${weekIndex}-${dayIndex}`"
                :class="{ 'empty-cell': !day, 'clickable-day': day }"
                :role="day ? 'button' : undefined"
                :tabindex="day ? 0 : undefined"
                :aria-label="day ? `Se rejse for ${formatDate(day.dayNumber)}` : undefined"
                @click="day && openDate(day.dayNumber)"
                @keydown.enter="day && openDate(day.dayNumber)"
                @keydown.space.prevent="day && openDate(day.dayNumber)"
              >
                <template v-if="day">
                  <div>
                    <p style="float:left" class="day-number">{{ day.dayNumber }}</p>
                    <i style="float:right" v-if="dateWeatherCheck(formatDate(day.dayNumber))" class="wi" v-bind:class="computeWeatherIcon(day.dayNumber)"></i>
                  </div>
                  <br><br>
                  <div>
                    <p v-if="day.hasJourney" class="journey-status journey-status--yes">Rejse</p>
                    <p v-else class="journey-status journey-status--no">Ingen rejse</p>
                  </div>
                </template>
                <span v-else>&nbsp;</span>
              </td>
            </tr>
        </tbody>
    </table>
  </div>
</template>
<style scoped src="../styles/calendar-overview.css"></style>
<style scoped src="../styles/weather-icons.min.css"></style>