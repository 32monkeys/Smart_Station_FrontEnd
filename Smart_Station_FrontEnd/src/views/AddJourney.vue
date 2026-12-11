<script>
import { getJourney, saveJourney, updateJourney } from '../api/journeyApi'

const ARRIVAL_HOUR_OPTIONS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
const ARRIVAL_MINUTE_OPTIONS = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'))

export default {
  data() {
    return {
      submissionError: '',
      submissionSuccess: '',
      fieldErrors: {
        arrivalTime: '',
        startLocation: '',
        destination: '',
        prepMinutes: '',
        journeyMinutes: '',
        alarmActive: '',
      },
      isSubmitting: false,
      selectedDate: '',
      journeyId: null,
      journeyData: {
        arrivalHour: '',
        arrivalMinute: '',
        destination: '',
        prepMinutes: '',
        startLocation: '',
        journeyMinutes: '',
        alarmActive: false,
      },
      arrivalHourOptions: ARRIVAL_HOUR_OPTIONS,
      arrivalMinuteOptions: ARRIVAL_MINUTE_OPTIONS,
    }
  },
  mounted() {
    const selectedDate = this.$route.query.date

    if (typeof selectedDate === 'string') {
      const [year, month, day] = selectedDate.split('-').map(Number)
      const dateObject = new Date(year, month - 1, day)

      if (!Number.isNaN(dateObject.getTime())) {
        this.selectedDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      }
    }

    const journeyId = this.$route.query.journeyId
    if (typeof journeyId === 'string') {
      this.journeyId = journeyId
      this.loadJourney()
    }
  },
  methods: {
    async loadJourney() {
      try {
        const response = await getJourney(this.journeyId)
        const journey = response.data

        const arrivalTime = String(journey.arrivalTime || '').slice(11, 16)
        if (/^([01]\d|2[0-3]):([0-5]\d)$/.test(arrivalTime)) {
          const [hour, minute] = arrivalTime.split(':')
          this.journeyData.arrivalHour = hour
          this.journeyData.arrivalMinute = minute
        }
        else {
          this.journeyData.arrivalHour = ''
          this.journeyData.arrivalMinute = ''
        }
        this.journeyData.startLocation = String(journey.startLocation ?? '')
        this.journeyData.destination = String(journey.destination ?? '')
        this.journeyData.prepMinutes = journey.prepMinutes ?? ''
        this.journeyData.journeyMinutes = journey.journeyMinutes ?? ''
        this.journeyData.alarmActive = journey.alarmActive ?? false
      } catch (error) {
        console.error('Fejl ved indlæsning af rejse:', error)
        this.submissionError = 'Rejsen kunne ikke indlæses.'
        this.$router.push('error-page')
      }
    },
    toDateTimeOffset(localTime) {
      const [year, month, day] = this.selectedDate.split('-').map(Number)
      const [hour, minute] = localTime.split(':').map(Number)
      const localDateTime = new Date(year, month - 1, day, hour, minute)
      const offsetMinutes = -localDateTime.getTimezoneOffset()
      const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60)
      const offsetRemainder = Math.abs(offsetMinutes) % 60
      const sign = offsetMinutes >= 0 ? '+' : '-'
      const offset = `${sign}${String(offsetHours).padStart(2, '0')}:${String(offsetRemainder).padStart(2, '0')}`

      return `${this.selectedDate}T${localTime}${offset}`
    },
    async submitForm() {
      this.submissionError = ''
      this.submissionSuccess = ''
      this.fieldErrors = {
        arrivalTime: '',
        destination: '',
        prepMinutes: '',
        startLocation: '',
        journeyMinutes: '',
        alarmActive: '',
      }

      const rawStartLocation = String(this.journeyData.startLocation ?? '').trim()
      const rawDestination = String(this.journeyData.destination ?? '').trim()
      const rawPrepMinutes = this.journeyData.prepMinutes
      const prepMinutes = Number(rawPrepMinutes)
      const rawJourneyMinutes = this.journeyData.journeyMinutes
      const journeyMinutes = Number(rawJourneyMinutes)

      if (!this.selectedDate) {
        this.submissionError = 'Vælg venligst en dato.'
        return
      }

      if (!this.journeyData.arrivalHour || !this.journeyData.arrivalMinute) {
        this.fieldErrors.arrivalTime = 'Angiv venligst hvornår du skal være fremme.'
        return
      }
      const selectedArrivalTime = `${this.journeyData.arrivalHour}:${this.journeyData.arrivalMinute}`

      if (!rawStartLocation) {
        this.fieldErrors.startLocation = 'Angiv venligst hvor du starter fra.'
        return
      }

      if (!rawDestination) {
        this.fieldErrors.destination = 'Angiv venligst hvor du skal hen.'
        return
      }

      if (rawPrepMinutes === '' || rawPrepMinutes == null) {
        this.fieldErrors.prepMinutes = 'Angiv venligst hvor lang tid du skal bruge på at gøre dig klar.'
        return
      }

      if (!Number.isInteger(prepMinutes) || prepMinutes < 0) {
        this.fieldErrors.prepMinutes = 'Forberedelsestiden skal angives som hele minutter på 0 eller mere.'
        return
      }

      if (rawJourneyMinutes === '' || rawJourneyMinutes == null) {
        this.fieldErrors.journeyMinutes = 'Angiv venligst hvor lang tid rejsen tager.'
        return
      }

      const payload = {
        arrivalTime: this.toDateTimeOffset(selectedArrivalTime),
        destination: rawDestination,
        prepMinutes,
        startLocation: rawStartLocation,
        journeyMinutes,
        alarmActive: this.journeyData.alarmActive,
      }
      console.log('Payload for gemning/opdatering af rejse:', payload)
      
      this.isSubmitting = true
      try {
        if (this.journeyId) {
          await updateJourney(this.journeyId, payload)
          this.submissionSuccess = 'Rejsen blev opdateret.'
        } else {
          await saveJourney(payload)
          this.submissionSuccess = 'Rejsen blev gemt.'
        }
      } catch (error) {
        console.error('Fejl ved gemning af rejse:', error)
        this.submissionError = 'Rejsen kunne ikke gemmes. Prøv igen.'
        this.$router.push('error-page')
      } finally {
        this.isSubmitting = false
      }
    },
    returnToCalendar() {
      this.$router.push({ name: 'calendar-overview' })
    },
  },
}
</script>

