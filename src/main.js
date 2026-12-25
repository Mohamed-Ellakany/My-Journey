import './style.css';
import gsap from 'gsap';
import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { AssetLoader } from './core/AssetLoader.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { JourneyScene } from './scenes/JourneyScene.js';
import { LoadingScreen } from './ui/LoadingScreen.js';
import { TopHud } from './ui/TopHud.js';
import { HeroOverlay } from './ui/HeroOverlay.js';
import { StationPopup } from './ui/StationPopup.js';
import { JourneyProgress } from './ui/JourneyProgress.js';
import { DetailModals } from './ui/DetailModals.js';
import { VirtualJoystick } from './ui/VirtualJoystick.js';
import { FocusCodingOverlay } from './ui/FocusCodingOverlay.js';
import { QuickView } from './ui/QuickView.js';
import { MobileNav } from './ui/MobileNav.js';
import { OnboardingHints } from './ui/OnboardingHints.js';
import {
  applyDocumentLang,
  applyStaticTranslations,
  isArabic,
  onLangChange,
  toggleLang
} from './i18n/i18n.js';
import { inject as injectAnalytics, track } from '@vercel/analytics';

function trackEvent(name, props) {
  try {
    track(name, props);
  } catch {
    // No-op in local dev or if blocked by ad blockers
  }
}

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

async function bootstrap() {
  applyDocumentLang();
  applyStaticTranslations();
  try {
    injectAnalytics();
  } catch {
    // Safe fallback if unavailable
  }

  const loadingScreen = new LoadingScreen();
  loadingScreen.setProgress(0.12, 'Initializing 3D World...');

  // UI that must work even if the 3D world can't load
  const quickView = new QuickView();
  const mobileNav = new MobileNav();
  const onboardingHints = new OnboardingHints();

  if (!isWebGLAvailable()) {
    quickView.set3DAvailable(false);
    loadingScreen.showError({
      title: '3D isn’t supported on this device',
      text: 'Your browser or device can’t run the 3D world (WebGL is unavailable). The full portfolio is ready in Quick View.',
      canRetry: false
    });
    window.setTimeout(() => quickView.open(), 900);
    return;
  }

  quickView.set3DAvailable(true);
  loadingScreen.startSlowWatchdog(15000);

  try {
    await start3DWorld(loadingScreen, quickView, mobileNav, onboardingHints);
  } catch (err) {
    console.error('[Portfolio] Failed to start the 3D world:', err);
    quickView.set3DAvailable(false);
    loadingScreen.showError();
  }
}

