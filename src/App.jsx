import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import BlockDirectory from './components/BlockDirectory';
import BlockSelector from './components/BlockSelector';
import CemeteryMap from './components/CemeteryMap';
import DeceasedSearch from './components/DeceasedSearch';
import DirectionsPanel from './components/DirectionsPanel';
import FinderTabs from './components/FinderTabs';
import Legend from './components/Legend';
import LotDetailsPanel from './components/LotDetailsPanel';
import SearchBox from './components/SearchBox';
import SiteHeader from './components/SiteHeader';
import StatusFilter from './components/StatusFilter';
import ViewToggle from './components/ViewToggle';
import VisitorGuide from './components/VisitorGuide';
import WallView from './components/WallView';
import AdminDrawingTool, { useAdminDrawing } from './components/admin/AdminDrawingTool';
import { STATUS, WALL_FACES } from './constants';
import { isApartment, nicheOf } from './lib/apartment';
import { bounds, centroid, getBlockFrame } from './lib/geometry';
import { getLots } from './lib/lotsApi';
import { routeToLot } from './lib/navigation';
import { buildPeopleIndex } from './lib/people';

const Map3D = lazy(() => import('./components/three/Map3D'));
const adminMode = new URLSearchParams(window.location.search).get('admin') === '1';
const VIEW_KEY = 'map-view';
const SIDEBAR_KEY = 'sidebar';

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function initialView() {
  if (adminMode) return '2d';
  const saved = localStorage.getItem(VIEW_KEY);
  if (saved === '2d' || saved === '3d') return saved;
  return supportsWebGL() ? '3d' : '2d';
}

// Falls back to the flat map if the 3D view cannot start (no WebGL, lost context, failed load).
class MapFallback extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error) {
    console.error('3D map failed, using the 2D map instead.', error);
    this.props.onFail();
  }

  render() { return this.state.failed ? null : this.props.children; }
}

function countStatuses(list) {
  const counts = Object.fromEntries(Object.keys(STATUS).map((status) => [status, 0]));
  list?.forEach(({ status }) => { counts[status] += 1; });
  return counts;
}

