<script setup lang="ts">
import '~/assets/styles/smile-transformation.css'

const transformationCase = {
  eyebrow: 'SMILE TRANSFORMATION',
  headline: ['A result that feels', 'entirely your own.'],
  description:
    'A considered smile makeover can restore harmony, proportion and confidence—without losing what makes a smile individual.',
  image: '/media/transformations/smile-makeover-case.webp',
  width: 1672,
  height: 941,
  moments: [
    {
      label: 'BEFORE',
      description: 'The starting point—natural, familiar and individual.',
      position: 'before',
      imageAlt: 'Demonstration portrait showing the starting smile before treatment.',
    },
    {
      label: 'AFTER',
      description:
        'A refined balance of shape, tone and proportion, while preserving the character of the original smile.',
      position: 'after',
      imageAlt: 'Demonstration portrait showing the refined smile after treatment.',
    },
  ],
}

const section = ref<HTMLElement | null>(null)
const motionReady = ref(false)
const revealed = ref(false)
let revealObserver: IntersectionObserver | undefined

onMounted(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealed.value = true
    return
  }

  motionReady.value = true
  revealObserver = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      revealed.value = true
      revealObserver?.disconnect()
      revealObserver = undefined
    },
    {
      threshold: 0.12,
      rootMargin: '0px 0px -8% 0px',
    },
  )

  if (section.value) revealObserver.observe(section.value)
})

onBeforeUnmount(() => revealObserver?.disconnect())
</script>

<template>
  <section
    id="smile-transformation"
    ref="section"
    class="smile-transformation"
    :class="{
      'smile-transformation--motion-ready': motionReady,
      'is-revealed': revealed,
    }"
    aria-labelledby="smile-transformation-title"
    data-smile-transformation-section
  >
    <div class="smile-transformation__backdrop" aria-hidden="true" />

    <div class="smile-transformation__shell">
      <div class="smile-transformation__layout">
        <div class="smile-transformation__story">
          <header class="smile-transformation__introduction" data-transformation-introduction>
            <p class="smile-transformation__eyebrow">
              {{ transformationCase.eyebrow }}
            </p>

            <h2 id="smile-transformation-title" class="smile-transformation__title">
              <span v-for="line in transformationCase.headline" :key="line">
                {{ line }}
              </span>
            </h2>

            <p class="smile-transformation__copy">
              {{ transformationCase.description }}
            </p>
          </header>

          <div class="smile-transformation__narrative" data-transformation-narrative>
            <article v-for="moment in transformationCase.moments" :key="moment.label">
              <h3>{{ moment.label }}</h3>
              <p>{{ moment.description }}</p>
            </article>
          </div>

        </div>

        <div
          class="smile-transformation__portraits"
          aria-label="Before and after demonstration portraits"
          data-transformation-comparison
        >
          <figure
            v-for="moment in transformationCase.moments"
            :key="moment.position"
            class="smile-transformation__portrait"
          >
            <figcaption>{{ moment.label }}</figcaption>
            <div class="smile-transformation__portrait-frame">
              <img
                class="smile-transformation__portrait-image"
                :class="`smile-transformation__portrait-image--${moment.position}`"
                :src="transformationCase.image"
                :width="transformationCase.width"
                :height="transformationCase.height"
                :alt="moment.imageAlt"
                loading="lazy"
                decoding="async"
                fetchpriority="low"
              >
            </div>
          </figure>
        </div>
      </div>
    </div>
  </section>
</template>
