<script>
import { getJourney, planJourney, saveJourney, updateJourney } from '../api/journeyApi'

export default {
  data() {
    return {
      submissionError: '',
      submissionSuccess: '',
      isSubmitting: false,
      journeyPlan: null,
      selectedDate: '',
      journeyId: null,
      journeyData: {
        arrivalTime: '',
        journeyMinutes: '',
        prepMinutes: '',
      },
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

        this.journeyData.arrivalTime = String(journey.arrivalTime || '').slice(11, 16)
        this.journeyData.journeyMinutes = journey.journeyMinutes ?? ''
        this.journeyData.prepMinutes = journey.prepMinutes ?? ''
      } catch (error) {
        console.error('Error loading journey:', error)
        this.submissionError = 'Rejsen kunne ikke indlæses.'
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
      this.journeyPlan = null

      const journeyMinutes = Number(this.journeyData.journeyMinutes)
      const prepMinutes = Number(this.journeyData.prepMinutes)
      const hasValidDurations =
        this.journeyData.journeyMinutes !== '' &&
        this.journeyData.prepMinutes !== '' &&
        Number.isInteger(journeyMinutes) &&
        Number.isInteger(prepMinutes) &&
        journeyMinutes >= 0 &&
        prepMinutes >= 0

      if (!this.selectedDate || !this.journeyData.arrivalTime || !hasValidDurations) {
        this.submissionError = 'Udfyld alle felter med gyldige værdier.'
        return
      }

      const payload = {
        arrivalTime: this.toDateTimeOffset(this.journeyData.arrivalTime),
        journeyMinutes,
        prepMinutes,
      }

      this.isSubmitting = true
      try {
        const planResponse = await planJourney(payload)
        this.journeyPlan = planResponse.data

        if (this.journeyId) {
          await updateJourney(this.journeyId, payload)
          this.submissionSuccess = 'Rejsen blev opdateret.'
        } else {
          await saveJourney(payload)
          this.submissionSuccess = 'Rejsen blev planlagt og gemt.'
        }
      } catch (error) {
        console.error('Error planning or saving journey:', error)
        this.submissionError = 'Rejsen kunne ikke planlægges eller gemmes. Prøv igen.'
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
  <div class="add-journey">
    <form @submit.prevent="submitForm">
      <div class="form-fields">
        <p v-if="selectedDate" class="selected-date">Valgt dato: {{ selectedDate }}</p>
        <label for="arrivalTime">Hvornår skal du være fremme?</label>
        <input
          id="arrivalTime"
          v-model="journeyData.arrivalTime"
          type="time"
          required
        />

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
          />
          <span>minutter</span>
        </div>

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
          />
          <span>minutter</span>
        </div>
      </div>

      <button type="submit" class="submit-button" :disabled="isSubmitting">
        {{ isSubmitting ? 'Planlægger...' : journeyId ? 'Opdater rejse' : 'Planlæg og gem rejse' }}
      </button>

      <section v-if="journeyPlan" class="journey-plan" aria-label="Rejseplan">
        <h2>{{ journeyPlan.provider }}</h2>
        <p>Start med at gøre klar: {{ journeyPlan.preparationStartTime.slice(11, 16) }}</p>
        <p>Forlad hjemmet: {{ journeyPlan.departureTime.slice(11, 16) }}</p>
        <p>Ankomst: {{ journeyPlan.arrivalTime.slice(11, 16) }}</p>
      </section>

      <div v-if="submissionSuccess" class="submission-success" role="status">
        <p>{{ submissionSuccess }}</p>
        <button type="button" class="back-button" @click="returnToCalendar">
          Tilbage til kalenderen
        </button>
      </div>

      <div v-if="submissionError" class="submission-error" role="alert">
        <p>{{ submissionError }}</p>
        <div class="submission-actions">
          <button type="button" class="try-again-button" @click="submitForm">
            Prøv igen
          </button>
          <button type="button" class="back-button" @click="returnToCalendar">
            Tilbage til kalenderen
          </button>
        </div>
      </div>
    </form>
  </div>
</template>

<style scoped src="../styles/add-journey.css"></style>
