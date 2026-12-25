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

async function bootstrap() {
  const loadingScreen = new LoadingScreen();
  loadingScreen.setProgress(0.12, 'Initializing 3D World...');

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

  const journeyProgress = new JourneyProgress(
    (stationId) => {
      heroOverlay.dismiss();
      journeyScene.walkToStation(stationId);
      journeyProgress.show();
      virtualJoystick.showIfTouch();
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
        journeyProgress.show();
        virtualJoystick.showIfTouch();
      });
    },
    () => detailModals.open('contact')
  );

  // Ensure clicking any 3D wooden signpost plank also dismisses the Hero overlay & shows HUD
  journeyScene.onStartFromWorld = () => {
    heroOverlay.dismiss();
    journeyProgress.show();
  };

  // When player walks back to the bed or clicks the brand logo, return cleanly to Hero start screen
  const hideGameplayHud = () => {
    const progressHud = document.getElementById('journey-progress-hud');
    if (progressHud) progressHud.classList.add('hidden');
    virtualJoystick.hide();
    const sitPill = document.getElementById('sit-status-pill');
    if (sitPill) sitPill.classList.add('hidden');
    stationPopup.hide(true);
  };

  journeyScene.onReturnToHero = () => {
    hideGameplayHud();
    heroOverlay.show();
  };

  const topHud = new TopHud({
    onToggleDayNight: () => journeyScene.toggleDayNight(),
    onToggleWinter: () => journeyScene.toggleWinter(),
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
        heroOverlay.dismiss();
        journeyScene.startJourney(() => {
          journeyProgress.show();
          virtualJoystick.showIfTouch();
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
    if (!journeyScene.hasStarted && !detailModals.isOpen) {
      heroOverlay.dismiss();
      journeyScene.startJourney(() => {
        journeyProgress.show();
        virtualJoystick.showIfTouch();
      });
    }
  });

  inputManager.on('interact', () => {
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
}

bootstrap();
