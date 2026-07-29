<script setup lang="ts">
import '~/assets/styles/founder.css'

const founderContent = {
  eyebrow: 'DOCTOR / FOUNDER',
  headline: ['The calm behind', 'every considered', 'result.'],
  introduction:
    'Our clinic is shaped by a founder-led approach that balances precision, restraint and long-term aesthetic judgement.',
  narrative:
    'Every treatment plan begins with careful listening and remains personally considered through each stage—from the first conversation to the final refinement.',
  portrait: {
    src: '/media/doctor/founder-portrait.webp',
    width: 1122,
    height: 1402,
    alt: 'Editorial portrait representing the founder of Lumera Dental.',
  },
  proofPoints: [
    'Founder-led care',
    'Aesthetic judgement',
    'Considered treatment planning',
    'Calm, personal guidance',
  ],
}

const section = ref<HTMLElement | null>(null)
const portraitRevealImage = ref<HTMLImageElement | null>(null)
const motionReady = ref(false)
const revealed = ref(false)
const portraitReady = ref(false)
let revealObserver: IntersectionObserver | undefined

const markPortraitReady = () => {
  portraitReady.value = true
}

onMounted(() => {
  if (portraitRevealImage.value?.complete && portraitRevealImage.value.naturalWidth > 0) {
    portraitReady.value = true
  }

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
      threshold: 0.14,
      rootMargin: '0px 0px -8% 0px',
    },
  )

  if (section.value) revealObserver.observe(section.value)
})

onBeforeUnmount(() => revealObserver?.disconnect())
</script>

<template>
  <section
    id="clinic"
    ref="section"
    class="founder-section"
    :class="{
      'founder-section--motion-ready': motionReady,
      'is-revealed': revealed,
      'is-portrait-revealed': revealed && portraitReady,
    }"
    aria-labelledby="founder-section-title"
    data-founder-section
  >
    <div class="founder-section__backdrop" aria-hidden="true" />

    <div class="founder-section__shell">
      <div class="founder-section__canvas">
        <figure class="founder-section__portrait" data-founder-portrait>
          <div class="founder-section__portrait-stage">
            <img
              class="founder-section__portrait-image founder-section__portrait-image--base"
              :src="founderContent.portrait.src"
              :width="founderContent.portrait.width"
              :height="founderContent.portrait.height"
              :alt="founderContent.portrait.alt"
              loading="lazy"
              decoding="async"
              fetchpriority="low"
            >

            <div class="founder-section__portrait-reveal" aria-hidden="true">
              <img
                ref="portraitRevealImage"
                class="founder-section__portrait-image founder-section__portrait-image--full"
                :src="founderContent.portrait.src"
                :width="founderContent.portrait.width"
                :height="founderContent.portrait.height"
                alt=""
                loading="lazy"
                decoding="async"
                fetchpriority="low"
                @load="markPortraitReady"
              >
            </div>

            <div class="founder-section__portrait-veil" aria-hidden="true" />
          </div>
        </figure>

        <div class="founder-section__content" data-founder-content>
          <header class="founder-section__introduction" data-founder-introduction>
            <p class="founder-section__eyebrow">
              {{ founderContent.eyebrow }}
            </p>

            <h2 id="founder-section-title" class="founder-section__title">
              <span v-for="line in founderContent.headline" :key="line">
                {{ line }}
              </span>
            </h2>

            <p class="founder-section__lead">
              {{ founderContent.introduction }}
            </p>
          </header>

          <p class="founder-section__narrative" data-founder-narrative>
            {{ founderContent.narrative }}
          </p>

          <ul class="founder-section__proof" aria-label="Founder-led principles" data-founder-proof>
            <li v-for="point in founderContent.proofPoints" :key="point">
              {{ point }}
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
