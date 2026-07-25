import { gsap } from 'gsap'
import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue'

const DESKTOP_QUERY = '(min-width: 1025px)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const SCRUB_TRIGGER_ID = 'lumera-cinematic-hero-technology-transition'
const PRESENCE_TRIGGER_ID = 'lumera-cinematic-technology-presence'
const SCROLL_LENGTH = 1.8
const FRAME_RATE = 24
const FRAME_COUNT = 144
const LAST_FRAME = FRAME_COUNT - 1
const CINEMATIC_SOURCE = '/media/cinematic/hero-technology-transition-scrub.mp4'
const CINEMATIC_SOURCE_TYPE = 'video/mp4'
const PREPAINT_CLASS = 'cinematic-transition-prepaint'

const HERO_EXIT_START = 3.55 / 6
const HERO_EXIT_DURATION = 0.12
const TECHNOLOGY_TITLE_START = 4.35 / 6
const TECHNOLOGY_COPY_START = 4.9 / 6
const TECHNOLOGY_CAPABILITIES_START = 5.35 / 6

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

  const expectedSource = new URL(CINEMATIC_SOURCE, window.location.href).href
  if (video.src !== expectedSource && video.currentSrc !== expectedSource) {
    video.src = CINEMATIC_SOURCE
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
  let destroyed = false
  let removeAnchorListener = () => {}

  onMounted(async () => {
    if (!import.meta.client) return

    await nextTick()
    stageElement = stageRef.value
    videoElement = videoRef.value
    rootElement = stageElement?.closest<HTMLElement>('[data-hero-technology-sequence]') ?? null

    if (!stageElement || !videoElement || !rootElement) {
      releasePrepaint()
      return
    }

    let scrollTriggerModule: ScrollTriggerModule
    try {
      scrollTriggerModule = await import('gsap/ScrollTrigger')
    } catch {
      releasePrepaint()
      return
    }
    if (destroyed) {
      releasePrepaint()
      return
    }

    scrollTrigger = scrollTriggerModule.ScrollTrigger
    gsap.registerPlugin(scrollTrigger)

    const handleTechnologyAnchor = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (!target.closest<HTMLAnchorElement>('a[href="#technology"]')) return
      if (!window.matchMedia(DESKTOP_QUERY).matches) return
      if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return

      pendingTechnologyAnchor = true
      const activeTrigger = scrollTrigger?.getById(SCRUB_TRIGGER_ID)
      if (!activeTrigger) return

      cancelAnimationFrame(anchorAlignmentFrame)
      anchorAlignmentFrame = requestAnimationFrame(() => {
        pendingTechnologyAnchor = false
        window.scrollTo({ top: activeTrigger.end, behavior: 'auto' })
      })
    }
    document.addEventListener('click', handleTechnologyAnchor)
    removeAnchorListener = () => document.removeEventListener('click', handleTechnologyAnchor)

    if (window.location.hash === '#technology') pendingTechnologyAnchor = true

    matchMediaContext = gsap.matchMedia()
    matchMediaContext.add({
      desktop: DESKTOP_QUERY,
      reduce: REDUCED_MOTION_QUERY,
    }, (matchContext) => {
      if (!matchContext.conditions?.desktop || matchContext.conditions?.reduce) {
        releasePrepaint()
        return
      }
      if (!stageElement || !videoElement || !rootElement || !scrollTrigger) {
        releasePrepaint()
        return
      }

      const localStage = stageElement
      const localVideo = videoElement
      const localRoot = rootElement
      const heroElement = localRoot.querySelector<HTMLElement>('.luxury-hero')
      const heroContent = localRoot.querySelector<HTMLElement>('[data-hero-transition="content"]')
      const spacerElement = localRoot.querySelector<HTMLElement>('[data-hero-technology-spacer]')
      const technologySection = localRoot.querySelector<HTMLElement>('[data-technology-section]')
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
        && technologyContent
        && technologyCopy
        && humanCareSection
        && technologyTitleLines.length === 3
        && technologyCapabilities.length === 3
        && legacyVisualTargets.every(Boolean),
      )
      if (!targetsAreValid) {
        releasePrepaint()
        return
      }

      const localHero = heroElement!
      const localHeroContent = heroContent!
      const localSpacer = spacerElement!
      const localTechnologySection = technologySection!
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
      const videoFrameScheduler = localVideo as unknown as VideoFrameScheduler

      const animatedTechnologyTargets = [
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
          confirmPresentedFrame(Math.round(metadata.mediaTime * FRAME_RATE))
        })
      }
      const flushFrameRequest = () => {
        frameRequest = 0
        if (disposed || desiredFrame === requestedFrame) return

        requestedFrame = desiredFrame
        localVideo.pause()
        localVideo.currentTime = requestedFrame / FRAME_RATE
        requestPresentationConfirmation(requestedFrame)
      }
      function scheduleFrameRequest() {
        if (frameRequest || disposed) return
        frameRequest = requestAnimationFrame(flushFrameRequest)
      }
      const handleSeeked = () => {
        if (videoFrameScheduler.requestVideoFrameCallback) return
        confirmPresentedFrame(Math.round(localVideo.currentTime * FRAME_RATE))
      }
      localVideo.addEventListener('play', keepPaused)
      localVideo.addEventListener('seeked', handleSeeked)

      const getScrollDistance = () => localHero.offsetHeight * SCROLL_LENGTH
      const getSpacerHeight = () => getScrollDistance() - localHero.offsetHeight
      const applyLayoutCompensation = () => {
        gsap.set(localSpacer, { height: getSpacerHeight() })
      }
      const clearTechnologyPosition = () => {
        gsap.set(localTechnologyContent, {
          clearProps: 'position,inset,top,right,bottom,left,width,height,maxWidth,margin,zIndex,pointerEvents',
        })
        technologyContentLocked = false
      }
      const lockTechnologyContent = () => {
        if (technologyContentLocked) return

        clearTechnologyPosition()
        const sectionRect = localTechnologySection.getBoundingClientRect()
        const contentRect = localTechnologyContent.getBoundingClientRect()

        gsap.set(localTechnologyContent, {
          position: 'fixed',
          inset: 'auto',
          top: contentRect.top - sectionRect.top,
          left: contentRect.left,
          width: contentRect.width,
          height: contentRect.height,
          maxWidth: 'none',
          margin: 0,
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
        localRoot.removeAttribute('data-cinematic-transition')
        gsap.set(localLegacyVisualTargets, {
          clearProps: 'opacity,visibility,pointerEvents',
        })
        gsap.set(localSpacer, { clearProps: 'height' })
        gsap.set(localStage, { clearProps: 'opacity,visibility,willChange' })
        gsap.set(localHeroContent, { clearProps: 'opacity,transform,willChange' })
        gsap.set(animatedTechnologyTargets, {
          clearProps: 'opacity,transform,clipPath,willChange',
        })
        clearTechnologyPosition()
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
        clearWillChange()
        gsap.set(animatedTechnologyTargets, {
          clearProps: 'opacity,transform,clipPath,willChange',
        })
        clearTechnologyPosition()
      }
      const settleAtHero = () => {
        scrubTimeline?.progress(0)
        syncVideoToProgress(0)
        clearWillChange()
        clearTechnologyPosition()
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
      const cleanup = () => {
        disposed = true
        preparationController.abort()
        cancelAnimationFrame(pageShowFrame)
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
        pendingTechnologyAnchor = false
        clearCinematicState()
        releaseVideo()
      }

      let syncVideoToProgress = (_progress: number) => {}

      const initialize = async () => {
        try {
          const duration = await prepareVideo(localVideo, signal)
          if (disposed || destroyed || signal.aborted) return
          if (duration < LAST_FRAME / FRAME_RATE) {
            throw new Error('Cinematic scrub video does not contain the complete frame range.')
          }
          if (!document.documentElement.classList.contains(PREPAINT_CLASS)) {
            releaseVideo()
            return
          }

          desiredFrame = Math.round(localVideo.currentTime * FRAME_RATE)
          requestedFrame = desiredFrame
          syncVideoToProgress = (progress: number) => {
            const frame = Math.round(gsap.utils.clamp(0, 1, progress) * LAST_FRAME)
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
            gsap.set(localStage, { opacity: 1, visibility: 'visible' })
            releasePrepaint()
            applyLayoutCompensation()
            gsap.set(technologyTitleLines, {
              opacity: 0,
              yPercent: 22,
              clipPath: 'inset(100% 0% 0% 0%)',
            })
            gsap.set(localTechnologyCopy, { opacity: 0, y: 14 })
            gsap.set(technologyCapabilities, { opacity: 0, y: 14 })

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
                  syncVideoToProgress(self.progress)
                  if (self.progress > 0 && self.progress < 1) lockTechnologyContent()
                },
                onUpdate: self => syncVideoToProgress(self.progress),
                onEnter: () => {
                  lockTechnologyContent()
                  applyWillChange()
                },
                onEnterBack: () => {
                  gsap.set(localStage, { visibility: 'visible' })
                  lockTechnologyContent()
                  applyWillChange()
                },
                onLeave: settleAtTechnology,
                onLeaveBack: settleAtHero,
              },
            })

            scrubTimeline
              .to(localHeroContent, {
                opacity: 0,
                y: -32,
                duration: HERO_EXIT_DURATION,
                ease: 'power2.inOut',
              }, HERO_EXIT_START)
              .fromTo(technologyTitleLines, {
                opacity: 0,
                yPercent: 22,
                clipPath: 'inset(100% 0% 0% 0%)',
              }, {
                opacity: 1,
                yPercent: 0,
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.125,
                stagger: 0.018,
                ease: 'power3.out',
              }, TECHNOLOGY_TITLE_START)
              .fromTo(localTechnologyCopy, {
                opacity: 0,
                y: 14,
              }, {
                opacity: 1,
                y: 0,
                duration: 0.1,
                ease: 'power2.out',
              }, TECHNOLOGY_COPY_START)
              .fromTo(technologyCapabilities, {
                opacity: 0,
                y: 14,
              }, {
                opacity: 1,
                y: 0,
                duration: 0.075,
                stagger: 0.015,
                ease: 'power3.out',
              }, TECHNOLOGY_CAPABILITIES_START)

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
          syncVideoToProgress(activeTimeline.scrollTrigger?.progress ?? 0)

          if ((activeTimeline.scrollTrigger?.progress ?? 0) < 1) {
            lockTechnologyContent()
          } else {
            settleAtTechnology()
          }

          window.addEventListener('pageshow', handlePageShow, { passive: true })

          if (pendingTechnologyAnchor && activeTimeline.scrollTrigger) {
            cancelAnimationFrame(anchorAlignmentFrame)
            anchorAlignmentFrame = requestAnimationFrame(() => {
              if (!activeTimeline.scrollTrigger || disposed) return
              pendingTechnologyAnchor = false
              window.scrollTo({ top: activeTimeline.scrollTrigger.end, behavior: 'auto' })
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