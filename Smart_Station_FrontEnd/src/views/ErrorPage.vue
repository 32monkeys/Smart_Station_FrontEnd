<script>
export default {
    methods:{
        goHome(){
            this.$router.push('/')
        }
    }
}
</script>

<template>
    <main class="error-page">
    <section class="error-card" role="alert">
      <p class="error-code">404</p>
      <h1>Der gik noget galt!</h1>
      <p class="error-message">
        Åh nej - noget gik galt.
      </p>
      <button class="home-button" @click="goHome">Tilbage til forside</button>
    </section>
  </main>
</template>

<style src="../styles/error-page.css"></style>