import { useEffect, useRef, useState } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { MAP, ROUNDABOUT, STATUS, capacityOf } from '../constants';
import { bounds, centroid, svgPoints, toImagePoint } from '../lib/geometry';
import CemeteryGrounds from './CemeteryGrounds';
import IntermentMeter from './IntermentMeter';
import BlockOverlay from './BlockOverlay';
import LotPolygon from './LotPolygon';
import RouteLayer from './RouteLayer';

const MAX_SCALE = 8;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Positions content of `size` px inside a wrapper of `span` px: centered when it fits, clamped otherwise.
function place(target, size, span) {
  return size <= span ? (span - size) / 2 : Math.min(0, Math.max(span - size, target));
}

export function HoverCard({ lot, viewport, initial }) {
  const [point, setPoint] = useState(initial);
  useEffect(() => {
    const element = viewport.current;
    const move = (event) => {
      const rect = element.getBoundingClientRect();
      setPoint([event.clientX - rect.left, event.clientY - rect.top, rect.width]);
    };
    const leave = () => setPoint(null);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', leave);
    return () => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', leave);
    };
  }, [viewport]);

  const status = STATUS[lot.status];
  const flip = point && point[0] > point[2] - 300;
  const style = point
    ? { left: point[0], top: point[1], transform: `translate(${flip ? 'calc(-100% - 16px)' : '16px'}, -50%)` }
    : { left: 20, bottom: 88 };

  return (
    <div role="tooltip" style={style}
      className="pointer-events-none absolute z-10 w-64 animate-fade rounded-2xl bg-canopy/95 px-4 py-3 text-sm text-ivory shadow-float backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">Lot {lot.id}</p>
        <span className="inline-flex items-center gap-1.5 text-xs text-ivory/80">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: status.color }} />{status.short ?? status.label}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-ivory/80">
        <IntermentMeter count={lot.interments} capacity={capacityOf(lot.section)} color={status.color} empty="rgb(255 255 255 / 0.15)" size="sm" />
        {lot.interments} of {capacityOf(lot.section)} {capacityOf(lot.section) === 1 ? 'interment' : 'interments'}
      </div>
      <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-ivory/70">{lot.notes ||
        `${lot.type[0].toUpperCase()}${lot.type.slice(1)} lot in Block ${lot.section}, row ${lot.row}.`}</p>
    </div>
  );
}

