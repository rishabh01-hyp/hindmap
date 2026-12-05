import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import RouteMap from './RouteMap.jsx';
import { ChangeForm, ConflictList, defaultProfile, formatNumber, formatTime, HotelChoices, Icon, RouteOptions, StopList, TripSetup } from './planner-ui.jsx';
import './planner.css';

const apiBase = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const tripKey = 'hindmap-trip-v1';

function readTrip() {
  try {
    const saved = JSON.parse(localStorage.getItem(tripKey));
    if (saved?.request && Array.isArray(saved.result?.routes) && Array.isArray(saved.completed) && Array.isArray(saved.locked)) return saved;
  } catch {
    // The planner still works when browser storage isn't available.
  }
  return null;
}

async function fetchPlan(request, signal) {
  let response;
  try {
    response = await fetch(`${apiBase}/plans/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach the planner. Check that the Java backend is running, then try again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(result?.routes)) {
    throw new Error(result?.message || 'Could not generate a plan. Check that the Java planner backend is running.');
  }
  return result;
}

function findRoute(result) {
  return result?.routes.find(route => route.id === result.selectedRouteId);
}

function routeStops(route) {
  return (route?.days || []).flatMap(day => day.stops.map(stop => ({ ...stop, day: day.day, type: stop.kind })));
}

function scrollToSection(element, block) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element?.scrollIntoView({ block, behavior: reducedMotion ? 'instant' : 'smooth' });
}

function profileFromForm(form) {
  return {
    origin: form.origin,
    destination: form.destination,
    vehicle: form.vehicle,
    fullRangeKm: Number(form.fullRangeKm),
    currentRangeKm: Number(form.currentRangeKm),
    reserveKm: Number(form.reserveKm),
    maxContinuousMinutes: Number(form.maxContinuousMinutes),
    maxDailyMinutes: Math.round(Number(form.dailyHours ?? form.maxDailyMinutes / 60) * 60),
    hotelBand: form.hotelBand,
    parkingPreferred: form.parkingPreferred,
  };
}

function stopChanges(previous, next, completed, request) {
  const future = stop => stop.kind !== 'START' && !completed.some(item => item.id === stop.id && item.day === stop.day);
  const progress = request.progress;
  const position = previous?.points.findIndex(point => point.id === progress?.pointId) ?? -1;
  const before = routeStops(previous).filter(stop => {
    if (!future(stop)) return false;
    if (!progress || stop.day > progress.day) return true;
    if (stop.day < progress.day) return false;
    return position < 0 || previous.points.findIndex(point => point.id === stop.pointId) >= position;
  });
  const after = routeStops(next).filter(future);
  const changes = [];
  for (const stop of before) {
    const match = after.find(item => item.id === stop.id && item.day === stop.day) || after.find(item => item.id === stop.id);
    if (!match) {
      const skipped = (request.skippedStopIds || []).includes(stop.id);
      changes.push({ action: 'Removed', stop, reason: skipped ? 'You selected this stop to skip.' : 'The revised itinerary uses other stops or starts farther along the route.' });
    } else if (stop.day !== match.day || stop.arrivalMinutes !== match.arrivalMinutes) {
      changes.push({ action: 'Moved', stop: match, reason: `Day ${stop.day}, +${formatTime(stop.arrivalMinutes)} → Day ${match.day}, +${formatTime(match.arrivalMinutes)}. ${match.reason}` });
    }
  }
  for (const stop of after) {
    if (!before.some(item => item.id === stop.id)) changes.push({ action: 'Added', stop, reason: stop.reason });
  }
  return changes;
}

function Preview({ preview, previous, completed, onApply, onDiscard, titleRef }) {
  const route = findRoute(preview.result);
  const changes = route?.feasible ? stopChanges(previous, route, completed, preview.request) : [];
  const changeCounts = changes.reduce((counts, { action }) => {
    counts[action] = (counts[action] || 0) + 1;
    return counts;
  }, {});
  const distance = (route?.days || []).reduce((sum, day) => sum + day.distanceKm, 0);
  const elapsed = (route?.days || []).reduce((sum, day) => sum + day.elapsedMinutes, 0);
  const compareDistance = previous?.feasible && !preview.request.progress && previous.distanceKm !== distance;
  return (
    <section className="preview-panel" aria-labelledby="preview-title">
      <div className="panel-heading">
        <span className="panel-heading-icon"><Icon name="change" size={18} /></span>
        <h2 tabIndex={-1} ref={titleRef} id="preview-title">Review changes</h2>
        <button type="button" className="icon-button panel-close" aria-label="Close preview" onClick={onDiscard}><Icon name="close" /></button>
      </div>
      <div className="preview-content">
        {route?.feasible ? (
          <>
            <p className="preview-overview">
              <strong>{route.name}</strong>
              <span>{compareDistance && `${formatNumber(previous.distanceKm)} → `}{formatNumber(distance)} km{preview.request.progress ? ' remaining' : ''}</span>
              <span>{formatTime(elapsed)} elapsed</span>
            </p>
            {route.days.length > 0 && <ul className="preview-days">{route.days.map(day => {
              const prior = !preview.request.progress && previous?.days.find(item => item.day === day.day);
              const driving = prior && prior.drivingMinutes !== day.drivingMinutes ? `${formatTime(prior.drivingMinutes)} → ` : '';
              const elapsed = prior && prior.elapsedMinutes !== day.elapsedMinutes ? `${formatTime(prior.elapsedMinutes)} → ` : '';
              return <li key={day.day}><strong>Day {day.day}</strong><span>{driving}{formatTime(day.drivingMinutes)} driving</span><span>{elapsed}{formatTime(day.elapsedMinutes)} elapsed</span></li>;
            })}</ul>}
            {changes.length ? (
              <details className="preview-stop-changes" open={changes.length <= 6}>
                <summary>
                  <strong>{changes.length} {changes.length === 1 ? 'stop change' : 'stop changes'}</strong>
                  <span className="change-counts">
                    {['Added', 'Removed', 'Moved'].filter(action => changeCounts[action]).map(action => (
                      <span key={action} className={`change-tag change-${action.toLowerCase()}`}>{changeCounts[action]} {action.toLowerCase()}</span>
                    ))}
                  </span>
                  <Icon name="chevron" size={16} />
                </summary>
                <ul className="change-list">
                  {changes.map(({ action, stop, reason }) => (
                    <li key={`${action}-${stop.id}-${stop.day}`}>
                      <span className={`change-tag change-${action.toLowerCase()}`}>{action}</span>
                      <div><strong>{stop.name}</strong><p>{reason}</p></div>
                    </li>
                  ))}
                </ul>
              </details>
            ) : <p>The planned stops and timings are unchanged.</p>}
          </>
        ) : <ConflictList route={route} />}
        {route?.lockedBookings?.length > 0 && (
          <ul className="locked-bookings">
            {route.lockedBookings.map(booking => <li key={booking.id}><Icon name="lock" size={14} /> {booking.name} remains booked for day {booking.day}.</li>)}
          </ul>
        )}
        <div className="preview-actions">
          <button type="button" className="secondary-button" onClick={onDiscard}>Discard preview</button>
          <button type="button" className="primary-button" onClick={onApply} disabled={!route?.feasible}><Icon name="check" size={16} /> Apply changes</button>
        </div>
      </div>
    </section>
  );
}

function Planner() {
  const [trip, setTrip] = useState(readTrip);
  const [form, setForm] = useState(() => trip?.request || defaultProfile);
  const [pending, setPending] = useState(() => trip ? '' : 'initial');
  const [error, setError] = useState(null);
  const [preview, setPreview] = useState(null);
  const [change, setChange] = useState(null);
  const [shortlist, setShortlist] = useState(null);
  const [mobileView, setMobileView] = useState('trip');
  const [hotelDay, setHotelDay] = useState(null);
  const [dayNumber, setDayNumber] = useState(1);
  const [focusedStop, setFocusedStop] = useState(null);
  const previewTitle = useRef(null);
  const changeTitle = useRef(null);
  const mapSurface = useRef(null);

  useEffect(() => {
    if (trip) return;
    const controller = new AbortController();
    fetchPlan(defaultProfile, controller.signal).then(result => {
      setTrip({ request: defaultProfile, result, completed: [], locked: [] });
    }).catch(failure => {
      if (failure.name !== 'AbortError') {
        setError({ area: 'setup', message: failure.message });
        setMobileView('setup');
      }
    }).finally(() => {
      if (!controller.signal.aborted) setPending('');
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (trip) {
      try {
        localStorage.setItem(tripKey, JSON.stringify(trip));
      } catch {
        // The current trip remains available in this tab.
      }
    }
  }, [trip]);

  useEffect(() => {
    if (preview) {
      previewTitle.current?.focus({ preventScroll: true });
      scrollToSection(previewTitle.current, 'nearest');
    }
  }, [preview]);

  useEffect(() => {
    if (change) {
      changeTitle.current?.focus({ preventScroll: true });
      scrollToSection(changeTitle.current, 'center');
    }
  }, [change]);

  const activeRoute = findRoute(trip?.result);
  const draftRoute = findRoute(preview?.result);
  const routes = trip?.result.routes || [];
  const days = activeRoute?.days || [];
  const inProgress = Boolean(trip?.request.progress);
  const plannedDistance = inProgress ? days.reduce((sum, item) => sum + item.distanceKm, 0) : activeRoute?.distanceKm;
  const day = days.find(item => item.day === dayNumber) || days[0];
  const activeStops = routeStops(activeRoute);
  const completed = trip?.completed || [];
  const locked = trip?.locked || [];
  const archivedStops = completed.filter(stop => !activeStops.some(item => item.id === stop.id && item.day === stop.day));
  const hotel = day?.stops.find(stop => stop.kind === 'HOTEL');
  const hotelIsLocked = hotel && locked.some(item => item.hotelId === hotel.id && item.day === day.day);
  const hotelList = shortlist?.day === day?.day ? shortlist : null;
  const visibleMapRoute = draftRoute || activeRoute;
  const visibleMapRoutes = preview?.result.routes || routes;
  const visibleMapStops = routeStops(visibleMapRoute).map(stop => ({
    ...stop,
    completed: completed.some(item => item.id === stop.id && item.day === stop.day),
  }));
  const busy = Boolean(pending);

  function chooseDay(number) {
    setDayNumber(number);
    setFocusedStop(null);
    setHotelDay(null);
    setShortlist(null);
  }

  async function requestPlan(request, area, receive) {
    setPending(area);
    setError(null);
    try {
      receive(await fetchPlan(request));
    } catch (failure) {
      setError({ area, message: failure.message });
    } finally {
      setPending('');
    }
  }

  function acceptPlan(result, request) {
    setTrip({ request, result, completed, locked });
    setForm(request);
    setPreview(null);
    setChange(null);
    setShortlist(null);
    setHotelDay(null);
    setFocusedStop(null);
    setDayNumber(findRoute(result)?.days[0]?.day || 1);
    setMobileView('trip');
    setError(null);
  }

  function requestRevision(request, area = 'workspace') {
    const payload = { ...request, lockedHotels: locked };
    setPreview(null);
    requestPlan(payload, area, result => {
      setPreview({ result, request: payload });
      setMobileView('trip');
    });
  }

  function generate(event) {
    event.preventDefault();
    const profile = profileFromForm(form);
    if (!trip) {
      requestPlan(profile, 'setup', result => acceptPlan(result, profile));
      return;
    }
    const { routeId, hotelId, hotelDay, ...remainder } = trip.request;
    const sameBand = profile.hotelBand === trip.request.hotelBand;
    const booking = sameBand && hotelId && (remainder.progress?.day || 1) <= hotelDay ? { hotelId, hotelDay } : {};
    if (completed.length) {
      openChange(null, activeRoute?.id, profile);
      return;
    }
    requestRevision({ ...remainder, ...profile, ...booking }, 'setup');
  }

  function selectRoute(routeId) {
    if (routeId === activeRoute?.id || !trip) return;
    const { waypointId, hotelId, hotelDay, progress, ...request } = trip.request;
    if (progress || completed.length) {
      openChange(null, routeId);
      return;
    }
    requestRevision({ ...request, routeId });
  }

  function toggleCompleted(stop) {
    setTrip(current => {
      const includesStop = item => item.id === stop.id && item.day === stop.day;
      return {
        ...current,
        completed: current.completed.some(includesStop) ? current.completed.filter(item => !includesStop(item)) : [...current.completed, stop],
      };
    });
    setPreview(null);
  }

  function toggleLock(stop) {
    const includesHotel = item => item.hotelId === stop.id && item.day === stop.day;
    const nextLocked = locked.some(includesHotel)
      ? locked.filter(item => !includesHotel(item))
      : [...locked, { hotelId: stop.id, day: stop.day }];
    const request = { ...trip.request, lockedHotels: nextLocked };
    setTrip(current => ({ ...current, request, locked: nextLocked }));
    setPreview(null);
    requestPlan({ ...request, routeId: activeRoute.id }, 'workspace', result => {
      setTrip(current => ({
        ...current,
        result: {
          ...result,
          routes: result.routes.map(route => route.id === activeRoute.id ? activeRoute : route),
          selectedRouteId: activeRoute.id,
        },
      }));
    });
  }

  function openChange(skippedStop = null, routeId = activeRoute?.id, profile = null) {
    const savedProgress = trip.request.progress;
    const last = [...completed].filter(stop => activeRoute?.points.some(point => point.id === stop.pointId))
      .sort((first, second) => second.day - first.day || second.arrivalMinutes - first.arrivalMinutes)[0];
    const lastIsCurrent = last && (!savedProgress || last.day > savedProgress.day || (
      last.day === savedProgress.day && activeRoute.points.findIndex(point => point.id === last.pointId)
        >= activeRoute.points.findIndex(point => point.id === savedProgress.pointId)
    ));
    const point = (lastIsCurrent ? last : savedProgress) || skippedStop;
    const target = routes.find(route => route.id === routeId);
    const waypoint = target?.waypoints.find(item => item.id === trip.request.waypointId);
    const currentIndex = target?.points.findIndex(item => item.id === point?.pointId) ?? -1;
    const waypointIndex = target?.points.findIndex(item => item.id === waypoint?.pointId) ?? -1;
    const isOvernight = point?.kind === 'HOTEL';
    const isRefuel = point?.kind === 'FUEL';
    setPreview(null);
    setError(null);
    setMobileView('trip');
    setChange({
      routeId,
      profile,
      waypointId: routeId === activeRoute?.id && (waypointIndex < 0 || currentIndex <= waypointIndex) ? waypoint?.id || '' : '',
      skippedStop,
      underway: Boolean(point),
      pointId: target?.points.some(item => item.id === point?.pointId) ? point.pointId : '',
      day: (point?.day || day?.day || 1) + (isOvernight ? 1 : 0),
      remainingRangeKm: skippedStop || (profile && profile.vehicle !== trip.request.vehicle) ? '' : isRefuel ? trip.request.fullRangeKm : point?.remainingRangeKm ?? point?.rangeOnArrivalKm ?? '',
      drivingTodayMinutes: isOvernight ? 0 : point?.drivingTodayMinutes ?? 0,
      drivingSinceBreakMinutes: isOvernight || point?.resetsBreak ? 0 : point?.drivingSinceBreakMinutes ?? 0,
    });
  }

  function previewChange(details) {
    const { progress, hotelId, hotelDay, waypointId, skippedStopIds, ...request } = trip.request;
    const sameBand = !details.profile || details.profile.hotelBand === trip.request.hotelBand;
    const hotelAhead = !details.underway || Number(details.day) <= hotelDay;
    const preserveHotel = sameBand && details.routeId === activeRoute?.id && hotelId && hotelAhead ? { hotelId, hotelDay } : {};
    const next = { ...request, ...details.profile, ...preserveHotel, routeId: details.routeId };
    if (details.waypointId) next.waypointId = details.waypointId;
    if (details.skippedStop) next.skippedStopIds = [...new Set([...(skippedStopIds || []), details.skippedStop.id])];
    else if (skippedStopIds?.length) next.skippedStopIds = skippedStopIds;
    if (details.underway) next.progress = {
      pointId: details.pointId,
      day: Number(details.day),
      remainingRangeKm: Number(details.remainingRangeKm),
      drivingTodayMinutes: Number(details.drivingTodayMinutes),
      drivingSinceBreakMinutes: Number(details.drivingSinceBreakMinutes),
    };
    requestRevision(next, 'change');
  }

  function switchHotelBand(band) {
    if (band === trip.request.hotelBand) {
      setShortlist(null);
      return;
    }
    const { hotelId, hotelDay, ...request } = trip.request;
    requestPlan({ ...request, routeId: activeRoute.id, hotelBand: band, hotelId: hotel.id, hotelDay: day.day, lockedHotels: locked }, 'hotel', result => {
      const route = findRoute(result);
      const overnight = route?.days.find(item => item.day === day.day);
      setShortlist({ band, day: day.day, options: overnight?.hotelOptions || [], message: overnight?.hotelOptionsMessage || route?.conflicts[0]?.message });
    });
  }

  function previewHotel(hotelId) {
    requestRevision({ ...trip.request, routeId: activeRoute.id, hotelBand: hotelList?.band || trip.request.hotelBand, hotelId, hotelDay: day.day }, 'hotel');
  }

  function selectMapStop(id) {
    setFocusedStop(id);
    const stop = activeStops.find(item => item.id === id);
    if (stop && !preview) setDayNumber(stop.day);
  }

  function showStopOnMap(id) {
    setFocusedStop(id);
    scrollToSection(mapSurface.current, 'start');
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="wordmark"><span className="wordmark-icon"><Icon name="logo" size={24} /></span> Hindmap</div>
          <div className="header-actions"><span className="demo-label"><Icon name="layers" size={14} /> Demo routes</span></div>
        </div>
      </header>
      <main className="app-main">
        <section className="page-heading" aria-labelledby="trip-title">
          <div className="hero-inner">
            <div className="hero-route">
              <h1 id="trip-title" className="page-title" aria-label="Delhi to Leh"><span>Delhi</span><Icon name="arrow" size={44} /><span>Leh</span></h1>
              <p className="page-description">Plan fuel stops, breaks, and overnight stays.</p>
            </div>
            {activeRoute && (
              <div className="hero-details">
                {activeRoute.feasible && (
                  <dl className="hero-stats" aria-label="Current plan summary">
                    <div className="hero-stat">
                      <dt>{inProgress ? 'Distance left' : 'Distance'}</dt>
                      <dd>{formatNumber(plannedDistance)} <span>km</span></dd>
                    </div>
                    <div className="hero-stat">
                      <dt>{inProgress ? 'Driving left' : 'Driving'}</dt>
                      <dd>{formatTime(activeRoute.drivingMinutes)}</dd>
                    </div>
                    <div className="hero-stat">
                      <dt>{inProgress ? 'Days left' : 'Travel days'}</dt>
                      <dd>{days.length}</dd>
                    </div>
                  </dl>
                )}
                <button className="secondary-button page-action" type="button" disabled={busy} onClick={() => openChange()}><Icon name="change" size={17} /> Change plan</button>
              </div>
            )}
          </div>
        </section>
        <div className="mobile-view-switch" role="group" aria-label="Planner view">
          <button type="button" className={`day-tab${mobileView === 'trip' ? ' is-selected' : ''}`} aria-pressed={mobileView === 'trip'} onClick={() => setMobileView('trip')}>Map &amp; itinerary</button>
          <button type="button" className={`day-tab${mobileView === 'setup' ? ' is-selected' : ''}`} aria-pressed={mobileView === 'setup'} onClick={() => setMobileView('setup')}>Trip setup</button>
        </div>
        <div className="planner-layout" data-mobile-view={mobileView}>
          <div className="workspace">
            <div className="map-frame" ref={mapSurface}>
              <div className="map-heading">
                <h2>Route map</h2>
                {visibleMapRoute && (
                  <span className="map-status" data-preview={Boolean(preview)} role="status">
                    <Icon name={preview ? 'change' : 'route'} size={15} />
                    {preview ? `Preview ${visibleMapRoute.name.replace(/^Via /, 'via ')}` : visibleMapRoute.name}
                  </span>
                )}
              </div>
              <RouteMap routes={visibleMapRoutes} activeRouteId={visibleMapRoute?.id} stops={visibleMapStops} focusedStopId={focusedStop} selectedDay={preview ? null : day?.day} isPreview={Boolean(preview)} onSelectStop={selectMapStop} />
            </div>
            <RouteOptions routes={routes} activeId={activeRoute?.id} proposedRoute={draftRoute} recommendedId={trip?.result.recommendedRouteId} onSelect={selectRoute} busy={busy} />
            {error?.area === 'workspace' && <p className="form-feedback" role="alert"><Icon name="warning" size={15} />{error.message}</p>}
            {change && (
              <div>
                <ChangeForm key={`${change.routeId}-${change.skippedStop?.id ?? ''}-${Boolean(change.profile)}`} routes={routes} activeRouteId={activeRoute?.id} initial={change} fullRange={change.profile?.fullRangeKm || trip.request.fullRangeKm} onSubmit={previewChange} onClose={() => setChange(null)} busy={busy} titleRef={changeTitle} />
                {error?.area === 'change' && <p className="form-feedback" role="alert"><Icon name="warning" size={15} />{error.message}</p>}
              </div>
            )}
            {preview && <Preview preview={preview} previous={activeRoute} completed={completed} onApply={() => acceptPlan(preview.result, preview.request)} onDiscard={() => setPreview(null)} titleRef={previewTitle} />}
            <section className="itinerary-panel" aria-labelledby="itinerary-title">
              <div className="itinerary-heading">
                <div className="panel-heading">
                  <span className="panel-heading-icon"><Icon name="calendar" size={18} /></span>
                  <h2 id="itinerary-title">Itinerary</h2>
                </div>
                {day && <div className="day-switcher" aria-label="Itinerary day">
                  {days.map(item => <button key={item.day} type="button" className={`day-tab${item.day === day.day ? ' is-selected' : ''}`} aria-pressed={item.day === day.day} onClick={() => chooseDay(item.day)}>Day {item.day}</button>)}
                </div>}
              </div>
              {!activeRoute && <p className="itinerary-empty" role="status">{pending === 'initial' ? 'Planning your demo trip…' : 'Generate a plan to see each day’s stops and driving time.'}</p>}
              <ConflictList route={activeRoute} />
              {day && (
                <div className="day-content" key={`${activeRoute.id}-${day.day}`}>
                  <div className="day-overview">
                    <h3>{day.from} <Icon name="arrow" size={17} /> {day.to}</h3>
                    <div className="day-stats">
                      <span><Icon name="distance" size={15} />{formatNumber(day.distanceKm)} km</span>
                      <span><Icon name="clock" size={15} />{formatTime(day.drivingMinutes)} driving</span>
                      <span>{formatTime(day.elapsedMinutes)} elapsed</span>
                    </div>
                  </div>
                  <StopList stops={day.stops} completed={completed} locked={locked} focusedId={focusedStop} onFocus={showStopOnMap} onComplete={toggleCompleted} onLock={toggleLock} onSkip={openChange} busy={busy} />
                  {hotel && (
                    <div className="hotel-section">
                      <button className="text-button" type="button" aria-expanded={hotelDay === day.day} onClick={() => setHotelDay(hotelDay === day.day ? null : day.day)}>
                        <Icon name="hotel" size={16} /> {hotelDay === day.day ? 'Hide overnight options' : 'View overnight options'} <Icon name="chevron" size={15} />
                      </button>
                      {hotelDay === day.day && <HotelChoices hotel={hotel} options={hotelList?.options || day.hotelOptions || []} message={hotelList?.message || day.hotelOptionsMessage} band={hotelList?.band || trip.request.hotelBand} booked={hotelIsLocked} onBand={switchHotelBand} onSelect={previewHotel} busy={busy} loading={pending === 'hotel'} />}
                      {error?.area === 'hotel' && <p className="form-feedback" role="alert"><Icon name="warning" size={15} />{error.message}</p>}
                    </div>
                  )}
                </div>
              )}
              {archivedStops.length > 0 && (
                <div className="trip-history">
                  <h3>Completed stops</h3>
                  <ul>{archivedStops.map(stop => <li key={`${stop.id}-${stop.day}`}><Icon name="check" size={15} /> {stop.name} · Day {stop.day}</li>)}</ul>
                </div>
              )}
            </section>
            {trip && <p className="dataset-note"><Icon name="info" size={15} /> Illustrative route and stop data. {trip.result.source} · Checked {trip.result.checkedDate}</p>}
          </div>
          <TripSetup form={form} onChange={values => setForm(current => ({ ...current, ...values }))} onSubmit={generate} busy={busy} planning={pending === 'setup' || pending === 'initial'} error={error?.area === 'setup' ? error.message : null} />
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Planner />);
