import { gsap } from 'gsap'
import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue'

const DESKTOP_QUERY = '(min-width: 641px)'
const MOBILE_QUERY = '(max-width: 640px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const SCRUB_TRIGGER_ID = 'lumera-cinematic-hero-technology-transition'
const PRESENCE_TRIGGER_ID = 'lumera-cinematic-technology-presence'
const CINEMATIC_SOURCE_TYPE = 'video/mp4'
const PREPAINT_CLASS = 'cinematic-transition-prepaint'
const WIDE_STATE_ATTRIBUTE = 'data-cinematic-wide'
const WIDE_FALLBACK_EVENT = 'lumera:cinematic-wide-fallback'
const WIDE_CLAIM_EVENT = 'lumera:cinematic-wide-claim'
const MOBILE_STATE_ATTRIBUTE = 'data-cinematic-mobile'
const MOBILE_FALLBACK_EVENT = 'lumera:cinematic-mobile-fallback'
const MOBILE_CLAIM_EVENT = 'lumera:cinematic-mobile-claim'
const HERO_TRANSITION_REQUEST_EVENT = 'lumera:hero-transition-request'

type CinematicMode = 'desktop' | 'mobile'
type CinematicConfig = {
  mode: CinematicMode
  source: string
  frameRate: number
  frameCount: number
  scrollLength: number
  videoEndProgress: number
  heroExitStartFrame: number
  heroExitEndFrame: number
  technologyRevealStartFrame: number
  technologyCopyStartFrame: number
  technologyCapabilitiesStartFrame: number
  technologyRevealEndFrame: number
  technologyTitleDurationFrames: number
  technologyCopyDurationFrames: number
  technologyCapabilityDurationFrames: number
}

const DESKTOP_CONFIG: CinematicConfig = {
  mode: 'desktop',
  source: '/media/cinematic/hero-technology-transition-scrub.mp4',
  frameRate: 24,
  frameCount: 144,
  scrollLength: 1.8,
  videoEndProgress: 1,
  heroExitStartFrame: 36,
  heroExitEndFrame: 45,
  technologyRevealStartFrame: 121,
  technologyCopyStartFrame: 126,
  technologyCapabilitiesStartFrame: 131,
  technologyRevealEndFrame: 140,
  technologyTitleDurationFrames: 11,
  technologyCopyDurationFrames: 9,
  technologyCapabilityDurationFrames: 7,
}

const MOBILE_CONFIG: CinematicConfig = {
  mode: 'mobile',
  source: '/media/cinematic/hero-technology-transition-mobile-scrub.mp4',
  frameRate: 24,
  frameCount: 167,
  scrollLength: 2.7,
  videoEndProgress: 0.82,
  heroExitStartFrame: 42,
  heroExitEndFrame: 52,
  technologyRevealStartFrame: 144,
  technologyCopyStartFrame: 156,
  technologyCapabilitiesStartFrame: 166,
  technologyRevealEndFrame: 166,
  technologyTitleDurationFrames: 20,
  technologyCopyDurationFrames: 17,
  technologyCapabilityDurationFrames: 15,
}

const MOBILE_TECHNOLOGY_ANCHOR_PROGRESS = 0.97
const MOBILE_TECHNOLOGY_TIMING = {
  copyStart: 0.77,
  capabilitiesStart: 0.825,
  revealEnd: 0.94,
  titleDuration: 0.1,
  titleStagger: 0.015,
  copyDuration: 0.085,
  capabilityDuration: 0.075,
  capabilityStagger: 0.018,
} as const

type ScrollTriggerModule = typeof import('gsap/ScrollTrigger')
type ScrollTriggerPlugin = ScrollTriggerModule['ScrollTrigger']
type ScrollTriggerInstance = ReturnType<ScrollTriggerPlugin['create']>
type VideoFrameScheduler = {
  requestVideoFrameCallback?: (
    callback: (now: number, metadata: { mediaTime: number }) => void,
  ) => number
  cancelVideoFrameCallback?: (handle: number) => void
}
type CinematicRecoveryWindow = Window & {
  __lumeraCinematicTransitionRecovery?: {
    cancel?: () => void
    recover?: () => void
  }
}

const releasePrepaint = () => {
  document.documentElement.classList.remove(PREPAINT_CLASS)
  const recoveryWindow = window as CinematicRecoveryWindow
  recoveryWindow.__lumeraCinematicTransitionRecovery?.cancel?.()
  delete recoveryWindow.__lumeraCinematicTransitionRecovery
}

const activateMobileFallback = () => {
  document.documentElement.setAttribute(MOBILE_STATE_ATTRIBUTE, 'fallback')
  releasePrepaint()
  document.dispatchEvent(new CustomEvent(MOBILE_FALLBACK_EVENT))
}

