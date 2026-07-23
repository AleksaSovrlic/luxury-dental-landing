import { gsap } from 'gsap'
import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const MOBILE_QUERY = '(max-width: 640px)'
const PREPAINT_CLASS = 'hero-intro-prepaint'
const RUNNING_CLASS = 'hero-intro-running'
const RECOVERY_KEY = '__lumeraHeroIntroRecovery'
const MASK_CLOSED = 'inset(100% 0% 0% 0%)'
const MASK_OPEN = 'inset(0% 0% 0% 0%)'
const TRANSITION_REQUEST_EVENT = 'lumera:hero-transition-request'
const INTRO_COMPLETE_EVENT = 'lumera:hero-intro-complete'

type HeroIntroRecovery = {
  cancel: () => void
}

type HeroIntroWindow = Window & typeof globalThis & {
  __lumeraHeroIntroRecovery?: HeroIntroRecovery
}

export function useHeroIntroMotion(heroRef: Ref<HTMLElement | null>) {
  let context: gsap.Context | undefined
  let timeline: gsap.core.Timeline | undefined
  let reducedMotionQuery: MediaQueryList | undefined
  let standardTargets: Element[] = []
  let maskTargets: Element[] = []
  let lineTargets: Element[] = []
  let heroElement: HTMLElement | null = null
  let finalized = false

  const cancelSafetyRecovery = () => {
    const runtimeWindow = window as HeroIntroWindow
    runtimeWindow[RECOVERY_KEY]?.cancel()
    delete runtimeWindow[RECOVERY_KEY]
  }

  const removeRuntimeListeners = () => {
    reducedMotionQuery?.removeEventListener('change', handleReducedMotionChange)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    heroElement?.removeEventListener(TRANSITION_REQUEST_EVENT, handleTransitionRequest)
  }

  const clearAnimatedProperties = () => {
    if (standardTargets.length) {
      gsap.set(standardTargets, {
        clearProps: 'opacity,transform,transformOrigin,willChange',
      })
    }

    if (maskTargets.length) {
      gsap.set(maskTargets, {
        clearProps: 'clipPath,willChange',
      })
    }

    if (lineTargets.length) {
      gsap.set(lineTargets, {
        clearProps: 'transform,transformOrigin,willChange',
      })
    }
  }

  const restoreStaticState = () => {
    timeline?.kill()
    document.documentElement.classList.remove(PREPAINT_CLASS, RUNNING_CLASS)
    clearAnimatedProperties()
    if (heroElement) {
      heroElement.dataset.heroIntro = 'complete'
      heroElement.dispatchEvent(new CustomEvent(INTRO_COMPLETE_EVENT))
    }
    cancelSafetyRecovery()
    removeRuntimeListeners()
  }

  const finalize = () => {
    if (finalized) return
    finalized = true

    gsap.set(maskTargets, { clipPath: MASK_OPEN })
    gsap.set(lineTargets, { y: 0, yPercent: 0 })

    restoreStaticState()
  }

  const abortIntro = () => {
    if (finalized) return
    finalized = true
    restoreStaticState()
  }

  const completeImmediately = () => {
    timeline?.progress(1, true)
    finalize()
  }

  function handleReducedMotionChange(event: MediaQueryListEvent) {
    if (event.matches) completeImmediately()
  }

  function handleVisibilityChange() {
    if (document.hidden && timeline?.isActive()) completeImmediately()
  }

  function handleTransitionRequest() {
    completeImmediately()
  }

  onMounted(async () => {
    if (!import.meta.client) return

    await nextTick()
    heroElement = heroRef.value

    if (!heroElement) {
      abortIntro()
      return
    }

    heroElement.addEventListener(TRANSITION_REQUEST_EVENT, handleTransitionRequest)
    reducedMotionQuery = window.matchMedia(REDUCED_MOTION_QUERY)

    const select = gsap.utils.selector(heroElement)
    const sculptureTargets = select('[data-hero-motion="sculpture"]')
    const eyebrowTargets = select('[data-hero-motion="eyebrow"]')
    const maskWrappers = select('[data-hero-title-mask]')
    const titleLines = select('[data-hero-title-line]')
    const copyTargets = select('[data-hero-motion="copy"]')
    const ctaTargets = select('[data-hero-motion="primary-action"]')
    const headerTargets = select('[data-hero-motion="header"]')

    const sculpture = sculptureTargets[0]
    const eyebrow = eyebrowTargets[0]
    const supportingCopy = copyTargets[0]
    const primaryAction = ctaTargets[0]
    const header = headerTargets[0]

    if (reducedMotionQuery.matches) {
      abortIntro()
      return
    }

    const targetsAreValid = sculptureTargets.length === 1
      && eyebrowTargets.length === 1
      && maskWrappers.length === 3
      && titleLines.length === 3
      && copyTargets.length === 1
      && ctaTargets.length === 1
      && headerTargets.length === 1

    if (!targetsAreValid || !sculpture || !eyebrow || !supportingCopy || !primaryAction || !header) {
      abortIntro()
      return
    }

    const root = document.documentElement
    if (!root.classList.contains(PREPAINT_CLASS)) {
      abortIntro()
      return
    }

    const mobile = window.matchMedia(MOBILE_QUERY).matches
    const titleLineStartYPercent = mobile ? 17 : 22
    const titleStart = mobile ? 0.06 : 0.08
    const titleDuration = mobile ? 0.58 : 0.66
    const titleStagger = mobile ? 0.055 : 0.065

    standardTargets = [sculpture, eyebrow, supportingCopy, primaryAction, header]
    maskTargets = maskWrappers
    lineTargets = titleLines
    let inlineClaimApplied = false

    try {
      heroElement.dataset.heroIntro = 'running'

      context = gsap.context(() => {
        gsap.set(sculpture, {
          opacity: 0.18,
          y: mobile ? 18 : 24,
          scale: mobile ? 1.025 : 1.03,
          transformOrigin: '50% 72%',
          willChange: 'transform,opacity',
        })
        gsap.set(eyebrow, {
          opacity: 0,
          y: mobile ? 7 : 8,
          willChange: 'transform,opacity',
        })
        gsap.set(maskWrappers, {
          clipPath: MASK_CLOSED,
          willChange: 'clip-path',
        })
        gsap.set(titleLines, {
          x: 0,
          y: 0,
          xPercent: 0,
          yPercent: titleLineStartYPercent,
          rotation: 0,
          scale: 1,
          transformOrigin: '50% 100%',
          force3D: true,
          willChange: 'transform',
        })
        gsap.set([supportingCopy, primaryAction], {
          opacity: 0,
          y: mobile ? 8 : 10,
          willChange: 'transform,opacity',
        })
        gsap.set(header, {
          opacity: 0.35,
          y: -6,
          willChange: 'transform,opacity',
        })

        inlineClaimApplied = maskWrappers.every(
          target => Boolean((target as HTMLElement).style.clipPath),
        ) && titleLines.every(
          target => Boolean((target as HTMLElement).style.transform),
        )

        root.classList.add(RUNNING_CLASS)
        root.classList.remove(PREPAINT_CLASS)

        timeline = gsap.timeline({
          paused: true,
          defaults: { ease: 'power4.out' },
          onComplete: finalize,
        })

        timeline
          .to(sculpture, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: mobile ? 0.98 : 1.08,
          }, 0)
          .to(header, {
            opacity: 1,
            y: 0,
            duration: mobile ? 0.42 : 0.48,
          }, 0.02)
          .to(eyebrow, {
            opacity: 1,
            y: 0,
            duration: mobile ? 0.36 : 0.42,
          }, mobile ? 0.03 : 0.04)
          .to(maskWrappers, {
            clipPath: MASK_OPEN,
            duration: titleDuration,
            stagger: titleStagger,
          }, titleStart)
          .to(titleLines, {
            y: 0,
            yPercent: 0,
            duration: titleDuration,
            stagger: titleStagger,
          }, titleStart)
          .to(supportingCopy, {
            opacity: 1,
            y: 0,
            duration: mobile ? 0.36 : 0.42,
          }, mobile ? 0.5 : 0.58)
          .to(primaryAction, {
            opacity: 1,
            y: 0,
            duration: mobile ? 0.38 : 0.44,
          }, mobile ? 0.58 : 0.66)
      }, heroElement)

      if (!timeline || timeline.duration() <= 0 || !inlineClaimApplied) {
        abortIntro()
        return
      }

      reducedMotionQuery.addEventListener('change', handleReducedMotionChange)
      document.addEventListener('visibilitychange', handleVisibilityChange)
      timeline.play(0)
    } catch {
      abortIntro()
    }
  })

  onBeforeUnmount(() => {
    removeRuntimeListeners()
    timeline?.kill()
    context?.revert()
    document.documentElement.classList.remove(PREPAINT_CLASS, RUNNING_CLASS)
    clearAnimatedProperties()
    cancelSafetyRecovery()
  })
}
