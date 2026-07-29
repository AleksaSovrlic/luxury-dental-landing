<script setup lang="ts">
import { clinicProfile } from '~/config/clinic'

const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const menuPanel = ref<HTMLElement | null>(null)
const menuCloseButton = ref<HTMLButtonElement | null>(null)

let lockedScrollPosition = 0
let previousBodyStyle: string | null = null
let previousHtmlStyle: string | null = null

const navigation = clinicProfile.primaryNavigation

function lockBodyScroll() {
  if (!import.meta.client) return

  lockedScrollPosition = window.scrollY
  previousBodyStyle = document.body.getAttribute('style')
  previousHtmlStyle = document.documentElement.getAttribute('style')

  document.documentElement.classList.add('mobile-menu-open')
  document.body.classList.add('mobile-menu-open')
  document.documentElement.style.overflow = 'hidden'
  document.body.style.position = 'fixed'
  document.body.style.inset = `-${lockedScrollPosition}px 0 auto`
  document.body.style.width = '100%'
  document.body.style.overflow = 'hidden'
}

function unlockBodyScroll() {
  if (!import.meta.client) return

  document.documentElement.classList.remove('mobile-menu-open')
  document.body.classList.remove('mobile-menu-open')

  if (previousHtmlStyle === null) document.documentElement.removeAttribute('style')
  else document.documentElement.setAttribute('style', previousHtmlStyle)

  if (previousBodyStyle === null) document.body.removeAttribute('style')
  else document.body.setAttribute('style', previousBodyStyle)

  window.scrollTo(0, lockedScrollPosition)
}

function getFocusableMenuElements() {
  if (!menuPanel.value) return []

  return Array.from(
    menuPanel.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

async function openMenu() {
  menuOpen.value = true
  lockBodyScroll()

  await nextTick()
  menuCloseButton.value?.focus()
}

function toggleMenu() {
  if (menuOpen.value) closeMenu(true)
  else openMenu()
}

function closeMenu(restoreFocus = false) {
  if (!menuOpen.value) return

  menuOpen.value = false
  unlockBodyScroll()
  if (restoreFocus) nextTick(() => menuButton.value?.focus())
}

function handleKeydown(event: KeyboardEvent) {
  if (!menuOpen.value) return

  if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu(true)
    return
  }

  if (event.key !== 'Tab') return

  const focusableElements = getFocusableMenuElements()
  const firstElement = focusableElements[0]
  const lastElement = focusableElements.at(-1)

  if (!firstElement || !lastElement) return

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault()
    lastElement.focus()
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault()
    firstElement.focus()
  } else if (!menuPanel.value?.contains(document.activeElement)) {
    event.preventDefault()
    firstElement.focus()
  }
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
  if (menuOpen.value) unlockBodyScroll()
})
</script>

<template>
  <header class="luxury-header" data-hero-motion="header">
    <a
      class="luxury-header__brand"
      href="#experience"
      :aria-label="`${clinicProfile.brand.name}, home`"
    >
      <span class="luxury-header__brand-name">{{ clinicProfile.brand.wordmark.name }}</span>
      <span class="luxury-header__brand-descriptor">
        {{ clinicProfile.brand.wordmark.descriptor }}
      </span>
    </a>

    <nav class="luxury-header__desktop-nav" aria-label="Primary navigation">
      <a
        v-for="item in navigation"
        :key="item.href"
        :href="item.href"
        :target="item.external ? '_blank' : undefined"
        :rel="item.external ? 'noopener noreferrer' : undefined"
      >
        {{ item.label }}
      </a>
    </nav>

    <a class="luxury-header__appointment" href="#consultation">
      <span>REQUEST APPOINTMENT</span>
      <svg aria-hidden="true" viewBox="0 0 16 16">
        <path d="M3 8h9M9 4l4 4-4 4" />
      </svg>
    </a>

    <button
      ref="menuButton"
      class="luxury-header__menu-button"
      type="button"
      aria-controls="mobile-navigation"
      :aria-expanded="menuOpen"
      :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
      @click="toggleMenu"
    >
      <span aria-hidden="true">{{ menuOpen ? 'CLOSE' : 'MENU' }}</span>
    </button>

  </header>

  <Teleport to="body">
    <div
      v-if="menuOpen"
      id="mobile-navigation"
      ref="menuPanel"
      class="luxury-header__mobile-nav"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div class="luxury-header__mobile-nav-header">
        <a
          class="luxury-header__brand"
          href="#experience"
          :aria-label="`${clinicProfile.brand.name}, home`"
          @click="closeMenu()"
        >
          <span class="luxury-header__brand-name">{{ clinicProfile.brand.wordmark.name }}</span>
          <span class="luxury-header__brand-descriptor">
            {{ clinicProfile.brand.wordmark.descriptor }}
          </span>
        </a>
        <button
          ref="menuCloseButton"
          class="luxury-header__menu-close"
          type="button"
          aria-label="Close menu"
          @click="closeMenu(true)"
        >
          CLOSE
        </button>
      </div>

      <nav class="luxury-header__mobile-nav-links" aria-label="Mobile navigation links">
        <a
          v-for="item in navigation"
          :key="item.href"
          :href="item.href"
          :target="item.external ? '_blank' : undefined"
          :rel="item.external ? 'noopener noreferrer' : undefined"
          @click="closeMenu()"
        >
          {{ item.label }}
        </a>
      </nav>

      <a class="luxury-header__mobile-appointment" href="#consultation" @click="closeMenu()">
        <span>REQUEST APPOINTMENT</span>
        <svg aria-hidden="true" viewBox="0 0 16 16">
          <path d="M3 8h9M9 4l4 4-4 4" />
        </svg>
      </a>
    </div>
  </Teleport>
</template>