<template>
  <main class="add-journey">
    <button type="button" class="back-button" @click="returnToCalendar">
      ← Tilbage til kalenderen
    </button>

    <h1>{{ journeyId ? 'Opdater rejse' : 'Tilføj rejse' }}</h1>

    <form novalidate @submit.prevent="submitForm">
      <div class="form-fields">
        <p v-if="selectedDate" class="selected-date">Valgt dato: {{ selectedDate }}</p>
        <label for="arrivalTime">Hvornår skal du være fremme?</label>
        <div class="arrival-time-inputs">
          <select
            id="arrivalTime"
            v-model="journeyData.arrivalHour"
            required
            aria-label="Vælg time"
            :aria-invalid="Boolean(fieldErrors.arrivalTime)"
            aria-describedby="arrivalTimeError"
            @change="fieldErrors.arrivalTime = ''"
          >
            <option value="">Time</option>
            <option v-for="hourOption in arrivalHourOptions" :key="hourOption" :value="hourOption">
              {{ hourOption }}
            </option>
          </select>
          <span class="time-separator">:</span>
          <select
            v-model="journeyData.arrivalMinute"
            required
            aria-label="Vælg minut"
            :aria-invalid="Boolean(fieldErrors.arrivalTime)"
            aria-describedby="arrivalTimeError"
            @change="fieldErrors.arrivalTime = ''"
          >
            <option value="">Minut</option>
            <option
              v-for="minuteOption in arrivalMinuteOptions"
              :key="minuteOption"
              :value="minuteOption"
            >
              {{ minuteOption }}
            </option>
          </select>
        </div>
        <p v-if="fieldErrors.arrivalTime" id="arrivalTimeError" class="field-error">
          {{ fieldErrors.arrivalTime }}
        </p>
        <label for="startLocation">Hvor starter du fra?</label>
        <input
          id="startLocation"
          v-model="journeyData.startLocation"
          type="text"
          maxlength="120"
          autocomplete="street-address"
          placeholder="Hovedgade 12, 2100 København Ø"
          required
          :aria-invalid="Boolean(fieldErrors.startLocation)"
          aria-describedby="startLocationError"
          @input="fieldErrors.startLocation = ''"
        />
        <p v-if="fieldErrors.startLocation" id="startLocationError" class="field-error">
          {{ fieldErrors.startLocation }}
        </p>
        <label for="destination">Hvor skal du hen?</label>
        <input
          id="destination"
          v-model="journeyData.destination"
          type="text"
          maxlength="120"
          autocomplete="street-address"
          placeholder="Hovedgade 12, 2100 København Ø"
          required
          :aria-invalid="Boolean(fieldErrors.destination)"
          aria-describedby="destinationError"
          @input="fieldErrors.destination = ''"
        />
        <p v-if="fieldErrors.destination" id="destinationError" class="field-error">
          {{ fieldErrors.destination }}
        </p>

        <label for="prepMinutes">Hvor lang tid skal du bruge på at gøre dig klar?</label>
        <div class="duration-input">
          <input
            id="prepMinutes"
            v-model="journeyData.prepMinutes"
            type="number"
            min="0"
            step="1"
            inputmode="numeric"
            required
            :aria-invalid="Boolean(fieldErrors.prepMinutes)"
            aria-describedby="prepMinutesError"
            @input="fieldErrors.prepMinutes = ''"
          />
          <span>minutter</span>
        </div>
        <p v-if="fieldErrors.prepMinutes" id="prepMinutesError" class="field-error">
          {{ fieldErrors.prepMinutes }}
        </p>
        <label for="journeyMinutes">Hvor lang tid tager rejsen?</label>
        <div class="duration-input">
          <input
            id="journeyMinutes"
            v-model="journeyData.journeyMinutes"
            type="number"
            min="0"
            step="1"
            inputmode="numeric"
            required
            :aria-invalid="Boolean(fieldErrors.journeyMinutes)"
            aria-describedby="journeyMinutesError"
            @input="fieldErrors.journeyMinutes = ''"
          />
          <span>minutter</span>
        </div>
        <p v-if="fieldErrors.journeyMinutes" id="journeyMinutesError" class="field-error">
          {{ fieldErrors.journeyMinutes }}
        </p>
        <label for="alarmActive">Aktiver alarm?</label>
        <input
          id="alarmActive"
          v-model="journeyData.alarmActive"
          type="checkbox"
          :aria-invalid="Boolean(fieldErrors.alarmActive)"
          aria-describedby="alarmActiveError"
          @change="fieldErrors.alarmActive = ''"
        />
      </div>

      <div class="form-actions">
        <button type="submit" class="submit-button" :disabled="isSubmitting">
          {{ isSubmitting ? 'Gemmer...' : journeyId ? 'Opdater rejse' : 'Gem alarm' }}
        </button>
      </div>

      <div v-if="submissionSuccess" class="submission-success" role="status">
        <p>{{ submissionSuccess }}</p>
      </div>

      <div v-if="submissionError" class="submission-error" role="alert">
        <p>{{ submissionError }}</p>
        <div class="submission-actions">
          <button type="button" class="try-again-button" @click="submitForm">
            Prøv igen
          </button>
        </div>
      </div>
    </form>
  </main>
</template>

<style scoped src="../styles/add-journey.css"></style>
