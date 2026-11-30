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
          String(journey.arrivalTime || journey.Date || journey.date || '').slice(0, 10) ===
          this.date,
      )
    },
    previousJourneys() {
      return this.journeys.filter(
        (journey) =>
          String(journey.arrivalTime || journey.Date || journey.date || '').slice(0, 10) !==
          this.date,
      )
    },
  },
  mounted() {
    this.loadJourneys()
  },
  methods: {
    async loadJourneys() {
      try {
        const response = await getAllJourneys()
        this.journeys = Array.isArray(response.data) ? response.data : []
      } catch (error) {
        console.error('Error loading journeys:', error)
        this.journeys = []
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
      this.deleting = true

      try {
        await deleteJourney(journeyId)
        this.$router.push({ name: 'calendar-overview' })
      } catch (error) {
        console.error('Error deleting journey:', error)
        this.actionError = 'Rejsen kunne ikke slettes. Prøv igen.'
      } finally {
        this.deleting = false
      }
    },
    async usePreviousJourney(journey) {
      const arrivalTime = String(journey.arrivalTime || journey.Date || journey.date || '')
      const arrivalTimeWithSelectedDate = `${this.date}${arrivalTime.slice(10)}`

      if (
        !arrivalTime.includes('T') ||
        !Number.isInteger(Number(journey.journeyMinutes)) ||
        !Number.isInteger(Number(journey.prepMinutes))
      ) {
        this.actionError = 'Den gemte rejse mangler nødvendige oplysninger.'
        return
      }

      this.actionError = ''
      this.savingExistingJourneyId = journey.id ?? journey.Id

      try {
        await saveJourney({
          arrivalTime: arrivalTimeWithSelectedDate,
          journeyMinutes: Number(journey.journeyMinutes),
          prepMinutes: Number(journey.prepMinutes),
        })
        await this.loadJourneys()
      } catch (error) {
        console.error('Error saving existing journey:', error)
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
          <dt>Rejsetid</dt>
          <dd>{{ journeyForDate.journeyMinutes }} minutter</dd>
        </div>
        <div>
          <dt>Gøre klar</dt>
          <dd>{{ journeyForDate.prepMinutes }} minutter</dd>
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

    <section class="previous-journeys">
      <h2>Tidligere gemte rejser</h2>
      <p v-if="previousJourneys.length === 0" class="no-previous-journeys">
        Der er ingen tidligere gemte rejser.
      </p>
      <ul v-else class="previous-journey-list">
        <li
          v-for="journey in previousJourneys"
          :key="journey.id ?? journey.Id ?? journey.arrivalTime ?? journey.Date ?? journey.date"
          class="previous-journey"
        >
          <div>
            <strong>{{ String(journey.arrivalTime || journey.Date || journey.date).slice(11, 16) }}</strong>
            <span>{{ journey.journeyMinutes }} minutters rejse</span>
            <span>{{ journey.prepMinutes }} minutter til at gøre klar</span>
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
