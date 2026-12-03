import { NavigationController } from './components/navigation.js';
import { SmoothScrollController } from './scroll/lenis.js';
import { GlslPageTransition } from './components/pageTransition.js';
import { SubpageBackground } from './three/SubpageBackground.js';

const smoothScroll = new SmoothScrollController();
const navigation = new NavigationController(smoothScroll);
const pageTransition = new GlslPageTransition();
let bgExperience = null;

async function initSubpage() {
  navigation.init();
  smoothScroll.init();
  pageTransition.init();

  const stage = document.getElementById('webglStage');
  if (stage) {
    bgExperience = new SubpageBackground(stage);
    await bgExperience.init();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSubpage);
} else {
  initSubpage();
}

window.addEventListener(
  'pagehide',
  () => {
    bgExperience?.destroy();
    pageTransition.destroy();
    navigation.destroy();
    smoothScroll.destroy();
  },
  { once: true }
);
