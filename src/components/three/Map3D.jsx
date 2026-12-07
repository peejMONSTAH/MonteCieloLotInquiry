import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { HoverCard } from '../CemeteryMap';
import Scene, { FOV } from './Scene';

const HINT_KEY = 'map-3d-hint-seen';

function ControlButton({ label, onClick, children, className = '' }) {
  return (
    <button type="button" aria-label={label} title={label} className={`map-control ${className}`} onClick={onClick}>
      {children}
    </button>
  );
}

const icon = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

// The grounds as an interactive 3D model. Same props as the 2D CemeteryMap, plus the view toggle.
export default function Map3D({ lots, filters, selectedId, focusRequest, onSelect, block, blockFrames, onBlockSelect, panelOpen, route, guideLot, viewToggle, onLandmark }) {
  const viewport = useRef(null);
  const lastPointer = useRef(null);
  const api = useRef(null);
  const needle = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [landmarkHover, setLandmarkHover] = useState(false);
  const [hint, setHint] = useState(() => !localStorage.getItem(HINT_KEY));

  const dismissHint = useCallback(() => {
    setHint(false);
    localStorage.setItem(HINT_KEY, '1');
  }, []);

  useEffect(() => {
    if (!hint) return undefined;
    const timer = setTimeout(dismissHint, 9000);
    return () => clearTimeout(timer);
  }, [hint, dismissHint]);

  const onHover = useCallback((lot) => {
    setHovered((current) => (current?.id === lot?.id ? current : lot));
  }, []);

  const onPick = useCallback((lot) => {
    if (block && lot.section === block) onSelect(lot.id);
    else onBlockSelect(lot.section);
  }, [block, onSelect, onBlockSelect]);

  const lotHover = hovered && block && hovered.section === block && hovered.id !== selectedId;
  const blockHover = hovered && (!block || hovered.section !== block);
  const shift = panelOpen ? 'lg:right-[420px]' : '';

  return (
    <div ref={viewport} className={`absolute inset-0 isolate overflow-hidden ${hovered || landmarkHover ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        lastPointer.current = [event.clientX - rect.left, event.clientY - rect.top, rect.width];
      }}
      onPointerDown={() => { if (hint) dismissHint(); }}
      onWheel={() => { if (hint) dismissHint(); }}>
      <Canvas shadows flat dpr={[1, 2]} camera={{ fov: FOV, near: 2, far: 6000, position: [0, 600, 600] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        aria-label="3D model of Monte Cielo Eternal Gardens. Drag to pan, right-drag to rotate, scroll to zoom."
        onPointerMissed={() => setHovered(null)}>
        <Scene onLandmark={onLandmark} onLandmarkHover={setLandmarkHover} lots={lots} filters={filters} selectedId={selectedId} block={block} blockFrames={blockFrames}
          hovered={hovered} onHover={onHover} onPick={onPick} onBlockSelect={onBlockSelect}
          route={route} guideLot={guideLot} focusRequest={focusRequest} panelOpen={panelOpen} api={api} needle={needle} />
      </Canvas>

      <div className={`absolute right-3 top-3 z-10 flex flex-col items-end gap-2 transition-[right] duration-300 sm:right-5 sm:top-5 ${shift}`}>
        {viewToggle}
        <div className="glass flex flex-col overflow-hidden rounded-xl" role="group" aria-label="3D view controls">
          <ControlButton label="Zoom in" onClick={() => api.current?.zoom(0.6)}>
            <svg {...icon}><path d="M8 3v10M3 8h10" /></svg>
          </ControlButton>
          <ControlButton label="Zoom out" className="border-t border-line/80" onClick={() => api.current?.zoom(1.6)}>
            <svg {...icon}><path d="M3 8h10" /></svg>
          </ControlButton>
          <ControlButton label="Rotate left" className="hidden border-t border-line/80 sm:grid" onClick={() => api.current?.rotate(-Math.PI / 4)}>
            <svg {...icon}><path d="M3.5 6.5A5 5 0 1 1 3 9.5" /><path d="M3 3v3.5h3.5" /></svg>
          </ControlButton>
          <ControlButton label="Rotate right" className="hidden border-t border-line/80 sm:grid" onClick={() => api.current?.rotate(Math.PI / 4)}>
            <svg {...icon}><path d="M12.5 6.5A5 5 0 1 0 13 9.5" /><path d="M13 3v3.5H9.5" /></svg>
          </ControlButton>
          <ControlButton label="Face north" className="border-t border-line/80" onClick={() => api.current?.north()}>
            <span ref={needle} className="block h-4 w-4 will-change-transform">
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M8 1.5 10.6 8H5.4Z" fill="#b5462f" /><path d="M8 14.5 5.4 8h5.2Z" fill="currentColor" opacity="0.45" />
              </svg>
            </span>
          </ControlButton>
          <ControlButton label="Reset view" className="border-t border-line/80" onClick={() => api.current?.reset()}>
            <svg {...icon}><path d="M2 5.5V2h3.5M14 5.5V2h-3.5M2 10.5V14h3.5M14 10.5V14h-3.5" /></svg>
          </ControlButton>
        </div>
      </div>

      {hint && (
        <div className={`glass pointer-events-none absolute bottom-3 right-3 z-10 hidden animate-fade items-center gap-4 rounded-2xl px-4 py-2.5 text-xs text-muted sm:bottom-5 sm:right-5 sm:flex ${panelOpen ? 'lg:hidden' : ''}`}>
          <span><strong className="font-semibold text-ink">Drag</strong> to pan</span>
          <span><strong className="font-semibold text-ink">Right-drag</strong> to rotate and tilt</span>
          <span><strong className="font-semibold text-ink">Scroll</strong> to zoom</span>
        </div>
      )}

      {lotHover && <HoverCard lot={hovered} viewport={viewport} initial={lastPointer.current} />}
      {landmarkHover && !hovered && (
        <div role="tooltip" className="pointer-events-none absolute left-1/2 top-[76px] z-10 -translate-x-1/2 animate-fade rounded-full bg-canopy/95 px-4 py-2 text-sm text-ivory shadow-float sm:top-5">
          <strong className="font-semibold">Chapel</strong>
          <span className="text-ivory/75"> · Click for the visitor guide</span>
        </div>
      )}
      {blockHover && !route && (
        <div role="tooltip" className="pointer-events-none absolute left-1/2 top-[76px] z-10 -translate-x-1/2 animate-fade rounded-full bg-canopy/95 px-4 py-2 text-sm text-ivory shadow-float sm:top-5">
          <strong className="font-semibold">Block {hovered.section}</strong>
          <span className="text-ivory/75"> · Click to explore</span>
        </div>
      )}
    </div>
  );
}
