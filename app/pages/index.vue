<script setup lang="ts">
import '~/assets/styles/transition.css'
import CinematicHeroTechnologyTransition from '~/components/transition/CinematicHeroTechnologyTransition.vue'
import FinalConsultationFooter from '~/components/footer/FinalConsultationFooter.vue'
import FounderSection from '~/components/doctor/FounderSection.vue'
import HumanCareSection from '~/components/human-care/HumanCareSection.vue'
import LuxuryHero from '~/components/hero/LuxuryHero.vue'
import SelectedTreatmentsSection from '~/components/treatments/SelectedTreatmentsSection.vue'
import SmileTransformationSection from '~/components/transformations/SmileTransformationSection.vue'
import TechnologySection from '~/components/technology/TechnologySection.vue'
import { useHeroTechnologyTransition } from '~/composables/useHeroTechnologyTransition'

const transitionRoot = ref<HTMLElement | null>(null)

useHeroTechnologyTransition(transitionRoot, { desktop: false })
</script>

<template>
  <main id="main-content">
    <div
      ref="transitionRoot"
      class="hero-technology-sequence"
      data-hero-technology-sequence
    >
      <CinematicHeroTechnologyTransition />
      <LuxuryHero />
      <div
        class="hero-technology-sequence__spacer"
        data-hero-technology-spacer
        aria-hidden="true"
      />
      <TechnologySection />
      <HumanCareSection />
    </div>
    <SelectedTreatmentsSection />
    <SmileTransformationSection />
    <FounderSection />
    <FinalConsultationFooter />
  </main>
</template>
