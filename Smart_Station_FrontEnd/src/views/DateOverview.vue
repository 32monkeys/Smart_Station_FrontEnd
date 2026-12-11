<script>
import { deleteJourney, getAllJourneys, saveJourney } from '../api/journeyApi'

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
    this.loadJourneys()
  },
  methods: {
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