const activateWideFallback = () => {
  document.documentElement.setAttribute(WIDE_STATE_ATTRIBUTE, 'fallback')
  releasePrepaint()
  document.dispatchEvent(new CustomEvent(WIDE_FALLBACK_EVENT))
}

const waitForEvent = (
  target: HTMLVideoElement,
  eventName: 'loadedmetadata' | 'loadeddata' | 'canplay' | 'seeked',
  signal: AbortSignal,
) => new Promise<void>((resolve, reject) => {
  if (signal.aborted) {
    reject(signal.reason)
    return
  }

  const cleanup = () => {
    target.removeEventListener(eventName, handleReady)
    target.removeEventListener('error', handleError)
    signal.removeEventListener('abort', handleAbort)
  }
  const handleReady = () => {
    cleanup()
    resolve()
  }
  const handleError = () => {
    cleanup()
    reject(target.error ?? new Error('Cinematic video failed to load.'))
  }
  const handleAbort = () => {
    cleanup()
    reject(signal.reason)
  }

  target.addEventListener(eventName, handleReady, { once: true })
  target.addEventListener('error', handleError, { once: true })
  signal.addEventListener('abort', handleAbort, { once: true })
})

const prepareVideo = async (
  video: HTMLVideoElement,
  source: string,
  signal: AbortSignal,
) => {
  video.pause()
  video.defaultMuted = true
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'

  if (!video.canPlayType(CINEMATIC_SOURCE_TYPE)) {
    throw new Error('Selected cinematic video source is not supported by this browser.')
  }

  const expectedSource = new URL(source, window.location.href).href
  if (video.src !== expectedSource && video.currentSrc !== expectedSource) {
    video.src = source
    video.load()
  } else if (video.networkState === HTMLMediaElement.NETWORK_EMPTY) {
    video.load()
  }

  if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
    await waitForEvent(video, 'loadedmetadata', signal)
  }
  if (!Number.isFinite(video.duration) || video.duration <= 0) {
    throw new Error('Cinematic video duration is unavailable.')
  }
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    await waitForEvent(video, 'loadeddata', signal)
  }
  video.pause()

  return video.duration
}

