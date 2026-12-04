import { APARTMENT_BLOCKS, WALL_FACES } from '../constants';

export const isApartment = (section) => Object.hasOwn(APARTMENT_BLOCKS, section);

// Where a lot sits on its niche wall, or null for an in-ground lot.
export function nicheOf(lot) {
  const wall = APARTMENT_BLOCKS[lot.section];
  if (!wall) return null;
  const face = lot.number <= wall.levels ? 0 : 1;
  const level = lot.number - face * wall.levels;
  return { face, faceName: WALL_FACES[face], level, column: lot.row };
}

export const describeNiche = (niche) => `${niche.faceName}, level ${niche.level}, column ${niche.column}`;
