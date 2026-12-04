import { loadFont as loadSerif } from '@remotion/google-fonts/CormorantGaramond';
import { loadFont as loadSans } from '@remotion/google-fonts/Inter';

export const serif = loadSerif('normal', { weights: ['500', '600'], subsets: ['latin'] }).fontFamily;
export const sans = loadSans('normal', { weights: ['400', '500', '600'], subsets: ['latin'] }).fontFamily;

export const color = {
  paper: '#f6f3ec', ivory: '#fbfaf6', ink: '#16231f', muted: '#5f6b66', line: '#e4dfd3',
  forest: '#1f4a3f', canopy: '#14302a', deep: '#0e221d', brass: '#a8844b', brassLight: '#c9a96e', brassSoft: '#f3ead9',
  available: '#87bfa7', partial: '#c3b1dc', reserved: '#e3c681', occupied: '#dba49b',
};