async function start3DWorld(loadingScreen, quickView, mobileNav, onboardingHints) {
  const canvasMount = document.getElementById('canvas-container');
  const engine = new Engine(canvasMount);
  const inputManager = new InputManager(engine.renderer.domElement);
  const assetLoader = new AssetLoader();
  const soundEngine = new SoundEngine();

  const journeyScene = new JourneyScene(engine, inputManager, assetLoader, soundEngine);

  const detailModals = new DetailModals();
  const stationPopup = new StationPopup((modalTarget) => {
    detailModals.open(modalTarget);
  });

  const onEnterGame = () => {
    journeyProgress.show();
    virtualJoystick.showIfTouch();
    onboardingHints.showGameHintIfFirstTime();
    trackEvent('journey_start');
  };

  const journeyProgress = new JourneyProgress(
    (stationId) => {
      heroOverlay.dismiss();
      journeyScene.walkToStation(stationId);
      onEnterGame();
    },
    () => detailModals.open('skills')
  );

  const virtualJoystick = new VirtualJoystick(inputManager);
  const focusOverlay = new FocusCodingOverlay(soundEngine, () => {
    journeyScene.character.standUp();
  });

  const heroOverlay = new HeroOverlay(
    () => {
      journeyScene.startJourney(() => {
        onEnterGame();
      });
    },
    () => detailModals.open('contact')
  );

  // Ensure clicking any 3D wooden signpost plank also dismisses the Hero overlay & shows HUD
  journeyScene.onStartFromWorld = () => {
    heroOverlay.dismiss();
    journeyProgress.show();
    onboardingHints.showGameHintIfFirstTime();
  };

  // When player walks back to the bed or clicks the brand logo, return cleanly to Hero start screen
  const hideGameplayHud = () => {
    const progressHud = document.getElementById('journey-progress-hud');
    if (progressHud) progressHud.classList.add('hidden');
    virtualJoystick.hide();
    onboardingHints.hideGameHint();
    const sitPill = document.getElementById('sit-status-pill');
    if (sitPill) sitPill.classList.add('hidden');
    stationPopup.hide(true);
  };

  journeyScene.onReturnToHero = () => {
    hideGameplayHud();
    heroOverlay.show();
  };

  const topHud = new TopHud({
    onToggleDayNight: () => {
      const isDay = journeyScene.toggleDayNight();
      trackEvent('day_night_toggle', { mode: isDay ? 'day' : 'night' });
      return isDay;
    },
    onToggleWinter: () => {
      const isWinter = journeyScene.toggleWinter();
      trackEvent('winter_toggle', { enabled: isWinter });
      return isWinter;
    },
    onToggleLang: () => {
      const lang = toggleLang();
      trackEvent('lang_toggle', { lang });
      return lang;
    },
    onToggleSound: () => soundEngine.toggleMute(),
    onNavAction: (action) => {
      if (action === 'home') {
        if (detailModals.isOpen) detailModals.close();
        hideGameplayHud();
        if (journeyScene.hasStarted) {
          journeyScene.returnToBedHero();
        } else {
          heroOverlay.show();
        }
        topHud.setActiveNav('journey');
      } else if (action === 'journey') {
        if (detailModals.isOpen) detailModals.close();
        heroOverlay.dismiss();
        journeyScene.startJourney(() => {
          onEnterGame();
        });
      } else {
        detailModals.open(action);
      }
    }
  });

  // Wire station proximity events & Deep Focus Coding Mode when sitting on the chair
  const sitStatusPill = document.getElementById('sit-status-pill');
  journeyScene.character.onSitChange = (isSeated) => {
    if (sitStatusPill) {
      sitStatusPill.classList.add('hidden');
    }
    if (isSeated) {
      soundEngine.playPopupChime();
      journeyScene.props.setDeskFocus(true, journeyScene.sky.state.dayFactor);
      journeyScene.thirdPersonCamera.enterFocusMode(journeyScene.props.getSeatInfo());
      journeyScene.thoughtBubbles.show();
      focusOverlay.open();
    } else {
      journeyScene.props.setDeskFocus(false, journeyScene.sky.state.dayFactor);
      journeyScene.thirdPersonCamera.exitFocusMode();
      journeyScene.thoughtBubbles.hide();
      focusOverlay.close();
    }
  };

  journeyScene.proximity.on('enter', (station) => {
    soundEngine.playPopupChime();
    stationPopup.show(station);
    journeyProgress.focusStation(station.id);
  });

  journeyScene.proximity.on('exit', () => {
    stationPopup.hide(true);
  });

  let celebrationShown = false;
  const showJourneyCompleteToast = (total = 8) => {
    const toast = document.getElementById('journey-complete-toast');
    if (!toast) return;
    const sub = toast.querySelector('#journey-complete-subtitle');
    if (sub) sub.textContent = `All ${total} milestones explored`;
    toast.classList.remove('hidden');
    toast.classList.add('is-shown');
    toast.style.display = 'flex';
    toast.style.zIndex = '60';
    gsap.killTweensOf(toast);
    gsap.fromTo(
      toast,
      { opacity: 0, y: -22, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, duration: 0.52, ease: 'back.out(1.6)' }
    );
    window.setTimeout(() => {
      gsap.to(toast, {
        opacity: 0,
        y: -14,
        scale: 0.94,
        duration: 0.42,
        ease: 'power2.in',
        onComplete: () => {
          toast.classList.remove('is-shown');
          toast.classList.add('hidden');
          toast.style.display = '';
        }
      });
    }, 5200);
  };

  journeyScene.proximity.on('visitChange', (progress) => {
    journeyProgress.update(progress);
    if (!celebrationShown && progress.total > 0 && progress.visitedCount >= progress.total) {
      celebrationShown = true;
      soundEngine.playPopupChime();
      showJourneyCompleteToast(progress.total);
    }
  });

  // Keyboard shortcuts
  inputManager.on('start', () => {
    if (!journeyScene.hasStarted && !detailModals.isOpen && !quickView.isOpen && !mobileNav?.isOpen) {
      heroOverlay.dismiss();
      journeyScene.startJourney(() => {
        onEnterGame();
      });
    }
  });

  let dogToastTimer = null;
  const showDogPetToast = (count) => {
    let toast = document.getElementById('dog-pet-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'dog-pet-toast';
      toast.className = 'onboarding-hint fixed bottom-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full flex items-center gap-2 text-xs font-semibold pointer-events-none';
      document.body.appendChild(toast);
    }
    const ar = isArabic();
    const msgsEn = [
      'Woof! Good boy',
      'Happy tail wags!',
      'Your coding buddy loves that!',
      'Best friend unlocked!'
    ];
    const msgsAr = [
      'هو هو! كلب شطور',
      'مبسوط وبيهز ديله!',
      'صاحبك في الرحلة بيحب ده!',
      'أحلى رفيق في الرحلة!'
    ];
    const list = ar ? msgsAr : msgsEn;
    const msg = list[(count - 1) % list.length];
    toast.setAttribute('dir', ar ? 'rtl' : 'ltr');
    toast.innerHTML = `<span aria-hidden="true">🐾</span><span>${msg}</span><span class="opacity-70 font-mono">×${count}</span>`;
    toast.classList.remove('hidden');
    gsap.killTweensOf(toast);
    gsap.fromTo(
      toast,
      { opacity: 0, y: 12, scale: 0.92 },
      { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: 'back.out(1.6)' }
    );
    window.clearTimeout(dogToastTimer);
    dogToastTimer = window.setTimeout(() => {
      gsap.to(toast, {
        opacity: 0,
        y: 8,
        scale: 0.94,
        duration: 0.26,
        ease: 'power2.in',
        onComplete: () => toast.classList.add('hidden')
      });
    }, 2200);
  };

  journeyScene.onDogPet = showDogPetToast;

  inputManager.on('interact', () => {
    if (journeyScene.hasStarted && journeyScene.tryPetNearbyDog()) return;
    stationPopup.reopenIfInside();
  });

  inputManager.on('escape', () => {
    if (focusOverlay.isOpen) {
      journeyScene.character.standUp();
    } else if (detailModals.isOpen) {
      detailModals.close();
    } else {
      stationPopup.hide(false);
    }
  });

  // Load optimized character GLB & start render loop
  loadingScreen.setProgress(0.32, 'Loading 3D Character...');
  await journeyScene.init((pct) => {
    loadingScreen.setProgress(0.32 + pct * 0.65, 'Preparing 3D Avatar & Lighting...');
  });

  engine.start();
  loadingScreen.hide();
  topHud.setActiveNav('journey');
  if (!quickView.isOpen) {
    onboardingHints.showAtmosphereHintIfFirstTime();
  }

  journeyProgress.focusStation(journeyScene.proximity.activeStation?.id);

  // Re-render dynamic UI overlays whenever the user switches EN / AR
  onLangChange(() => {
    journeyProgress.refreshLabels();
    stationPopup.refreshIfOpen();
    detailModals.refreshIfOpen();
    quickView.refreshIfRendered();
    onboardingHints.refreshLabels();
    heroOverlay.fitPortrait();
  });

  // Quick View covers the whole screen — pause the 3D render loop meanwhile
  quickView.setCallbacks({
    onOpen: () => {
      engine.pause('quick-view');
      trackEvent('quick_view_open');
    },
    onClose: () => engine.resume('quick-view'),
    onEnter3D: () => {
      if (detailModals.isOpen) detailModals.close();
      heroOverlay.dismiss();
      journeyScene.startJourney(() => {
        onEnterGame();
      });
    }
  });
  if (quickView.isOpen) engine.pause('quick-view');
}

bootstrap();
