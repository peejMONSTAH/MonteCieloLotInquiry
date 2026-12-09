import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import '@fontsource/source-sans-3/latin-700.css';
import timeline from '../timeline.json';

// The site's own typefaces, so the film and the product feel like one brand.
export const serif = '"Newsreader Variable"';
export const sans = '"Source Sans 3"';

export const color = {
  ink: '#16231f', paper: '#f6f3ec', forest: '#1f4a3f', canopy: '#14302a', deep: '#0b1b17',
  brass: '#b08a4f', brassLight: '#d8bb84', white: '#fbfaf6',
};

export const FPS = timeline.fps;
export const TOTAL = timeline.total;
export const scene = (id) => timeline.scenes.find((s) => s.id === id);
export const scenes = timeline.scenes;

// Frames recorded per clip by capture.mjs (public/clips/<clip>/NNNN.jpg).
export const CLIP_FRAMES = {
  opening: 300, rows: 180, rows2: 175, aerial: 245, search_app: 260, follow: 150,
  explore_app: 330, niche: 120, chapel_app: 150, value: 180, future: 230,
};
