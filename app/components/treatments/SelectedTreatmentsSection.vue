<script setup lang="ts">
import '~/assets/styles/treatments.css'

const treatments = [
  {
    number: '01',
    title: 'Ceramic Veneers',
    description:
      'Individually considered ceramic restorations designed to refine proportion, shade and balance while preserving a natural expression.',
    image: '/media/treatments/ceramic-veneers.webp',
    width: 1882,
    height: 1058,
    alt: 'Ceramic veneer samples arranged on a refined dental display.',
  },
  {
    number: '02',
    title: 'Dental Implants',
    description:
      'Carefully planned implant treatment brings precision, stability and a considered approach to replacing missing teeth.',
    image: '/media/treatments/dental-implants.webp',
    width: 1957,
    height: 1101,
    alt: 'Dental implant components and ceramic crowns arranged on a dental display.',
  },
  {
    number: '03',
    title: 'Smile Makeovers / Full Smile Rehabilitation',
    description:
      'A comprehensive treatment journey that brings aesthetics, function and long-term planning into one cohesive direction.',
    image: '/media/treatments/smile-makeovers.webp',
    width: 2752,
    height: 1536,
    alt: 'Dental models, ceramic restorations and implant components arranged for full smile planning.',
  },
]
</script>

<template>
  <section
    id="treatments"
    class="selected-treatments"
    aria-labelledby="selected-treatments-title"
    data-treatments-section
  >
    <div class="selected-treatments__backdrop" aria-hidden="true" />

    <div class="selected-treatments__shell">
      <header class="selected-treatments__introduction" data-treatments-introduction>
        <h2 id="selected-treatments-title" class="selected-treatments__title">
          <span>SELECTED</span>
          <span>TREATMENTS.</span>
        </h2>

        <p class="selected-treatments__lead">
          A focused selection of restorative and aesthetic care, planned with precision and guided by what feels natural to you.
        </p>
      </header>

      <div class="selected-treatments__list">
        <article
          v-for="treatment in treatments"
          :key="treatment.number"
          class="selected-treatment"
          data-treatment
        >
          <figure class="selected-treatment__media" data-treatment-media>
            <img
              class="selected-treatment__image"
              :src="treatment.image"
              :width="treatment.width"
              :height="treatment.height"
              :alt="treatment.alt"
              loading="lazy"
              decoding="async"
              fetchpriority="low"
            >
          </figure>

          <div class="selected-treatment__content" data-treatment-content>
            <p class="selected-treatment__number" aria-hidden="true">
              {{ treatment.number }}
            </p>
            <h3>{{ treatment.title }}</h3>
            <p class="selected-treatment__description">
              {{ treatment.description }}
            </p>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
