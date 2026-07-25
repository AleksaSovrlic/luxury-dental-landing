<script setup lang="ts">
import '~/assets/styles/cinematic-transition.css'
import { useCinematicHeroTechnologyTransition } from '~/composables/useCinematicHeroTechnologyTransition'

const stageElement = ref<HTMLElement | null>(null)
const videoElement = ref<HTMLVideoElement | null>(null)

useCinematicHeroTechnologyTransition(stageElement, videoElement)
</script>

<template>
  <div
    ref="stageElement"
    class="cinematic-hero-transition"
    aria-hidden="true"
    data-cinematic-hero-transition
  >
    <video
      ref="videoElement"
      class="cinematic-hero-transition__video"
      src="/media/cinematic/hero-technology-transition-scrub.mp4"
      muted
      playsinline
      preload="auto"
      tabindex="-1"
      disablepictureinpicture
      disableremoteplayback
      data-cinematic-hero-transition-video
    />
  </div>
</template>