export function useCinematicHeroTechnologyTransition(
  stageRef: Ref<HTMLElement | null>,
  videoRef: Ref<HTMLVideoElement | null>,
) {
  let stageElement: HTMLElement | null = null
  let videoElement: HTMLVideoElement | null = null
  let rootElement: HTMLElement | null = null
  let scrollTrigger: ScrollTriggerPlugin | undefined
  let matchMediaContext: gsap.MatchMedia | undefined
  let anchorAlignmentFrame = 0
  let pendingTechnologyAnchor = false
  let initialViewportWasWide = false
  let initialViewportWasMobile = false
  let wideInitializedOnce = false
  let mobileInitializedOnce = false
  let destroyed = false
  let removeAnchorListener = () => {}

  onMounted(async () => {
    if (!import.meta.client) return

    initialViewportWasWide = window.matchMedia(DESKTOP_QUERY).matches
    initialViewportWasMobile = window.matchMedia(MOBILE_QUERY).matches
    if (initialViewportWasWide) {
      document.documentElement.setAttribute(
        WIDE_STATE_ATTRIBUTE,
        window.matchMedia(REDUCED_MOTION_QUERY).matches ? 'fallback' : 'available',
      )
    }
    if (initialViewportWasMobile) {
      document.documentElement.setAttribute(
        MOBILE_STATE_ATTRIBUTE,
        window.matchMedia(REDUCED_MOTION_QUERY).matches ? 'fallback' : 'available',
      )
    }
    const releaseInitialization = () => {
      if (
        window.matchMedia(MOBILE_QUERY).matches
        && !window.matchMedia(REDUCED_MOTION_QUERY).matches
      ) {
        activateMobileFallback()
      } else if (
        window.matchMedia(DESKTOP_QUERY).matches
        && !window.matchMedia(REDUCED_MOTION_QUERY).matches
      ) {
        activateWideFallback()
      } else {
        releasePrepaint()
      }
    }

    await nextTick()
    stageElement = stageRef.value
    videoElement = videoRef.value
    rootElement = stageElement?.closest<HTMLElement>('[data-hero-technology-sequence]') ?? null

    if (!stageElement || !videoElement || !rootElement) {
      releaseInitialization()
      return
    }

    let scrollTriggerModule: ScrollTriggerModule
    try {
      scrollTriggerModule = await import('gsap/ScrollTrigger')
    } catch {
      releaseInitialization()
      return
    }
    if (destroyed) {
      releaseInitialization()
      return
    }

    scrollTrigger = scrollTriggerModule.ScrollTrigger
    gsap.registerPlugin(scrollTrigger)

    const handleTechnologyAnchor = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (!target.closest<HTMLAnchorElement>('a[href="#technology"]')) return
      const cinematicViewport = window.matchMedia(DESKTOP_QUERY).matches
        || window.matchMedia(MOBILE_QUERY).matches
      if (!cinematicViewport) return
      if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return

      pendingTechnologyAnchor = true
      const activeTrigger = scrollTrigger?.getById(SCRUB_TRIGGER_ID)
      if (!activeTrigger) return

      cancelAnimationFrame(anchorAlignmentFrame)
      anchorAlignmentFrame = requestAnimationFrame(() => {
        pendingTechnologyAnchor = false
        const anchorProgress = window.matchMedia(MOBILE_QUERY).matches
          ? MOBILE_TECHNOLOGY_ANCHOR_PROGRESS
          : 1
        window.scrollTo({
          top: activeTrigger.start + (activeTrigger.end - activeTrigger.start) * anchorProgress,
          behavior: 'auto',
        })
      })
    }
    document.addEventListener('click', handleTechnologyAnchor)
    removeAnchorListener = () => document.removeEventListener('click', handleTechnologyAnchor)

    if (window.location.hash === '#technology') pendingTechnologyAnchor = true

    matchMediaContext = gsap.matchMedia()
    matchMediaContext.add({
      desktop: DESKTOP_QUERY,
      mobile: MOBILE_QUERY,
      reduce: REDUCED_MOTION_QUERY,
    }, (matchContext) => {
      const desktop = Boolean(matchContext.conditions?.desktop)
      const mobile = Boolean(matchContext.conditions?.mobile)
      if (matchContext.conditions?.reduce || (!desktop && !mobile)) {
        if (desktop) document.documentElement.setAttribute(WIDE_STATE_ATTRIBUTE, 'fallback')
        if (mobile) document.documentElement.setAttribute(MOBILE_STATE_ATTRIBUTE, 'fallback')
        releasePrepaint()
        return
      }
      if (desktop) {
        document.documentElement.setAttribute(WIDE_STATE_ATTRIBUTE, 'available')
        document.dispatchEvent(new CustomEvent(WIDE_CLAIM_EVENT))
      }
      if (mobile) {
        document.documentElement.setAttribute(MOBILE_STATE_ATTRIBUTE, 'available')
        document.dispatchEvent(new CustomEvent(MOBILE_CLAIM_EVENT))
      }
      if (!stageElement || !videoElement || !rootElement || !scrollTrigger) {
        if (mobile) activateMobileFallback()
        else activateWideFallback()
        return
      }

      const config = desktop ? DESKTOP_CONFIG : MOBILE_CONFIG
      const lastFrame = config.frameCount - 1
      const progressForVideoFrame = (frame: number) => (
        config.videoEndProgress * frame / lastFrame
      )
      const framesToVideoProgress = (frameCount: number) => (
        config.videoEndProgress * frameCount / lastFrame
      )
      const heroExitStart = progressForVideoFrame(config.heroExitStartFrame)
      const heroExitEnd = progressForVideoFrame(config.heroExitEndFrame)
      const heroExitDuration = heroExitEnd - heroExitStart
      const technologyTitleStart = progressForVideoFrame(config.technologyRevealStartFrame)
      const technologyTitleDuration = mobile
        ? MOBILE_TECHNOLOGY_TIMING.titleDuration
        : framesToVideoProgress(config.technologyTitleDurationFrames)
      const technologyTitleStagger = mobile
        ? MOBILE_TECHNOLOGY_TIMING.titleStagger
        : framesToVideoProgress(1)
      const technologyCopyStart = mobile
        ? MOBILE_TECHNOLOGY_TIMING.copyStart
        : progressForVideoFrame(config.technologyCopyStartFrame)
      const technologyCopyDuration = mobile
        ? MOBILE_TECHNOLOGY_TIMING.copyDuration
        : framesToVideoProgress(config.technologyCopyDurationFrames)
      const technologyCapabilitiesStart = mobile
        ? MOBILE_TECHNOLOGY_TIMING.capabilitiesStart
        : progressForVideoFrame(config.technologyCapabilitiesStartFrame)
      const technologyCapabilityDuration = mobile
        ? MOBILE_TECHNOLOGY_TIMING.capabilityDuration
        : framesToVideoProgress(config.technologyCapabilityDurationFrames)
      const technologyCapabilityStagger = mobile
        ? MOBILE_TECHNOLOGY_TIMING.capabilityStagger
        : framesToVideoProgress(1)
      const technologyRevealEnd = mobile
        ? MOBILE_TECHNOLOGY_TIMING.revealEnd
        : progressForVideoFrame(config.technologyRevealEndFrame)

      const localStage = stageElement
      const localVideo = videoElement
      const localRoot = rootElement
      const heroElement = localRoot.querySelector<HTMLElement>('.luxury-hero')
      const heroContent = localRoot.querySelector<HTMLElement>('[data-hero-transition="content"]')
      const spacerElement = localRoot.querySelector<HTMLElement>('[data-hero-technology-spacer]')
      const technologySection = localRoot.querySelector<HTMLElement>('[data-technology-section]')
      const technologyStage = localRoot.querySelector<HTMLElement>('[data-technology-stage]')
      const technologyContent = localRoot.querySelector<HTMLElement>('[data-technology-content]')
      const technologyTitleLines = Array.from(
        localRoot.querySelectorAll<HTMLElement>('[data-technology-introduction] h2 span'),
      )
      const technologyCopy = localRoot.querySelector<HTMLElement>(
        '[data-technology-introduction] > p',
      )
      const technologyCapabilities = Array.from(
        localRoot.querySelectorAll<HTMLElement>('[data-technology-capabilities] .technology-capability'),
      )
      const humanCareSection = localRoot.querySelector<HTMLElement>('[data-human-care-section]')
      const legacyVisualTargets = [
        localRoot.querySelector<HTMLElement>('.luxury-hero__atmosphere'),
        localRoot.querySelector<HTMLElement>('[data-hero-transition="atmosphere"]'),
        localRoot.querySelector<HTMLElement>('[data-hero-motion="sculpture"]'),
        localRoot.querySelector<HTMLElement>('[data-hero-transition="bridge"]'),
        localRoot.querySelector<HTMLElement>('[data-technology-background]'),
        localRoot.querySelector<HTMLElement>('[data-technology-art]'),
      ]

      const targetsAreValid = Boolean(
        heroElement
        && heroContent
        && spacerElement
        && technologySection
        && technologyStage
        && technologyContent
        && technologyCopy
        && humanCareSection
        && technologyTitleLines.length === 3
        && technologyCapabilities.length === 3
        && legacyVisualTargets.every(Boolean),
      )
      if (!targetsAreValid) {
        if (mobile) activateMobileFallback()
        else activateWideFallback()
        return
      }

      const localHero = heroElement!
      const localHeroContent = heroContent!
      const localSpacer = spacerElement!
      const localTechnologySection = technologySection!
      const localTechnologyStage = technologyStage!
      const localTechnologyContent = technologyContent!
      const localTechnologyCopy = technologyCopy!
      const localHumanCareSection = humanCareSection!
      const localLegacyVisualTargets = legacyVisualTargets as HTMLElement[]
      const preparationController = new AbortController()
      const signal = preparationController.signal
      let disposed = false
      let gsapContext: gsap.Context | undefined
      let scrubTimeline: gsap.core.Timeline | undefined
      let presenceTrigger: ScrollTriggerInstance | undefined
      let pageShowFrame = 0
      let frameRequest = 0
      let presentationCallback = 0
      let desiredFrame = 0
      let requestedFrame = 0
      let technologyContentLocked = false
      let heroForegroundInteractive = true
      let technologyForegroundInteractive = true
      let mobileScenePhase: 'transition' | 'technology' | undefined
      let introHandoffRequested = false
      let stableViewportHeight = Math.round(window.visualViewport?.height ?? window.innerHeight)
      let stableViewportWidth = window.innerWidth
      let resizeFrame = 0
      let resizeSettleFrame = 0
      const videoFrameScheduler = localVideo as unknown as VideoFrameScheduler

      const animatedTechnologyTargets = [
        localTechnologyContent,
        ...technologyTitleLines,
        localTechnologyCopy,
        ...technologyCapabilities,
      ]
      const keepPaused = () => localVideo.pause()
      const cancelPresentationCallback = () => {
        if (presentationCallback && videoFrameScheduler.cancelVideoFrameCallback) {
          videoFrameScheduler.cancelVideoFrameCallback(presentationCallback)
        }
        presentationCallback = 0
      }
      const confirmPresentedFrame = (frame: number) => {
        if (frame !== requestedFrame) return
        if (desiredFrame !== frame) scheduleFrameRequest()
      }
      const requestPresentationConfirmation = (frame: number) => {
        cancelPresentationCallback()
        if (!videoFrameScheduler.requestVideoFrameCallback) return

        presentationCallback = videoFrameScheduler.requestVideoFrameCallback((_now, metadata) => {
          presentationCallback = 0
          confirmPresentedFrame(Math.round(metadata.mediaTime * config.frameRate))
        })
      }
      const flushFrameRequest = () => {
        frameRequest = 0
        if (disposed || desiredFrame === requestedFrame) return

        requestedFrame = desiredFrame
        localVideo.pause()
        localVideo.currentTime = requestedFrame / config.frameRate
        requestPresentationConfirmation(requestedFrame)
      }
      function scheduleFrameRequest() {
        if (frameRequest || disposed) return
        frameRequest = requestAnimationFrame(flushFrameRequest)
      }
      const handleSeeked = () => {
        if (videoFrameScheduler.requestVideoFrameCallback) return
        confirmPresentedFrame(Math.round(localVideo.currentTime * config.frameRate))
      }
      localVideo.addEventListener('play', keepPaused)
      localVideo.addEventListener('seeked', handleSeeked)

      const getScrollDistance = () => (
        mobile
          ? stableViewportHeight * config.scrollLength
          : localHero.offsetHeight * config.scrollLength
      )
      const hasReachedSceneHandoff = (progress: number) => (
        progress >= (
          mobile
            ? 1 - 1 / Math.max(1, getScrollDistance())
            : 1
        )
      )
      const getSpacerHeight = () => Math.max(
        0,
        getScrollDistance() - localHero.offsetHeight,
      )
      const clearTechnologySceneReservation = () => {
        if (mobile) return
        gsap.set(localTechnologySection, { clearProps: 'minHeight' })
      }
      const reserveTechnologySceneHeight = () => {
        if (mobile) return

        clearTechnologySceneReservation()
        const finalFlowHeight = Math.ceil(localTechnologySection.getBoundingClientRect().height)
        if (finalFlowHeight > 0) {
          gsap.set(localTechnologySection, { minHeight: finalFlowHeight })
        }
      }
      const applyLayoutCompensation = () => {
        reserveTechnologySceneHeight()
        gsap.set(localSpacer, { height: getSpacerHeight() })
      }
      const setMobileScenePhase = (phase: 'transition' | 'technology') => {
        if (!mobile || mobileScenePhase === phase) return

        mobileScenePhase = phase
        localRoot.dataset.cinematicPhase = phase
        if (phase === 'transition') {
          gsap.set(localHumanCareSection, {
            visibility: 'hidden',
            pointerEvents: 'none',
          })
        } else {
          gsap.set(localHumanCareSection, {
            clearProps: 'visibility,pointerEvents',
          })
        }
      }
      const clearTechnologyPosition = () => {
        gsap.set(localTechnologyStage, {
          clearProps: 'position,inset,top,right,bottom,left,width,height,zIndex,pointerEvents',
        })
        gsap.set(localTechnologyContent, {
          clearProps: 'position,inset,top,right,bottom,left,width,height,maxWidth,margin,zIndex,pointerEvents',
        })
        technologyContentLocked = false
      }
      const setHeroForegroundInteractive = (interactive: boolean) => {
        if (heroForegroundInteractive === interactive) return

        heroForegroundInteractive = interactive
        localHeroContent.inert = !interactive
        if (interactive) {
          localHeroContent.removeAttribute('aria-hidden')
          localHeroContent.style.removeProperty('pointer-events')
        } else {
          localHeroContent.setAttribute('aria-hidden', 'true')
          localHeroContent.style.pointerEvents = 'none'
        }
      }
      const setTechnologyForegroundInteractive = (interactive: boolean) => {
        if (technologyForegroundInteractive === interactive) return

        technologyForegroundInteractive = interactive
        localTechnologyContent.inert = !interactive
        if (interactive) {
          localTechnologyContent.removeAttribute('aria-hidden')
        } else {
          localTechnologyContent.setAttribute('aria-hidden', 'true')
        }
      }
      const requestMobileIntroHandoff = (progress: number) => {
        if (
          !mobile
          || introHandoffRequested
          || progress <= 0
          || localHero.dataset.heroIntro === 'complete'
        ) return

        introHandoffRequested = true
        localHero.dispatchEvent(new CustomEvent(HERO_TRANSITION_REQUEST_EVENT))
      }
      const syncForegroundInteractivity = (progress: number) => {
        const normalizedProgress = gsap.utils.clamp(0, 1, progress)
        setHeroForegroundInteractive(normalizedProgress < heroExitEnd)
        setTechnologyForegroundInteractive(normalizedProgress >= technologyRevealEnd)
      }
      const technologyForegroundEase = gsap.parseEase('power1.out')
      const syncTechnologyForegroundOpacity = (progress: number) => {
        const normalizedProgress = gsap.utils.clamp(0, 1, progress)
        const revealProgress = gsap.utils.clamp(
          0,
          1,
          (normalizedProgress - technologyTitleStart)
          / (technologyRevealEnd - technologyTitleStart),
        )
        gsap.set(localTechnologyContent, {
          opacity: technologyForegroundEase(revealProgress),
        })
      }
      const restoreForegroundInteractivity = () => {
        heroForegroundInteractive = true
        technologyForegroundInteractive = true
        localHeroContent.inert = false
        localTechnologyContent.inert = false
        localHeroContent.removeAttribute('aria-hidden')
        localTechnologyContent.removeAttribute('aria-hidden')
        localHeroContent.style.removeProperty('pointer-events')
      }
      const lockTechnologyContent = () => {
        if (technologyContentLocked) return

        clearTechnologyPosition()
        reserveTechnologySceneHeight()
        gsap.set(localTechnologyStage, {
          position: 'fixed',
          inset: 0,
          width: '100%',
          zIndex: 2,
          pointerEvents: 'none',
        })
        technologyContentLocked = true
      }
      const applyWillChange = () => {
        gsap.set([localHeroContent, ...animatedTechnologyTargets], {
          willChange: 'transform,opacity,clip-path',
        })
      }
      const clearWillChange = () => {
        gsap.set([localHeroContent, ...animatedTechnologyTargets], {
          clearProps: 'willChange',
        })
      }
      const clearCinematicState = () => {
        releasePrepaint()
        mobileScenePhase = undefined
        localRoot.removeAttribute('data-cinematic-transition')
        localRoot.removeAttribute('data-cinematic-mode')
        localRoot.removeAttribute('data-cinematic-phase')
        if (
          config.mode === 'desktop'
          && document.documentElement.getAttribute(WIDE_STATE_ATTRIBUTE) !== 'fallback'
        ) {
          document.documentElement.setAttribute(WIDE_STATE_ATTRIBUTE, 'available')
        }
        if (
          config.mode === 'mobile'
          && document.documentElement.getAttribute(MOBILE_STATE_ATTRIBUTE) !== 'fallback'
        ) {
          document.documentElement.setAttribute(MOBILE_STATE_ATTRIBUTE, 'available')
        }
        gsap.set(localHumanCareSection, {
          clearProps: 'visibility,pointerEvents',
        })
        gsap.set(localLegacyVisualTargets, {
          clearProps: 'opacity,visibility,pointerEvents',
        })
        gsap.set(localSpacer, { clearProps: 'height' })
        gsap.set(localStage, { clearProps: 'opacity,visibility,willChange' })
        gsap.set(localHeroContent, {
          clearProps: 'opacity,transform,willChange,pointerEvents',
        })
        gsap.set(animatedTechnologyTargets, {
          clearProps: 'opacity,transform,clipPath,willChange',
        })
        restoreForegroundInteractivity()
        clearTechnologyPosition()
        clearTechnologySceneReservation()
      }
      const releaseVideo = () => {
        localVideo.pause()
        localVideo.removeAttribute('src')
        localVideo.preload = 'none'
        localVideo.load()
      }
      const settleAtTechnology = () => {
        scrubTimeline?.progress(1)
        syncVideoToProgress(1)
        syncForegroundInteractivity(1)
        syncTechnologyForegroundOpacity(1)
        clearWillChange()
        gsap.set(animatedTechnologyTargets, {
          clearProps: 'opacity,transform,clipPath,willChange',
        })
        clearTechnologyPosition()
        clearTechnologySceneReservation()
        setMobileScenePhase('technology')
      }
      const settleAtHero = () => {
        scrubTimeline?.progress(0)
        syncVideoToProgress(0)
        syncForegroundInteractivity(0)
        syncTechnologyForegroundOpacity(0)
        clearWillChange()
        clearTechnologyPosition()
        clearTechnologySceneReservation()
        setMobileScenePhase('transition')
      }
      const syncMobileSceneHandoff = (progress: number) => {
        if (!mobile) return

        if (hasReachedSceneHandoff(progress)) {
          clearWillChange()
          clearTechnologyPosition()
          setMobileScenePhase('technology')
        } else {
          setMobileScenePhase('transition')
          if (progress > 0) lockTechnologyContent()
        }
      }
      const handlePageShow = (event: PageTransitionEvent) => {
        if (!event.persisted) return
        cancelAnimationFrame(pageShowFrame)
        pageShowFrame = requestAnimationFrame(() => {
          pageShowFrame = 0
          if (disposed) return
          scrollTrigger?.refresh()
        })
      }
      const handleViewportResize = () => {
        if (!mobile || disposed) return
        const widthChanged = Math.abs(window.innerWidth - stableViewportWidth) >= 2
        if (!widthChanged) return

        cancelAnimationFrame(resizeFrame)
        cancelAnimationFrame(resizeSettleFrame)
        resizeFrame = requestAnimationFrame(() => {
          resizeFrame = 0
          resizeSettleFrame = requestAnimationFrame(() => {
            resizeSettleFrame = 0
            if (disposed) return
            stableViewportWidth = window.innerWidth
            stableViewportHeight = Math.round(window.visualViewport?.height ?? window.innerHeight)
            scrollTrigger?.refresh()
          })
        })
      }
      const cleanup = () => {
        disposed = true
        preparationController.abort()
        cancelAnimationFrame(pageShowFrame)
        cancelAnimationFrame(resizeFrame)
        cancelAnimationFrame(resizeSettleFrame)
        cancelAnimationFrame(anchorAlignmentFrame)
        cancelAnimationFrame(frameRequest)
        cancelPresentationCallback()
        scrubTimeline?.scrollTrigger?.kill(true)
        scrubTimeline?.kill()
        presenceTrigger?.kill(true)
        gsapContext?.revert()
        localVideo.removeEventListener('play', keepPaused)
        localVideo.removeEventListener('seeked', handleSeeked)
        window.removeEventListener('pageshow', handlePageShow)
        window.removeEventListener('resize', handleViewportResize)
        pendingTechnologyAnchor = false
        clearCinematicState()
        releaseVideo()
      }

      let syncVideoToProgress = (_progress: number) => {}

      const initialize = async () => {
        try {
          const duration = await prepareVideo(localVideo, config.source, signal)
          if (disposed || destroyed || signal.aborted) return
          if (duration < lastFrame / config.frameRate) {
            throw new Error('Cinematic scrub video does not contain the complete frame range.')
          }
          const canClaimWithoutPrepaint = mobile
            ? mobileInitializedOnce || !initialViewportWasMobile
            : wideInitializedOnce || !initialViewportWasWide
          if (
            !document.documentElement.classList.contains(PREPAINT_CLASS)
            && !canClaimWithoutPrepaint
          ) {
            releaseVideo()
            if (mobile) activateMobileFallback()
            else activateWideFallback()
            return
          }

          desiredFrame = Math.round(localVideo.currentTime * config.frameRate)
          requestedFrame = desiredFrame
          syncVideoToProgress = (progress: number) => {
            const videoProgress = gsap.utils.clamp(
              0,
              1,
              progress / config.videoEndProgress,
            )
            const frame = Math.round(videoProgress * lastFrame)
            if (frame === desiredFrame && frame === requestedFrame) return

            desiredFrame = frame
            scheduleFrameRequest()
          }

          gsapContext = gsap.context(() => {
            gsap.set(localLegacyVisualTargets, {
              opacity: 0,
              visibility: 'hidden',
              pointerEvents: 'none',
            })
            localRoot.dataset.cinematicTransition = 'active'
            localRoot.dataset.cinematicMode = config.mode
            if (desktop) {
              wideInitializedOnce = true
              document.documentElement.setAttribute(WIDE_STATE_ATTRIBUTE, 'active')
            }
            if (mobile) {
              mobileInitializedOnce = true
              document.documentElement.setAttribute(MOBILE_STATE_ATTRIBUTE, 'active')
            }
            gsap.set(localStage, { opacity: 1, visibility: 'visible' })
            setMobileScenePhase('transition')
            releasePrepaint()
            applyLayoutCompensation()
            gsap.set(localTechnologyContent, { opacity: 0 })
            gsap.set(technologyTitleLines, {
              yPercent: 22,
              clipPath: 'inset(100% 0% 0% 0%)',
            })
            gsap.set(localTechnologyCopy, { opacity: 0, y: 14 })
            gsap.set(technologyCapabilities, { opacity: 0, y: 14 })
            syncForegroundInteractivity(0)

            scrubTimeline = gsap.timeline({
              defaults: { ease: 'none' },
              scrollTrigger: {
                id: SCRUB_TRIGGER_ID,
                trigger: localHero,
                start: 'top top',
                end: () => `+=${getScrollDistance()}`,
                pin: localHero,
                pinSpacing: false,
                scrub: true,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onRefreshInit: () => {
                  clearTechnologyPosition()
                  applyLayoutCompensation()
                },
                onRefresh: self => {
                  requestMobileIntroHandoff(self.progress)
                  syncVideoToProgress(self.progress)
                  syncForegroundInteractivity(self.progress)
                  syncTechnologyForegroundOpacity(self.progress)
                  syncMobileSceneHandoff(self.progress)
                  if (self.progress > 0 && !hasReachedSceneHandoff(self.progress)) lockTechnologyContent()
                },
                onUpdate: self => {
                  requestMobileIntroHandoff(self.progress)
                  syncVideoToProgress(self.progress)
                  syncForegroundInteractivity(self.progress)
                  syncTechnologyForegroundOpacity(self.progress)
                  syncMobileSceneHandoff(self.progress)
                },
                onEnter: () => {
                  setMobileScenePhase('transition')
                  lockTechnologyContent()
                  applyWillChange()
                },
                onEnterBack: () => {
                  setMobileScenePhase('transition')
                  gsap.set(localStage, { visibility: 'visible' })
                  lockTechnologyContent()
                  applyWillChange()
                },
                onLeave: settleAtTechnology,
                onLeaveBack: settleAtHero,
              },
            })

            const choreographyClock = { progress: 0 }
            scrubTimeline
              .to(choreographyClock, {
                progress: 1,
                duration: 1,
                ease: 'none',
              }, 0)
              .to(localHeroContent, {
                opacity: 0,
                y: -18,
                duration: heroExitDuration,
                ease: 'power2.inOut',
              }, heroExitStart)

              .fromTo(technologyTitleLines, {
                yPercent: 22,
                clipPath: 'inset(100% 0% 0% 0%)',
              }, {
                yPercent: 0,
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: technologyTitleDuration,
                stagger: technologyTitleStagger,
                ease: 'power3.out',
              }, technologyTitleStart)
              .fromTo(localTechnologyCopy, {
                opacity: 0,
                y: 14,
              }, {
                opacity: 1,
                y: 0,
                duration: technologyCopyDuration,
                ease: 'power2.out',
              }, technologyCopyStart)
              .fromTo(technologyCapabilities, {
                opacity: 0,
                y: 14,
              }, {
                opacity: 1,
                y: 0,
                duration: technologyCapabilityDuration,
                stagger: technologyCapabilityStagger,
                ease: 'power3.out',
              }, technologyCapabilitiesStart)

            presenceTrigger = scrollTrigger!.create({
              id: PRESENCE_TRIGGER_ID,
              trigger: localHumanCareSection,
              start: 'top top',
              end: '+=1',
              onEnter: () => gsap.set(localStage, { visibility: 'hidden' }),
              onLeaveBack: () => gsap.set(localStage, { visibility: 'visible' }),
              onRefresh: self => {
                gsap.set(localStage, {
                  visibility: self.progress > 0 ? 'hidden' : 'visible',
                })
              },
            })
          }, localRoot)

          const activeTimeline = scrubTimeline
          if (!activeTimeline) throw new Error('Cinematic scrub timeline was not created.')

          activeTimeline.scrollTrigger?.refresh()
          presenceTrigger?.refresh()
          const initialProgress = activeTimeline.scrollTrigger?.progress ?? 0
          requestMobileIntroHandoff(initialProgress)
          syncVideoToProgress(initialProgress)
          syncForegroundInteractivity(initialProgress)
          syncTechnologyForegroundOpacity(initialProgress)
          syncMobileSceneHandoff(initialProgress)

          if (!hasReachedSceneHandoff(initialProgress)) {
            lockTechnologyContent()
          } else {
            settleAtTechnology()
          }

          window.addEventListener('pageshow', handlePageShow, { passive: true })
          if (mobile) window.addEventListener('resize', handleViewportResize, { passive: true })

          if (pendingTechnologyAnchor && activeTimeline.scrollTrigger) {
            cancelAnimationFrame(anchorAlignmentFrame)
            anchorAlignmentFrame = requestAnimationFrame(() => {
              if (!activeTimeline.scrollTrigger || disposed) return
              pendingTechnologyAnchor = false
              const anchorProgress = mobile ? MOBILE_TECHNOLOGY_ANCHOR_PROGRESS : 1
              window.scrollTo({
                top: activeTimeline.scrollTrigger.start
                  + (activeTimeline.scrollTrigger.end - activeTimeline.scrollTrigger.start) * anchorProgress,
                behavior: 'auto',
              })
            })
          }
        } catch {
          if (disposed) return
          pendingTechnologyAnchor = false
          scrubTimeline?.scrollTrigger?.kill(true)
          scrubTimeline?.kill()
          presenceTrigger?.kill(true)
          gsapContext?.revert()
          clearCinematicState()
          releaseVideo()
          if (mobile) activateMobileFallback()
          else activateWideFallback()
        }
      }

      void initialize()
      return cleanup
    })
  })

  onBeforeUnmount(() => {
    destroyed = true
    pendingTechnologyAnchor = false
    cancelAnimationFrame(anchorAlignmentFrame)
    removeAnchorListener()
    matchMediaContext?.revert()
    scrollTrigger?.getById(SCRUB_TRIGGER_ID)?.kill(true)
    scrollTrigger?.getById(PRESENCE_TRIGGER_ID)?.kill(true)
  })
}