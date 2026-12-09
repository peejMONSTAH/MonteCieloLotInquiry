import { BLOCK_BOUNDS, ROUNDABOUT, GROUND_COLORS } from '../constants';

export const treeCanopies = [
  [34, 205, 16], [67, 190, 13], [93, 168, 11], [121, 186, 14], [143, 167, 13],
  [31, 241, 12], [59, 264, 15], [105, 247, 11], [121, 276, 16], [90, 302, 18],
  [37, 318, 13], [64, 344, 15], [94, 350, 22], [120, 337, 17], [121, 372, 16],
  [41, 395, 13], [80, 412, 15], [115, 411, 17], [133, 445, 10], [41, 466, 14],
  [32, 535, 13], [62, 574, 12], [103, 564, 10], [129, 593, 14], [42, 626, 12],
  [117, 664, 12], [48, 703, 17], [86, 740, 14], [45, 771, 15], [123, 781, 11],
  [275, 49, 13], [271, 77, 15], [286, 96, 8], [352, 36, 7], [396, 57, 11],
  [426, 31, 7], [468, 65, 9], [512, 54, 8], [537, 75, 9], [579, 44, 7],
  [438, 138, 14], [460, 154, 12], [483, 162, 13], [505, 178, 12],
  // Grove framing the chapel roundabout along the northern and flanking lawns.
  [278, 200, 9], [284, 178, 10], [294, 162, 8], [258, 192, 11], [236, 202, 9], [268, 162, 9],
  [358, 200, 9], [352, 178, 10], [342, 162, 8], [378, 186, 11], [404, 186, 9], [368, 160, 9],
  [548, 261, 5], [548, 286, 5], [548, 310, 5], [548, 336, 5], [548, 363, 5], [548, 391, 5],
  [548, 463, 5], [548, 498, 5], [548, 535, 5], [548, 570, 5], [548, 609, 5], [548, 648, 5],
  [549, 730, 7], [550, 762, 6], [556, 790, 9], [607, 761, 7],
];

const accessRoad = 'M318 18V188 M318 252V809 M163 222H284 M352 222H600V716 M163 222V811H472 M163 427H600 M472 222V811 M556 222V690';
const paths = 'M238 321V805 M396 226V805 M172 321H466 M172 531H466 M172 622H466 M172 716H466';