export default function App() {
  const [lots, setLots] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState(() => new Set(Object.keys(STATUS)));
  const [block, setBlock] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [focusRequest, setFocusRequest] = useState(null);
  const [guide, setGuide] = useState(null);
  const [wall, setWall] = useState(null);
  const [view, setView] = useState(initialView);
  const [visitorGuide, setVisitorGuide] = useState(false);
  const [finderRequest, setFinderRequest] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => localStorage.getItem(SIDEBAR_KEY) !== 'collapsed');
  const is3d = view === '3d' && !adminMode;
  const admin = useAdminDrawing();

  useEffect(() => {
    let active = true;
    getLots().then((result) => { if (active) setLots(result); })
      .catch((error) => { if (active) setLoadError(error.message); });
    return () => { active = false; };
  }, []);

  const selectLot = useCallback((id) => {
    setSelectedId(id);
    if (id) setVisitorGuide(false);
  }, []);
  const blocks = useMemo(() => [...new Set(lots?.map((lot) => lot.section))].sort(), [lots]);
  const blockFrames = useMemo(() => Object.fromEntries(blocks.map((name) => [
    name, getBlockFrame(name, bounds(lots.filter((lot) => lot.section === name).flatMap((lot) => lot.points))),
  ])), [blocks, lots]);
  const blockLots = useMemo(() => (block ? lots.filter((lot) => lot.section === block) : []), [block, lots]);
  const totals = useMemo(() => countStatuses(lots), [lots]);
  const people = useMemo(() => (lots ? buildPeopleIndex(lots) : []), [lots]);
  const selected = lots?.find((lot) => lot.id === selectedId);
  const counts = block ? countStatuses(blockLots) : totals;
  const visibleStatuses = Object.keys(STATUS).filter((status) => counts[status] > 0);
  const detailsOpen = Boolean(selected && !adminMode);
  const guideOpen = visitorGuide && !selected && !adminMode;
  const panelOpen = detailsOpen || guideOpen;

  function updateLots(next) {
    setLots(next);
    setBlock('');
    setSelectedId(null);
    setFocusRequest(null);
    setGuide(null);
  }

  function focusBlock(section) {
    setFocusRequest(section ? { box: blockFrames[section], section } : { reset: true });
  }

  function toggleSidebar(open = !sidebarOpen) {
    setSidebarOpen(open);
    localStorage.setItem(SIDEBAR_KEY, open ? 'open' : 'collapsed');
  }

  // The chapel on the roundabout: fly to it and open the visitor guide.
  function openVisitorGuide() {
    setSelectedId(null);
    setVisitorGuide(true);
    setFocusRequest({ landmark: true });
  }

  function guideAction(action) {
    setVisitorGuide(false);
    if (action === 'explore') {
      chooseBlock('');
      return;
    }
    setGuide(null);
    toggleSidebar(true);
    setFinderRequest({ tab: action === 'lot' ? 'lots' : 'people', at: Date.now() });
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      document.getElementById('sidebar')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function changeView(next) {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
    // The 3D model shows niche walls standing; the flat map needs the wall overlay for them.
    if (next === '2d' && block && isApartment(block) && !guide) setWall({ face: selected ? nicheOf(selected).face : 0 });
    if (next === '3d') setWall(null);
  }

  function openWall(face = 0) {
    setWall({ face });
  }

  function closeWall() {
    setWall((current) => current && { ...current, leaving: true });
    setTimeout(() => setWall((current) => (current?.leaving ? null : current)), 280);
  }

  function chooseBlock(section) {
    setVisitorGuide(false);
    setGuide(null);
    setWall(isApartment(section) && !adminMode && !is3d ? { face: 0 } : null);
    setBlock(section);
    setSelectedId(null);
    focusBlock(section);
    setFilters((previous) => new Set([...previous, 'available', 'candidate']));
  }

  function findLot(id) {
    setVisitorGuide(false);
    const lot = lots.find((item) => item.id === id);
    setGuide(null);
    setWall(isApartment(lot.section) && !adminMode && !is3d ? { face: nicheOf(lot).face } : null);
    if (!adminMode && lot.section !== block) {
      setBlock(lot.section);
      setFilters((previous) => new Set([...previous, 'available', 'candidate']));
    }
    selectLot(id);
    setFocusRequest({ lot });
  }

  // Fits the whole walking route, with a minimum frame so short routes are not over-zoomed.
  function showRoute(route) {
    const box = bounds(route.points);
    const grow = (low, high, min) => {
      const pad = Math.max(48, (min - (high - low)) / 2);
      return [low - pad, high + pad];
    };
    const [left, right] = grow(box.left, box.right, 180);
    const [top, bottom] = grow(box.top, box.bottom, 180);
    setFocusRequest({ box: { left, right, top, bottom } });
  }

  function startGuide(person) {
    setVisitorGuide(false);
    const lot = lots.find((item) => item.id === person.lotId);
    const route = routeToLot(lot, centroid(lot.points));
    if (!route) return;
    setGuide({ person, lot, route });
    setWall(null);
    if (!sidebarOpen) toggleSidebar(true); // the directions are in the sidebar
    setBlock(lot.section);
    setSelectedId(null);
    setFilters((previous) => new Set([...previous, 'available', 'candidate']));
    showRoute(route);
    document.querySelector('aside[aria-label="Map controls"]')?.scrollTo({ top: 0, behavior: 'smooth' });
    if (!window.matchMedia('(min-width: 1024px)').matches) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleStatus(status) {
    setFilters((previous) => {
      const next = new Set(previous);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }

  const search = <SearchBox key={block} lots={block ? blockLots : lots} onSelect={findLot}
    scope={block ? `Block ${block}` : 'all blocks'} />;

  const finder = <FinderTabs request={finderRequest} people={<DeceasedSearch index={people} onSelect={startGuide} />} lots={search} />;

  let sidebar = null;
  if (!lots) {
    sidebar = null;
  } else if (guide && !adminMode) {
    sidebar = <DirectionsPanel key={guide.person.key} guide={guide} onEnd={() => chooseBlock('')}
      onShowRoute={() => showRoute(guide.route)} onZoomLot={() => setFocusRequest({ lot: guide.lot })}
      onViewLot={() => { selectLot(guide.lot.id); setFocusRequest({ lot: guide.lot }); }}
      onShowNiche={isApartment(guide.lot.section) ? () => { selectLot(guide.lot.id); openWall(nicheOf(guide.lot).face); } : null} />;
  } else if (adminMode) {
    sidebar = <div className="space-y-6 p-5 sm:p-7">
      <div>
        <p className="eyebrow">Admin</p>
        <h2 className="mt-1 font-display text-3xl font-medium">Lot tracing</h2>
      </div>
      {search}
      {visibleStatuses.length > 0 && <StatusFilter statuses={visibleStatuses} filters={filters}
        counts={counts} onToggle={toggleStatus} />}
      <AdminDrawingTool lots={lots} onChange={updateLots} admin={admin} />
    </div>;
  } else if (block) {
    sidebar = <div key={block} className="animate-fade space-y-7 p-5 sm:p-7">
      <BlockSelector block={block} counts={counts} total={blockLots.length}
        interments={blockLots.reduce((sum, lot) => sum + lot.interments, 0)}
        onOverview={() => chooseBlock('')} onZoom={() => { closeWall(); focusBlock(block); }}
        onWall={isApartment(block) ? () => openWall(wall?.face ?? 0) : null} wallOpen={Boolean(wall && !wall.leaving)} />
      {finder}
      {visibleStatuses.length > 0 && <StatusFilter statuses={visibleStatuses} filters={filters}
        counts={counts} onToggle={toggleStatus} />}
      {counts.candidate > 0 && <p className="rounded-xl bg-brass-soft px-4 py-3 text-sm leading-relaxed text-amber">
        Candidate boundaries and availability are unverified.</p>}
    </div>;
  } else {
    sidebar = <div className="animate-fade space-y-7 p-5 sm:p-7">
      <div>
        <p className="eyebrow">Lot directory</p>
        <h2 className="mt-2 font-display text-[2.5rem] font-medium leading-[1.05] text-canopy">
          Find a place of rest</h2>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
          Search for a loved one to get walking directions from the main gate, or explore lots by block.</p>
      </div>
      {finder}
      <BlockDirectory lots={lots} blocks={blocks} totals={totals} onSelect={chooseBlock} />
    </div>;
  }

  const toggle = adminMode ? null : <ViewToggle view={view} onChange={changeView} />;
  const wallShown = Boolean(wall && block && !adminMode);
  const stageTitle = adminMode ? 'Tracing canvas' : guide ? `To Lot ${guide.lot.id}`
    : wallShown ? `Block ${block} · ${WALL_FACES[wall.face]}` : block ? `Block ${block}` : 'Grounds overview';
  const stageEyebrow = guide ? `Route · ${guide.route.meters} m` : wallShown ? 'Apartment niches'
    : block ? (is3d ? '3D lot plan' : 'Lot plan') : (is3d ? '3D grounds' : 'Interactive map');

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <SiteHeader available={totals.available} />
      <main className={`flex flex-1 flex-col lg:grid lg:min-h-0 lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out motion-reduce:transition-none ${sidebarOpen ? 'lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]' : 'lg:grid-cols-[0px_minmax(0,1fr)]'} ${panelOpen ? 'pb-[55dvh] lg:pb-0' : ''}`}>
        <aside id="sidebar" aria-label="Map controls" className={`scroll-slim order-2 min-w-0 bg-paper lg:order-1 lg:overflow-y-auto lg:overflow-x-hidden lg:border-line lg:transition-[visibility] lg:duration-300 ${sidebarOpen ? 'lg:border-r' : 'lg:invisible'}`}>
          {/* Fixed width, so the content slides out of view instead of rewrapping while the sidebar closes. */}
          <div className="lg:w-full lg:min-w-[380px] xl:min-w-[420px]">
          {loadError && <p role="alert" className="m-6 rounded-xl bg-brass-soft p-4 text-amber">The lot map could not load. {loadError}</p>}
          {!lots && !loadError && <div role="status" className="space-y-4 p-7" aria-label="Loading lot map">
            {[40, 80, 64, 120].map((h, i) => <div key={i} className="animate-pulse rounded-xl bg-cream" style={{ height: h }} />)}
          </div>}
          {sidebar}
          </div>
        </aside>

        <section aria-label="Cemetery map" className="relative order-1 h-[64dvh] min-h-[420px] overflow-hidden bg-lawn lg:order-2 lg:h-auto">
          {lots && is3d && <MapFallback onFail={() => setView('2d')}>
            <Suspense fallback={<div role="status" className="absolute inset-0 grid place-items-center text-sm text-muted">
              <span className="glass animate-pulse rounded-full px-4 py-2">Building the 3D grounds…</span></div>}>
              <Map3D lots={lots} filters={filters} selectedId={selectedId} focusRequest={focusRequest}
                onSelect={selectLot} block={block} blockFrames={blockFrames} onBlockSelect={chooseBlock}
                panelOpen={panelOpen} route={guide?.route} guideLot={guide?.lot} viewToggle={toggle} onLandmark={openVisitorGuide} />
            </Suspense>
          </MapFallback>}
          {lots && !is3d && <CemeteryMap lots={lots} filters={filters} selectedId={selectedId}
            focusRequest={focusRequest} onSelect={selectLot} drawing={admin.drawing} block={block}
            blockFrames={adminMode ? null : blockFrames} onBlockSelect={chooseBlock}
            canSelectLots={adminMode || Boolean(block)} panelOpen={detailsOpen} route={guide?.route} viewToggle={toggle} />}

          {wallShown && <WallView key={block} block={block} lots={blockLots} face={wall.face} leaving={wall.leaving}
            onFace={(face) => setWall({ face })} selectedId={selectedId} filters={filters} onSelect={selectLot}
            onClose={closeWall} panelOpen={detailsOpen} />}

          <div className="glass pointer-events-auto absolute left-3 top-3 z-10 flex items-center gap-3 rounded-2xl py-2.5 pl-4 pr-2.5 sm:left-5 sm:top-5 lg:pl-2.5">
            <button type="button" aria-controls="sidebar" aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'} title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              onClick={() => toggleSidebar()}
              className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl text-canopy transition hover:bg-forest/5 lg:grid">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2.5" y="3.5" width="15" height="13" rx="2.5" />
                <path d="M7.5 3.5v13" />
                <path d={sidebarOpen ? 'm13 8.5-1.75 1.5L13 11.5' : 'm11.25 8.5 1.75 1.5-1.75 1.5'} />
              </svg>
            </button>
            <span aria-hidden="true" className="-ml-1 hidden h-8 w-px bg-line lg:block" />
            <div className="pr-1">
              <p className="eyebrow leading-none">{stageEyebrow}</p>
              <h2 className="mt-1 font-display text-xl font-medium leading-none text-canopy">{stageTitle}</h2>
            </div>
            {block && !adminMode && <button type="button" className="ghost-button border-l border-line pl-3 lg:hidden"
              onClick={() => chooseBlock('')}>All blocks</button>}
          </div>

          {lots && visibleStatuses.length > 0 && <div className="glass pointer-events-auto absolute bottom-3 left-3 z-10 hidden rounded-2xl px-4 py-3 sm:block sm:bottom-5 sm:left-5">
            <Legend statuses={visibleStatuses} />
          </div>}

          {guideOpen && <VisitorGuide onClose={() => setVisitorGuide(false)} onAction={guideAction} />}

          {!adminMode && <LotDetailsPanel key={selected?.id ?? 'empty'} lot={selected} onClose={() => selectLot(null)}
            onZoom={() => setFocusRequest({ lot: selected })}
            onDirections={(index) => startGuide(people.find((person) => person.key === `${selected.id}#${index}`))} />}
        </section>
      </main>
    </div>
  );
}
