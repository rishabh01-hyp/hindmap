import { useState } from 'react';

export const defaultProfile = {
  origin: 'Delhi',
  destination: 'Leh',
  vehicle: 'MOTORCYCLE',
  fullRangeKm: 280,
  currentRangeKm: 240,
  reserveKm: 30,
  maxContinuousMinutes: 150,
  maxDailyMinutes: 540,
  hotelBand: 'MID_RANGE',
  parkingPreferred: true,
};

const vehicles = [
  { id: 'MOTORCYCLE', label: 'Motorcycle', icon: 'bike', full: 280, current: 240 },
  { id: 'PETROL_CAR', label: 'Petrol car', icon: 'car', full: 420, current: 390 },
  { id: 'DIESEL_CAR', label: 'Diesel car', icon: 'diesel', full: 520, current: 490 },
];

const bands = [
  { value: 'BUDGET', label: 'Budget' },
  { value: 'MID_RANGE', label: 'Mid-range' },
  { value: 'PREMIUM', label: 'Premium' },
];

export const stopLabels = {
  START: 'Start', FUEL: 'Refuel', REST: 'Rest break', HOTEL: 'Overnight',
  WAYPOINT: 'Waypoint', DESTINATION: 'Destination',
};

export const stopIcons = {
  START: 'pin', FUEL: 'fuel', REST: 'coffee', HOTEL: 'hotel',
  WAYPOINT: 'pin', DESTINATION: 'flag',
};

const paths = {
  logo: <><path d="m2 19 6.5-10 3 4L15 6l7 13Z"/><path d="m12.8 10 2.2 2 1.45-1"/></>,
  route: <><circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h8a3 3 0 1 1 0 6H9a3 3 0 1 0 0 6h8"/></>,
  settings: <><path d="M4 7h3m4 0h9M4 17h9m4 0h3"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></>,
  pin: <><path d="M19 10a7 7 0 1 0-14 0c0 5 7 10 7 10s7-5 7-10Z"/><circle cx="12" cy="10" r="2"/></>,
  bike: <><circle cx="5" cy="16" r="3"/><circle cx="19" cy="16" r="3"/><path d="m4 16 4-6h7m-2-4h3l3 10M8 10l2.5 6H14"/></>,
  car: <><path d="M5 17v2m14-2v2M4 16v-4l2-5a2 2 0 0 1 2-1h8a2 2 0 0 1 2 1l2 5v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Zm0-4h16M7.5 14.5h1m7 0h1"/></>,
  diesel: <><path d="M4 17v2m16-2v2M3 16v-5l3-5h10l4 5h1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm0-5h18m-14.5 3.5h1m9 0h1"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  diagonal: <path d="M6 18 18 6M8 6h10v10"/>,
  fuel: <><path d="M4 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3 20h11M4 10h9m0 3h2a2 2 0 0 1 2 2v3a2 2 0 0 0 4 0v-7l-3-3m2 4h-2a1 1 0 0 1-1-1V9"/></>,
  coffee: <><path d="M3 10h13v4a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-4Zm13 1h2a2 2 0 0 1 0 4h-2M3 21h17M7 7V4m5 3V4"/></>,
  hotel: <><path d="M3 17v3m18-3v3M3 6v11h18v-4a2 2 0 0 0-2-2h-8v6m-8-4h8"/><path d="M6 10.5h2"/></>,
  flag: <path d="M5 21V4m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></>,
  unlock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8-1m-4 9v2"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  distance: <><path d="M4 17h16M4 17l3-3m-3 3 3 3m13-3-3-3m3 3-3 3M4 10l3-3 3 2 4-5 5 6"/></>,
  calendar: <><rect x="4" y="6" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v5m8-5v5m-7 7h2m2 0h2"/></>,
  check: <path d="m5 12 4 4 10-10"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  warning: <><path d="m12 4 9 16H3ZM12 10v4m0 3h.01"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  change: <><path d="M4 7h12m-3-3 3 3-3 3m7 7H8m3-3-3 3 3 3"/><path d="M6 7H4a2 2 0 0 0-2 2v2m16 6h2a2 2 0 0 0 2-2v-2"/></>,
  skip: <><path d="m5 6 10 6-10 6V6Zm14 0v12"/></>,
  layers: <><path d="m12 4 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/></>,
};