// `palette` lets the 3D grounds use natural colours while the 2D plan keeps its own.
export default function CemeteryGrounds({ showRoads, showTrees, showLabels = true, showGate = true, palette = GROUND_COLORS }) {
  const paint = palette;
  return (
    <g data-map-layer="grounds" pointerEvents="none" aria-hidden="true">
      <defs>
        <pattern id="ground-grain" width="21" height="23" patternUnits="userSpaceOnUse">
          <path d="M3 5h2m8 9h2m4-11h1M5 20h1" fill="none" stroke={paint.treeShade} strokeOpacity={0.25} strokeWidth="1" />
        </pattern>
        <radialGradient id="woodland-tone">
          <stop offset="0%" stopColor={paint.treeShade} />
          <stop offset="100%" stopColor={paint.tree} />
        </radialGradient>
      </defs>
      <rect width="623" height="820" fill={paint.background} />
      <path d="M9 7H614V813H9Z" fill={paint.turf} stroke={paint.roadEdge} />
      <path d="M12 150Q80 132 144 176L147 809H12Z M345 10H610V209H345Z M12 10H285V186L130 157L12 178Z"
        fill={paint.verge} />
      <path d="M13 11H269L258 106L213 129L146 106L72 138L13 118Z M563 448H610V807L560 775Z"
        fill={paint.soil} fillOpacity={0.7} />
      <path d="M14 253Q55 201 101 213T144 286L135 441Q121 483 89 446T28 490L14 451Z
               M16 515Q51 474 88 512L127 563Q146 616 114 659T112 749L142 810H12Z
               M343 14H610V102Q532 88 485 126T343 119Z"
        fill={paint.tree} fillOpacity={0.3} />
      {Object.entries(BLOCK_BOUNDS).map(([name, { left, top, right, bottom }]) => (
        <rect key={name} x={left - 2} y={top - 2} width={right - left + 4} height={bottom - top + 4}
          fill={['A1', 'A2', 'E1', 'E2', 'O', 'P'].includes(name) ? paint.soil : paint.verge} />
      ))}
      <rect x="10" y="9" width="603" height="801" fill="url(#ground-grain)" />
      <g fill={paint.roof} stroke={paint.roadEdge} strokeWidth="1.2">
        <path d="M52 73H83V105H52Z M198 51H213V65H198Z M213 63H227V84H213Z
                 M227 75H243V91H227Z M239 44H257V60H239Z M455 142H485V169H455Z" />
      </g>
      {showRoads && <g data-map-layer="roads">
        <path d="M20 64H78L129 48L199 68L221 90 M258 109L313 116 M333 122H601"
          fill="none" stroke={paint.road} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={accessRoad} stroke={paint.roadEdge} strokeWidth="15" />
          <path d={accessRoad} stroke={paint.road} strokeWidth="11" />
          <path d={paths} stroke={paint.road} strokeWidth="4" />
          <path d="M238 222V321" stroke={paint.road} strokeWidth="6" />
          <circle cx={ROUNDABOUT.x} cy={ROUNDABOUT.y} r={ROUNDABOUT.radius} fill={paint.verge}
            stroke={paint.roadEdge} strokeWidth={ROUNDABOUT.edgeWidth} />
          <circle cx={ROUNDABOUT.x} cy={ROUNDABOUT.y} r={ROUNDABOUT.radius} stroke={paint.road} strokeWidth="11" />
        </g>
        {/* Chapel on the roundabout island, seen from above; the entrance faces the gate (north). */}
        <g transform={`translate(${ROUNDABOUT.x} ${ROUNDABOUT.y})`}>
          <circle r="19" fill="#e4e3de" />
          <rect x="-5.2" y="-13.2" width="10.4" height="5.6" fill={paint.verge} />
          <g fill="#fbfaf7" stroke={paint.roadEdge} strokeWidth="0.8">
            <rect x="-15.2" y="-6" width="8.4" height="10.6" />
            <rect x="-6.8" y="-6.6" width="13.6" height="11" />
            <rect x="6.8" y="-2.4" width="5.8" height="8.8" />
          </g>
          <path d="M-5.4 -5.2H5.4 M-5.4 -3.6H5.4 M-5.4 -2H5.4 M-5.4 -0.4H5.4 M-5.4 1.2H5.4 M-5.4 2.8H5.4"
            stroke={paint.roadEdge} strokeWidth="0.5" />
          <rect x="12.8" y="-1.9" width="1.6" height="8.9" fill="#9aa19f" />
          <path d="M0 -12V-9 M-1.3 -11H1.3" stroke={paint.label} strokeWidth="0.8" strokeLinecap="round" />
        </g>
      </g>}
      {showTrees && <g data-map-layer="trees">
        {treeCanopies.map(([x, y, radius]) => (
          <g key={`${x},${y}`} transform={`translate(${x} ${y}) scale(${radius / 10})`}>
            <ellipse cx="2" cy="3" rx="10" ry="8" fill={paint.treeShade} fillOpacity={0.45} />
            <path d="M-9 1C-12-4-7-8-4-8C-2-12 4-11 6-7C10-7 12-2 9 1C11 6 7 9 3 8C0 11-5 9-5 7C-10 7-12 4-9 1Z"
              fill="url(#woodland-tone)" stroke={paint.treeShade} strokeOpacity={0.7} strokeWidth=".5" />
          </g>
        ))}
      </g>}
      {showGate && <g fill={paint.label} stroke={paint.label} strokeWidth="2" strokeLinecap="round">
        <rect x="302" y="17" width="5" height="13" rx="1" />
        <rect x="329" y="17" width="5" height="13" rx="1" />
        <path d="M307 22Q318 13 329 22" fill="none" />
      </g>}
      {showLabels && <g fill={paint.label} stroke={paint.turf} fontSize="14" fontWeight="600" paintOrder="stroke" strokeWidth="3">
        <text x="344" y="28">Main gate</text>
        {showRoads && <text x="390" y="205" textAnchor="middle">Chapel</text>}
        <text x="82" y="505" textAnchor="middle">Open grounds</text>
      </g>}
    </g>
  );
}