export default function CemeteryMap({ lots, filters, selectedId, focusRequest, onSelect, drawing, block, blockFrames, onBlockSelect, canSelectLots, panelOpen, route, viewToggle }) {
  const viewport = useRef(null);
  const transform = useRef(null);
  const pointerStart = useRef(null);
  const lastPointer = useRef(null);
  const layersRef = useRef(null);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [hovered, setHovered] = useState(null);
  const [layersOpen, setLayersOpen] = useState(false);
  const [layers, setLayers] = useState({ roads: true, trees: true, lots: true });
  const gutter = frame.width < 640 ? 12 : 28;
  const fitWidth = Math.max(0, Math.min(frame.width - gutter * 2, (frame.height - gutter * 2) * MAP.width / MAP.height));
  const width = Math.round(fitWidth);
  const height = Math.round(fitWidth * MAP.height / MAP.width);
  const { x, y, radius, edgeWidth, lotClearance } = ROUNDABOUT;
  const keepClear = radius + edgeWidth / 2 + lotClearance;
  const clearBlockArea = `M0 0H${MAP.width}V${MAP.height}H0Z
    M${x - keepClear} ${y}a${keepClear} ${keepClear} 0 1 0 ${2 * keepClear} 0
    a${keepClear} ${keepClear} 0 1 0 ${-2 * keepClear} 0Z`;
  const displayLots = block ? lots.filter((lot) => lot.section === block) : lots;

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      setFrame({ width: w, height: h });
    });
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);

  // The area of the stage that the lot details panel leaves uncovered.
  function visibleArea() {
    if (!panelOpen) return { width: frame.width, height: frame.height };
    if (window.matchMedia('(min-width: 1024px)').matches) return { width: Math.max(frame.width / 2, frame.width - 400), height: frame.height };
    const stageBottom = viewport.current.getBoundingClientRect().bottom;
    const covered = Math.max(0, stageBottom - window.innerHeight * 0.45);
    return { width: frame.width, height: Math.max(frame.height / 2, frame.height - covered) };
  }

  function moveTo(cx, cy, scale, duration, center = false) {
    const ratio = width / MAP.width;
    const view = center ? frame : visibleArea();
    const left = place(view.width / 2 - cx * ratio * scale, width * scale, frame.width);
    const top = place(view.height / 2 - cy * ratio * scale, height * scale, frame.height);
    transform.current?.setTransform(left, top, scale, duration);
  }

  function resetView(duration = reducedMotion() ? 0 : 320) {
    moveTo(MAP.width / 2, MAP.height / 2, 1, duration, true);
  }

  // Re-center whenever the stage is resized.
  useEffect(() => {
    if (width && transform.current) {
      const { scale } = transform.current.instance.transformState;
      if (scale <= 1.001) resetView(0);
    }
  }, [width, frame.width, frame.height]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!width || !focusRequest || !transform.current) return;
    const duration = reducedMotion() ? 0 : 420;
    if (focusRequest.reset) {
      resetView(duration);
      return;
    }
    const { lot } = focusRequest;
    const box = focusRequest.box ?? bounds(lot.points);
    const padding = lot ? 2.5 : 1.1;
    const view = lot ? visibleArea() : frame;
    const ratio = width / MAP.width;
    const scale = Math.min(MAX_SCALE, Math.max(1, Math.min(
      view.width / ((box.right - box.left) * ratio * padding),
      view.height / ((box.bottom - box.top) * ratio * padding),
    )));
    const [cx, cy] = lot ? centroid(lot.points) : [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    moveTo(cx, cy, scale, duration, !lot);
  }, [focusRequest, width]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!layersOpen) return undefined;
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !layersRef.current?.contains(event.target)) {
        if (event.type === 'keydown') event.preventDefault();
        setLayersOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [layersOpen]);

  const showHover = hovered && !drawing && hovered.id !== selectedId && (!blockFrames || hovered.section === block);

  return (
    <div ref={viewport} className="absolute inset-0 overflow-hidden"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        lastPointer.current = [event.clientX - rect.left, event.clientY - rect.top, rect.width];
      }}
      onKeyDownCapture={() => { lastPointer.current = null; }}
      style={{ background: 'radial-gradient(ellipse at 50% 40%, #eef2ef 0%, #e1e9e9 55%, #d5dfdd 100%)' }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{ backgroundImage: 'radial-gradient(#9fb3ad 0.7px, transparent 0.7px)', backgroundSize: '18px 18px' }} />
      {width > 0 && (
        <TransformWrapper ref={transform} minScale={1} maxScale={MAX_SCALE}
          initialPositionX={(frame.width - width) / 2} initialPositionY={(frame.height - height) / 2}
          doubleClick={{ disabled: true }} panning={{ disabled: Boolean(drawing), velocityDisabled: true }}
          wheel={{ step: 0.12 }} onPanningStart={() => setHovered(null)}>
          {({ zoomIn, zoomOut }) => (
            <>
              <TransformComponent wrapperStyle={{ width: frame.width, height: frame.height }} contentStyle={{ width, height }}>
                <div className="relative select-none overflow-hidden rounded-[18px] shadow-[0_1px_2px_rgb(20_48_42/0.08),0_24px_60px_-20px_rgb(20_48_42/0.35)] ring-1 ring-black/5"
                  style={{ width, height }}>
                  {MAP.image && <img src={MAP.image} width={MAP.width} height={MAP.height} draggable={false}
                    alt="Cemetery layout, with a central walkway and white gravestone markers"
                    className="block h-full w-full" />}
                  <svg className={`absolute inset-0 h-full w-full ${drawing ? 'cursor-crosshair' : ''}`}
                    viewBox={`0 0 ${MAP.width} ${MAP.height}`}
                    onPointerDown={(event) => { pointerStart.current = [event.clientX, event.clientY]; }}
                    onClickCapture={(event) => {
                      const start = pointerStart.current;
                      if (event.detail && start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 6) {
                        event.stopPropagation();
                      }
                    }}
                    onClick={(event) => {
                      if (!drawing || event.detail > 1) return;
                      const point = toImagePoint(event.currentTarget, event.clientX, event.clientY);
                      if (point) drawing.add(point);
                    }}
                    onDoubleClick={(event) => { if (drawing) { event.preventDefault(); drawing.finish(); } }}>
                    <defs>
                      <clipPath id="block-road-clearance">
                        <path d={clearBlockArea} clipRule="evenodd" />
                      </clipPath>
                    </defs>
                    {!MAP.image && <CemeteryGrounds showRoads={layers.roads} showTrees={layers.trees} />}
                    {blockFrames && block && <BlockOverlay block={block} frames={blockFrames} onSelect={onBlockSelect} />}
                    {displayLots.map((lot) => <LotPolygon key={lot.id} lot={lot}
                      dimmed={!filters.has(lot.status) && selectedId !== lot.id} selected={selectedId === lot.id}
                      showStatus={layers.lots} interactive={canSelectLots && !drawing} onSelect={onSelect} onHover={setHovered} overview={Boolean(blockFrames && !block)} />)}
                    {blockFrames && !block && <BlockOverlay frames={blockFrames} onSelect={onBlockSelect} />}
                    {route && <RouteLayer key={route.points.join()} route={route} unit={MAP.width / width} />}
                    {drawing && <g pointerEvents="none">
                      <polyline points={svgPoints(drawing.points)} fill="none" stroke="white" strokeWidth="2"
                        vectorEffect="non-scaling-stroke" />
                      {drawing.points.map(([px, py], index) => <circle key={index} cx={px} cy={py} r="4" fill="white" />)}
                    </g>}
                  </svg>
                </div>
              </TransformComponent>

              <div className={`absolute top-3 flex flex-col items-end gap-2 transition-[right] duration-300 sm:top-5 ${panelOpen ? 'right-3 sm:right-5 lg:right-[420px]' : 'right-3 sm:right-5'}`}>
                {viewToggle}
                {!MAP.image && <div ref={layersRef} className="relative">
                  <button type="button" aria-expanded={layersOpen} aria-controls="map-layers" aria-label="Map layers"
                    onClick={() => setLayersOpen((open) => !open)}
                    className={`glass grid h-11 w-11 place-items-center rounded-xl text-canopy transition hover:bg-white ${layersOpen ? 'bg-white ring-2 ring-brass/40' : ''}`}>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                      <path d="m10 3 7.5 4L10 11 2.5 7 10 3Z" /><path d="m2.5 10.5 7.5 4 7.5-4" /><path d="m2.5 14 7.5 4 7.5-4" />
                    </svg>
                  </button>
                  {layersOpen && <div id="map-layers" className="glass absolute right-0 top-full mt-2 w-56 animate-fade rounded-2xl p-2 text-sm">
                    <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Map layers</p>
                    {Object.entries({ roads: 'Roads and paths', trees: 'Trees', lots: 'Lot colors' }).map(([key, label]) => (
                      <label key={key} className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-xl px-2 hover:bg-white/80">
                        {label}
                        <input type="checkbox" className="peer sr-only" checked={layers[key]}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setLayers((current) => ({ ...current, [key]: checked }));
                          }} />
                        <span aria-hidden="true" className="relative h-5 w-9 rounded-full bg-[#d6d0c2] transition after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-forest peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brass" />
                      </label>
                    ))}
                  </div>}
                </div>}
                <div className="glass flex flex-col overflow-hidden rounded-xl" role="group" aria-label="Map zoom controls">
                  <button type="button" aria-label="Zoom in" className="map-control" onClick={() => zoomIn(0.5)}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                  </button>
                  <button type="button" aria-label="Zoom out" className="map-control border-y border-line/80" onClick={() => zoomOut(0.5)}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                  </button>
                  <button type="button" aria-label="Reset view" title="Reset view" className="map-control" onClick={() => resetView()}>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                      <path d="M2 5.5V2h3.5M14 5.5V2h-3.5M2 10.5V14h3.5M14 10.5V14h-3.5" />
                    </svg>
                  </button>
                </div>
              </div>

              {showHover && <HoverCard lot={hovered} viewport={viewport} initial={lastPointer.current} />}
            </>
          )}
        </TransformWrapper>
      )}
    </div>
  );
}