export function Icon({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function formatTime(minutes) {
  const rounded = Math.round(minutes ?? 0);
  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return hours && remainder ? `${hours}h ${remainder}m` : hours ? `${hours}h` : `${remainder}m`;
}

export const formatNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format;
export const formatPrice = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format;

export function NumberField({ label, value, onChange, unit, min = 0, max, step = 1, ...inputProps }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="field-input">
        <input required type="number" value={value} min={min} max={max} step={step} onChange={event => onChange(event.target.value)} {...inputProps} />
        {unit && <span className="field-unit">{unit}</span>}
      </span>
    </label>
  );
}

export function SelectField({ label, value, onChange, options, icon, ...selectProps }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className={`field-input select-input${icon ? ' has-icon' : ''}`}>
        {icon && <span className="field-icon"><Icon name={icon} size={15} /></span>}
        <select value={value} onChange={event => onChange(event.target.value)} {...selectProps}>
          {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <Icon name="chevron" size={14} />
      </span>
    </label>
  );
}

export function TripSetup({ form, onChange, onSubmit, busy, planning, error }) {
  const set = key => value => onChange({ [key]: value });
  return (
    <aside className="setup-panel" aria-labelledby="setup-title">
      <div className="panel-heading">
        <span className="panel-heading-icon"><Icon name="settings" size={18} /></span>
        <h2 id="setup-title">Trip setup</h2>
      </div>
      <form className="trip-form" onSubmit={onSubmit}>
        <div className="form-section endpoints">
          <SelectField label="Start" icon="pin" value={form.origin} onChange={set('origin')} options={[{ value: 'Delhi', label: 'Delhi' }]} />
          <SelectField label="Destination" icon="flag" value={form.destination} onChange={set('destination')} options={[{ value: 'Leh', label: 'Leh, Ladakh' }]} />
        </div>
        <fieldset className="form-section">
          <legend>Vehicle</legend>
          <div className="vehicle-options">
            {vehicles.map(vehicle => (
              <label key={vehicle.id} className={`vehicle-option${form.vehicle === vehicle.id ? ' is-selected' : ''}`}>
                <input type="radio" name="vehicle" value={vehicle.id} checked={form.vehicle === vehicle.id} onChange={() => onChange({ vehicle: vehicle.id, fullRangeKm: vehicle.full, currentRangeKm: vehicle.current })} />
                <Icon name={vehicle.icon} size={23} />
                <span>{vehicle.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="form-section">
          <legend>Fuel range</legend>
          <div className="field-grid">
            <NumberField label="Full tank" unit="km" min={1} max={2000} value={form.fullRangeKm} onChange={set('fullRangeKm')} />
            <NumberField label="Current range" unit="km" max={form.fullRangeKm || undefined} value={form.currentRangeKm} onChange={set('currentRangeKm')} />
            <NumberField label="Reserve" unit="km" max={form.fullRangeKm || undefined} value={form.reserveKm} onChange={set('reserveKm')} />
          </div>
        </fieldset>
        <fieldset className="form-section">
          <legend>Driving limits</legend>
          <div className="field-grid">
            <NumberField label="Between breaks" unit="min" min={1} max={1440} value={form.maxContinuousMinutes} onChange={set('maxContinuousMinutes')} />
            <NumberField label="Per day" unit="hrs" min={0.25} max={24} step="any" value={form.dailyHours ?? form.maxDailyMinutes / 60} onChange={set('dailyHours')} />
          </div>
        </fieldset>
        <div className="form-section stay-preferences">
          <SelectField label="Hotel preference" icon="hotel" value={form.hotelBand} onChange={set('hotelBand')} options={bands} />
          <label className="checkbox-field">
            <input type="checkbox" checked={form.parkingPreferred} onChange={event => set('parkingPreferred')(event.target.checked)} />
            Prefer on-site parking
          </label>
        </div>
        {error && <p className="form-feedback" role="alert"><Icon name="warning" size={15} />{error}</p>}
        <button type="submit" className="primary-button generate-button" disabled={busy}>
          <Icon name="route" size={17} />
          {planning ? 'Planning…' : 'Generate plan'}
          <Icon name="arrow" size={16} />
        </button>
      </form>
    </aside>
  );
}

export function RouteOptions({ routes, activeId, proposedRoute, recommendedId, onSelect, busy }) {
  if (!routes.length) return null;
  return (
    <section className="route-options" aria-label="Compare routes">
      {routes.map(route => {
        const selected = route.id === activeId;
        const proposed = route.id === proposedRoute?.id;
        const displayed = proposed ? proposedRoute : route;
        return (
          <article key={route.id} className={`route-card${selected ? ' is-selected' : ''}${proposed ? ' is-proposed' : ''}`}>
            <span className="route-card-mark"><Icon name={proposed ? 'change' : 'route'} size={19} /></span>
            <span className="route-card-body">
              <span className="route-card-title">
                <strong>{displayed.name}</strong>
                {proposed && <span className="proposed-label">Preview</span>}
                {selected && proposedRoute && !proposed && <span className="active-route-label">Active plan</span>}
                {!proposedRoute && route.id === recommendedId && <span className="recommended-label"><Icon name="check" size={12} /> Recommended</span>}
                {!displayed.feasible && <span className="route-conflict-label">Conflict</span>}
              </span>
              <span className="route-card-stats"><span>{formatNumber(displayed.distanceKm)} km</span>{' '}<span>{formatTime(displayed.drivingMinutes)} driving</span></span>
              <span className="route-card-reason">{displayed.reason}</span>
            </span>
            <button className="route-card-arrow" type="button" aria-label={`Select route ${route.name.replace(/^Via /, 'via ')}`} aria-pressed={selected} onClick={() => onSelect(route.id)} disabled={busy}><Icon name="diagonal" size={15} /></button>
          </article>
        );
      })}
    </section>
  );
}

export function StopList({ stops, completed, locked, focusedId, onFocus, onComplete, onLock, onSkip, busy }) {
  return (
    <ol className="stop-list">
      {stops.map(stop => {
        const done = completed.some(item => item.id === stop.id && item.day === stop.day);
        const booked = locked.some(item => item.hotelId === stop.id && item.day === stop.day);
        const actionable = stop.kind !== 'START';
        return (
          <li id={`stop-${stop.id}`} className={`stop-row stop-kind-${stop.kind.toLowerCase()}${done ? ' is-complete' : ''}${focusedId === stop.id ? ' is-focused' : ''}`} key={stop.id}>
            <button type="button" className="stop-icon" aria-label={`Show ${stop.name} on map`} aria-pressed={focusedId === stop.id} onClick={() => onFocus(stop.id)}>
              <Icon name={done ? 'check' : stopIcons[stop.kind] || 'pin'} size={18} />
            </button>
            <div className="stop-detail">
              <span className="stop-kind">{stopLabels[stop.kind] || 'Stop'}{done && ' · Completed'}{booked && ' · Booked'}</span>
              <h4>{stop.name}</h4>
              <p>{stop.reason}</p>
              {(stop.kind === 'FUEL' || stop.kind === 'REST') && <span className="stop-meta">{stop.durationMinutes} min stop{stop.kind === 'FUEL' && ` · ${formatNumber(stop.rangeOnArrivalKm)} km on arrival`}</span>}
            </div>
            <div className="stop-actions">
              <span className="stop-timing">{stop.arrivalMinutes > 0 ? `+${formatTime(stop.arrivalMinutes)}` : 'Start'}</span>
              {actionable && <button className="icon-button" type="button" title={done ? 'Undo completion' : 'Mark complete'} aria-label={`${done ? 'Undo completion of' : 'Mark complete'} ${stop.name}`} aria-pressed={done} disabled={busy} onClick={() => onComplete(stop)}><Icon name="check" size={15} /></button>}
              {stop.kind === 'HOTEL' && <button className="icon-button" type="button" title={booked ? 'Remove booking lock' : 'Lock booking'} aria-label={`${booked ? 'Remove booking lock' : 'Lock booking'} at ${stop.name}`} aria-pressed={booked} disabled={busy} onClick={() => onLock(stop)}><Icon name={booked ? 'lock' : 'unlock'} size={15} /></button>}
              {(stop.kind === 'FUEL' || stop.kind === 'REST') && !done && <button className="icon-button" type="button" title="Skip stop" aria-label={`Skip ${stop.name}`} disabled={busy} onClick={() => onSkip(stop)}><Icon name="skip" size={15} /></button>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function HotelChoices({ options, hotel, band, booked, onBand, onSelect, busy, loading, message }) {
  return (
    <section className="hotel-options">
      <div className="hotel-heading">
        <h4>Overnight options</h4>
        <SelectField label="Price band" value={band} onChange={onBand} options={bands} disabled={busy || booked} />
      </div>
      {booked ? <p className="hotel-note"><Icon name="lock" size={14} /> Booking locked to this day. Remove the lock to change hotels.</p> : (
        <>
          {loading && <p className="hotel-note" role="status">Checking overnight options…</p>}
          {options.length ? options.map(option => (
            <div key={option.id} className="hotel-card">
              <div><strong>{option.name}</strong><p>{formatPrice(option.indicativePriceInr)} indicative · {formatNumber(option.accessKm)} km off route{option.parking && ' · Parking'}</p></div>
              {option.id === hotel.id ? <span className="active-hotel-label">In this plan</span> : <button className="secondary-button" type="button" onClick={() => onSelect(option.id)} disabled={busy}>Preview stay</button>}
            </div>
          )) : <p className="hotel-note">{message || 'No hotels match this price band for this overnight town.'}</p>}
          <p className="hotel-note">Prices are indicative. Room availability is unverified.</p>
        </>
      )}
    </section>
  );
}

export function ConflictList({ route }) {
  if (!route || route.feasible) return null;
  return (
    <div className="conflicts" role="alert">
      <div className="conflict-heading"><Icon name="warning" size={18} /><strong>Route conflicts</strong></div>
      <ul>{(route.conflicts?.length ? route.conflicts : [{ message: route.reason }]).map(({ code, message }) => <li key={`${code}-${message}`}>{message}</li>)}</ul>
    </div>
  );
}

export function ChangeForm({ routes, activeRouteId, initial, fullRange, onSubmit, onClose, busy, titleRef }) {
  const [details, setDetails] = useState(initial);
  const route = routes.find(item => item.id === details.routeId);
  const waypoint = route?.waypoints.find(item => item.id === details.waypointId);
  const update = changes => setDetails(current => ({ ...current, ...changes }));
  const field = key => value => update({ [key]: value });
  const selectRoute = routeId => {
    const target = routes.find(item => item.id === routeId);
    const sharedPoint = target?.points.some(point => point.id === details.pointId);
    update({ routeId, waypointId: '', pointId: sharedPoint ? details.pointId : '' });
  };
  return (
    <section className="change-panel" aria-labelledby="change-title">
      <div className="panel-heading">
        <span className="panel-heading-icon"><Icon name="change" size={18} /></span>
        <h2 tabIndex={-1} ref={titleRef} id="change-title">{details.skippedStop ? 'Skip a stop' : 'Change plan'}</h2>
        <button type="button" className="icon-button panel-close" aria-label="Close changes" onClick={onClose} disabled={busy}><Icon name="close" /></button>
      </div>
      <form onSubmit={event => { event.preventDefault(); onSubmit(details); }}>
        {details.skippedStop && <p className="change-description">Skipping {details.skippedStop.name}. Enter the range you have now to find the next compatible stop.</p>}
        {details.profile && <p className="change-description">Confirm your position and remaining range to use your updated trip settings.</p>}
        <div className="field-grid">
          <SelectField label="Route" value={details.routeId} onChange={selectRoute} options={routes.map(item => ({ value: item.id, label: item.name }))} disabled={Boolean(details.skippedStop)} />
          <SelectField label="Detour" value={details.waypointId} onChange={field('waypointId')} options={[{ value: '', label: 'No detour' }, ...(route?.waypoints || []).map(item => ({ value: item.id, label: item.name }))]} />
        </div>
        {waypoint && <p className="change-description">{waypoint.description}</p>}
        <label className="checkbox-field">
          <input type="checkbox" checked={details.underway} disabled={Boolean(details.skippedStop)} onChange={event => update({ underway: event.target.checked })} />
          Trip is underway
        </label>
        {details.underway && (
          <div className="field-grid progress-fields">
            <SelectField label="Current position" required value={details.pointId} onChange={field('pointId')} options={[{ value: '', label: 'Choose a location' }, ...(route?.points || []).map(point => ({ value: point.id, label: point.name }))]} />
            <NumberField label="Current day" unit="day" min={1} max={30} value={details.day} onChange={field('day')} />
            <NumberField label="Remaining range" unit="km" max={fullRange} value={details.remainingRangeKm} onChange={field('remainingRangeKm')} />
            <NumberField label="Driving today" unit="min" max={1440} value={details.drivingTodayMinutes} onChange={field('drivingTodayMinutes')} />
            <NumberField label="Since last break" unit="min" max={details.drivingTodayMinutes || 0} value={details.drivingSinceBreakMinutes} onChange={field('drivingSinceBreakMinutes')} />
          </div>
        )}
        {route?.id !== activeRouteId && details.underway && !details.pointId && <p className="change-description">Choose your current position on {route.name} to preview this route.</p>}
        <button type="submit" className="primary-button" disabled={busy}><Icon name="arrow" size={16} /> Preview changes</button>
      </form>
    </section>
  );
}
