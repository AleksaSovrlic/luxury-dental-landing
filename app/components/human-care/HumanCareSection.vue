<script setup lang="ts">
import '~/assets/styles/human-care.css'
</script>

<template>
  <section
    id="human-care"
    class="human-care"
    aria-labelledby="human-care-title"
    data-human-care-section
  >
    <div
      class="human-care__backdrop"
      aria-hidden="true"
      data-human-care-background
    />

    <div class="human-care__stage" data-human-care-stage>
      <div class="human-care__content" data-human-care-content>
        <h2
          id="human-care-title"
          class="human-care__title"
          data-human-care-title
        >
          <span>EXCEPTIONAL CARE</span>
          <span>BEGINS WITH</span>
          <span>LISTENING.</span>
        </h2>

        <div class="human-care__supporting">
          <p class="human-care__copy" data-human-care-copy>
            Before a plan takes shape, we take time to understand what feels right for you—your goals, your features and the confidence you want to carry forward.
          </p>

          <p
            class="human-care__principles"
            aria-label="Listen, plan, refine"
            data-human-care-principles
          >
            <span>LISTEN</span>
            <span aria-hidden="true">/</span>
            <span>PLAN</span>
            <span aria-hidden="true">/</span>
            <span>REFINE</span>
          </p>
        </div>
      </div>

      <div class="human-care__media" data-human-care-media>
        <img
          class="human-care__image"
          src="/media/human-care/consultation.webp"
          width="1122"
          height="1402"
          alt="A dentist listens attentively to a patient during a calm consultation in a softly lit interior."
          loading="lazy"
          decoding="async"
          fetchpriority="low"
          data-human-care-image
        >
      </div>
    </div>
  </section>
</template>
