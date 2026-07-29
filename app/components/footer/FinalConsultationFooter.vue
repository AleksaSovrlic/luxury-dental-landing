<script setup lang="ts">
import '~/assets/styles/final-footer.css'
import { clinicProfile } from '~/config/clinic'

interface ConsultationAction {
  href: string
  external: boolean
  fallback: 'booking' | 'email' | 'phone'
}

const consultationSection = ref<HTMLElement | null>(null)
const motionReady = ref(false)
const revealed = ref(false)
let revealObserver: IntersectionObserver | undefined

const primaryAction = computed<ConsultationAction | null>(() => {
  if (clinicProfile.booking.url) {
    return {
      href: clinicProfile.booking.url,
      external: /^https?:\/\//.test(clinicProfile.booking.url),
      fallback: 'booking',
    }
  }

  if (clinicProfile.email) {
    const subject = encodeURIComponent('Private consultation request')
    return {
      href: `mailto:${clinicProfile.email.address}?subject=${subject}`,
      external: false,
      fallback: 'email',
    }
  }

  if (clinicProfile.phone) {
    return {
      href: `tel:${clinicProfile.phone.value}`,
      external: false,
      fallback: 'phone',
    }
  }

  return null
})

const phoneHref = computed(() =>
  clinicProfile.phone ? `tel:${clinicProfile.phone.value}` : null,
)

const emailHref = computed(() =>
  clinicProfile.email ? `mailto:${clinicProfile.email.address}` : null,
)

const auxiliaryLinks = computed(() => [
  ...clinicProfile.communicationLinks,
  ...clinicProfile.socialLinks,
])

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
      threshold: 0.14,
      rootMargin: '0px 0px -7% 0px',
    },
  )

  if (consultationSection.value) revealObserver.observe(consultationSection.value)
})

onBeforeUnmount(() => revealObserver?.disconnect())
</script>

<template>
  <div class="site-conclusion">
    <section
      id="consultation"
      ref="consultationSection"
      class="final-consultation"
      :class="{
        'final-consultation--motion-ready': motionReady,
        'is-revealed': revealed,
      }"
      aria-labelledby="final-consultation-title"
      data-final-consultation
    >
      <div class="final-consultation__atmosphere" aria-hidden="true" />

      <div class="final-consultation__shell">
        <p class="final-consultation__eyebrow" data-consultation-eyebrow>
          PRIVATE CONSULTATIONS
        </p>

        <div class="final-consultation__layout">
          <h2
            id="final-consultation-title"
            class="final-consultation__title"
            data-consultation-title
          >
            <span>Begin with a</span>
            <span>conversation.</span>
          </h2>

          <div class="final-consultation__details" data-consultation-details>
            <p>
              Tell us what you would like to change—and what you would never want to lose.
            </p>

            <div v-if="primaryAction || phoneHref" class="final-consultation__actions">
              <a
                v-if="primaryAction"
                class="final-consultation__primary"
                :href="primaryAction.href"
                :target="primaryAction.external ? '_blank' : undefined"
                :rel="primaryAction.external ? 'noopener noreferrer' : undefined"
                :data-consultation-fallback="primaryAction.fallback"
              >
                <span>REQUEST A CONSULTATION</span>
                <svg aria-hidden="true" viewBox="0 0 20 20">
                  <path d="M3 10h13M12 5l5 5-5 5" />
                </svg>
              </a>

              <a
                v-if="phoneHref && primaryAction?.fallback !== 'phone'"
                class="final-consultation__secondary"
                :href="phoneHref"
              >
                CALL THE CLINIC
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <footer class="site-footer" aria-labelledby="footer-brand-name" data-site-footer>
      <div class="site-footer__shell">
        <div class="site-footer__information">
          <section class="site-footer__brand" aria-labelledby="footer-brand-name">
            <p v-if="clinicProfile.isDemo" class="site-footer__demo-label">
              {{ clinicProfile.demoLabel }}
            </p>
            <h2 id="footer-brand-name">{{ clinicProfile.brand.name }}</h2>
            <p>{{ clinicProfile.brand.tagline }}</p>
          </section>

          <section v-if="clinicProfile.locations.length" class="site-footer__group">
            <h3>Visit</h3>
            <address v-for="location in clinicProfile.locations" :key="location.name">
              <span class="site-footer__location-name">{{ location.name }}</span>
              <span v-for="line in location.addressLines" :key="line">{{ line }}</span>
              <a
                v-if="location.directionsUrl"
                :href="location.directionsUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                Directions
              </a>
            </address>
          </section>

          <section v-if="clinicProfile.phone || clinicProfile.email" class="site-footer__group">
            <h3>Contact</h3>
            <a v-if="clinicProfile.phone && phoneHref" :href="phoneHref">
              {{ clinicProfile.phone.display }}
            </a>
            <a v-if="clinicProfile.email && emailHref" :href="emailHref">
              {{ clinicProfile.email.display }}
            </a>

            <div v-if="auxiliaryLinks.length" class="site-footer__auxiliary-links">
              <a
                v-for="link in auxiliaryLinks"
                :key="link.label"
                :href="link.href"
                :target="link.external ? '_blank' : undefined"
                :rel="link.external ? 'noopener noreferrer' : undefined"
              >
                {{ link.label }}
              </a>
            </div>
          </section>

          <section v-if="clinicProfile.hours.length" class="site-footer__group site-footer__hours">
            <h3>Hours</h3>
            <dl>
              <div v-for="entry in clinicProfile.hours" :key="entry.days">
                <dt>{{ entry.days }}</dt>
                <dd>{{ entry.times }}</dd>
              </div>
            </dl>
          </section>

          <nav
            v-if="clinicProfile.footerNavigation.length"
            class="site-footer__navigation"
            aria-label="Footer navigation"
          >
            <h3>Explore</h3>
            <a
              v-for="link in clinicProfile.footerNavigation"
              :key="link.label"
              :href="link.href"
              :target="link.external ? '_blank' : undefined"
              :rel="link.external ? 'noopener noreferrer' : undefined"
            >
              {{ link.label }}
            </a>
          </nav>
        </div>

      </div>
    </footer>
  </div>
</template>
