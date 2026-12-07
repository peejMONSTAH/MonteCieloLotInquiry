import { loadFont as loadSerif } from '@remotion/google-fonts/Newsreader';
import { loadFont as loadSans } from '@remotion/google-fonts/SourceSans3';
import timeline from '../timeline.json';

// The site's own typefaces, so the film and the product feel like one brand.
export const serif = loadSerif('normal', { weights: ['400', '500'], subsets: ['latin'] }).fontFamily;
loadSerif('italic', { weights: ['400'], subsets: ['latin'] });
export const sans = loadSans('normal', { weights: ['400', '600', '700'], subsets: ['latin'] }).fontFamily;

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
