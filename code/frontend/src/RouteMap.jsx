import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import reliefUrl from './himalayan-relief.webp';
import './route-map.css';

const EARTH_CIRCUMFERENCE_KM = 40075;
const MAX_ZOOM = 3.5;
const MIN_ZOOM = 0.85;
const CENTERED = { zoom: 1, x: 0, y: 0 };
const TRACE_DURATION = 680;
const CAMERA_DURATION = 230;
const MAP_PALETTE = {
  surface: '#111b22',
  terrainGrade: '#74898d',
  grid: '#d8e7e718',
  activeRoute: '#ff8a61',
  activeTrail: '#a95942',
  alternateRoute: '#899d9f',
  routeEdge: '#141e22',
  traceHead: '#ffdec1',
  labelEdge: '#131d23e6',
  regionLabel: '#a1b5bb',
  townDot: '#b0c1c3',
  townLabel: '#cfdbda',
};

// The image is a Web Mercator crop of zoom-7 Mapzen terrain tiles with Natural
// Earth 5.1.2 roads, rivers and lakes overlaid. Keep its geographic bounds here
// so route lines, relief and the scale bar stay aligned as the map moves.
const RELIEF_BOUNDS = [[66, 39.75], [88, 23.5]];

const TOWNS = [
  ['Srinagar', 74.797, 34.084, 'left'],
  ['Kargil', 76.135, 34.553, 'right'],
  ['Jammu', 74.857, 32.726, 'left'],
  ['Manali', 77.188, 32.239, 'right'],
  ['Chandigarh', 76.779, 30.733, 'left'],
  ['Amritsar', 74.872, 31.634, 'left'],
  ['Pathankot', 75.65, 32.264, 'left'],
  ['Ludhiana', 75.857, 30.901, 'left'],
  ['Shimla', 77.174, 31.105, 'right'],
  ['Dehradun', 78.033, 30.316, 'right'],
  ['Keylong', 77.032, 32.571, 'right'],
  ['Sarchu', 77.608, 32.91, 'right'],
  ['Sonamarg', 75.296, 34.303, 'right'],
  ['Hoshiarpur', 75.912, 31.527, 'right', 1.4],
  ['Kullu', 77.11, 31.959, 'right', 1.4],
  ['Pang', 77.966, 33.141, 'right', 1.5],
  ['Palampur', 76.538, 32.11, 'left', 1.6],
  ['Rupnagar', 76.530, 30.968, 'left', 1.6],
  ['Rohtak', 76.607, 28.895, 'left', 1.8],
  ['Patiala', 76.387, 30.341, 'left', 1.8],
  ['Karnal', 76.991, 29.685, 'right', 1.8],
];

const REGIONS = [
  ['LADAKH', 77.84, 34.77, 0],
  ['HIMALAYAS', 79.80, 32.12, 0.35],
  ['PUNJAB', 74.57, 30.54, 0],
  ['HARYANA', 75.96, 29.56, 0],
  ['UTTARAKHAND', 79.24, 29.51, 0.18],
  ['HIMACHAL PRADESH', 78.45, 31.58, 0],
  ['JAMMU & KASHMIR', 73.7, 34.54, 0],
];

const KIND_LABELS = {
  START: 'Departure',
  DESTINATION: 'Arrival',
  FUEL: 'Fuel stop',
  REST: 'Rest break',
  HOTEL: 'Overnight stay',
  WAYPOINT: 'Waypoint',
};

const GLYPHS = {
  terrain: <><path d="m1.5 12.5 4.1-7 3.8 7M8.2 10l2.1-4 4.2 6.5"/><path d="m4.5 7.4 1.1 1.5 1.1-1.4"/></>,
  plus: <path d="M8 3v10M3 8h10"/>,
  minus: <path d="M3 8h10"/>,
  fit: <><path d="M5.5 2.5h-3v3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3"/><circle cx="8" cy="8" r="1.6"/></>,
  north: <path d="M8 1.8 12.5 13 8 10.1 3.5 13 8 1.8Z"/>,
  fuel: <><path d="M2.5 14V3.6c0-.6.5-1.1 1.1-1.1h4.8c.6 0 1.1.5 1.1 1.1V14M2.5 7h7M1.5 14h9m-1-4H11v2a1.5 1.5 0 1 0 3 0V7.2a2 2 0 0 0-.6-1.4l-1.5-1.5"/><path d="m12 5.3 1.8 1.8"/></>,
  bed: <><path d="M1.8 4.5v8.2m12.4 0V7.5c0-.8-.7-1.5-1.5-1.5H7.8v3.5m-6 0h12.4"/><path d="M4.2 6.6h1.2v1.1H4.2z"/></>,
  rest: <><path d="M3.2 4.5h7.1v3.4a3.1 3.1 0 0 1-3.1 3.1h-.9a3.1 3.1 0 0 1-3.1-3.1v-3.4Zm7.1 1.2h1.5a1.5 1.5 0 1 1 0 3h-1.6M2 13h11"/></>,
  waypoint: <><path d="M3 14V2m0 1c3.5-2.8 5.4 2.6 10 0v6c-4.6 2.6-6.5-2.8-10 0"/></>,
  start: <circle cx="8" cy="8" r="3.5"/>,
  check: <path d="m3 8 3.2 3.2L13 4.5"/>,
};

function MapIcon({ name, size = 16 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none"
      stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {GLYPHS[name]}
    </svg>
  );
}

function project([longitude, latitude]) {
  return [
    (longitude + 180) / 360,
    (1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2,
  ];
}

const PROJECTED_RELIEF_BOUNDS = RELIEF_BOUNDS.map(project);

function coordinates(value) {
  const point = Array.isArray(value) ? value : value?.coordinates ?? [value?.longitude, value?.latitude];
  return Number.isFinite(point[0]) && Number.isFinite(point[1]) ? point : null;
}

function createViewport(routes, width, height, camera) {
  const extent = routes.flatMap(route => route.geometry ?? []).map(coordinates).filter(Boolean).map(project);
  const points = extent.length ? extent : [[74.8, 34.6], [77.7, 28.6]].map(project);
  const xValues = points.map(([x]) => x);
  const yValues = points.map(([, y]) => y);
  const x0 = Math.min(...xValues);
  const x1 = Math.max(...xValues);
  const y0 = Math.min(...yValues);
  const y1 = Math.max(...yValues);
  const compact = width < 560;
  const scale = Math.min(
    Math.max(1, width - (compact ? 76 : 212)) / Math.max(x1 - x0, 0.0065),
    Math.max(1, height - (compact ? 132 : 122)) / Math.max(y1 - y0, 0.0065),
  ) * camera.zoom;
  const originX = (x0 + x1) / 2 + camera.x;
  const originY = (y0 + y1) / 2 + camera.y;
  const pixel = ([x, y]) => [width / 2 + (x - originX) * scale, height / 2 + (y - originY) * scale];
  return { pixel, locate: point => pixel(project(point)), originX, originY, scale };
}

function constrainCamera(routes, width, height, camera) {
  const { originX, originY, scale } = createViewport(routes, width, height, camera);
  const [[left, top], [right, bottom]] = PROJECTED_RELIEF_BOUNDS;
  const halfWidth = width / (2 * scale);
  const halfHeight = height / (2 * scale);
  const fitX = originX - camera.x;
  const fitY = originY - camera.y;
  const minX = Math.min(0, left + halfWidth - fitX);
  const maxX = Math.max(0, right - halfWidth - fitX);
  const minY = Math.min(0, top + halfHeight - fitY);
  const maxY = Math.max(0, bottom - halfHeight - fitY);
  return {
    ...camera,
    x: Math.max(minX, Math.min(maxX, camera.x)),
    y: Math.max(minY, Math.min(maxY, camera.y)),
  };
}

function paintLabel(context, text, x, y, color, align = 'left') {
  context.textAlign = align;
  context.lineJoin = 'round';
  context.strokeStyle = MAP_PALETTE.labelEdge;
  context.lineWidth = 2.3;
  context.strokeText(text, x, y);
  context.fillStyle = color;
  context.fillText(text, x, y);
}

function strokeRoute(context, points, color, width, dash = []) {
  context.save();
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.setLineDash(dash);
  context.stroke();
  context.restore();
}

function routePixels(route, locate) {
  return (route.geometry ?? []).map(coordinates).filter(Boolean).map(locate);
}

function buildTrace(points) {
  let distance = 0;
  const distances = points.map(([x, y], index) => {
    if (index) distance += Math.hypot(x - points[index - 1][0], y - points[index - 1][1]);
    return distance;
  });
  return { points, distances, distance };
}

function visibleTrace({ points, distances, distance }, progress) {
  if (progress >= 1) return points;
  const cursor = distance * progress;
  const ahead = distances.findIndex(segment => segment > cursor);
  if (ahead < 1) return points;
  const [fromX, fromY] = points[ahead - 1];
  const [toX, toY] = points[ahead];
  const fraction = (cursor - distances[ahead - 1]) / (distances[ahead] - distances[ahead - 1]);
  return [...points.slice(0, ahead), [fromX + (toX - fromX) * fraction, fromY + (toY - fromY) * fraction]];
}

function paintRoutes(context, width, height, alternates, trace, progress) {
  context.clearRect(0, 0, width, height);
  for (const points of alternates) {
    strokeRoute(context, points, MAP_PALETTE.routeEdge, 4);
    strokeRoute(context, points, MAP_PALETTE.alternateRoute, 1.75, [5, 4.5]);
  }
  if (!trace) return;

  strokeRoute(context, trace.points, MAP_PALETTE.routeEdge, 7);
  if (progress < 1) strokeRoute(context, trace.points, MAP_PALETTE.activeTrail, 2.65);
  const points = visibleTrace(trace, progress);
  strokeRoute(context, points, MAP_PALETTE.activeRoute, 3.5);
  if (progress > 0 && progress < 1) {
    const [x, y] = points.at(-1);
    context.beginPath();
    context.arc(x, y, 3.5, 0, 2 * Math.PI);
    context.fillStyle = MAP_PALETTE.traceHead;
    context.fill();
  }
}

function prepareCanvas(canvas, width, height) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.max(1, Math.round(width * density));
  const pixelHeight = Math.max(1, Math.round(height * density));
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  context.setTransform(density, 0, 0, density, 0, 0);
  return context;
}

function paintGrid(context, viewport, width, height) {
  context.beginPath();
  for (let longitude = 66; longitude <= 88; longitude += 1) {
    const [x] = viewport.locate([longitude, 30]);
    if (x < 0 || x > width) continue;
    context.moveTo(x, 0);
    context.lineTo(x, height);
  }
  for (let latitude = 24; latitude <= 39; latitude += 1) {
    const [, y] = viewport.locate([78, latitude]);
    if (y < 0 || y > height) continue;
    context.moveTo(0, y);
    context.lineTo(width, y);
  }
  context.strokeStyle = MAP_PALETTE.grid;
  context.lineWidth = 0.8;
  context.stroke();
}

function paintMap(canvas, image, viewport, width, height, zoom, markers) {
  const context = prepareCanvas(canvas, width, height);
  if (!context) return;
  context.fillStyle = MAP_PALETTE.surface;
  context.fillRect(0, 0, width, height);

  const [northwest, southeast] = PROJECTED_RELIEF_BOUNDS.map(viewport.pixel);
  if (image?.complete && image.naturalWidth) {
    context.drawImage(image, northwest[0], northwest[1], southeast[0] - northwest[0], southeast[1] - northwest[1]);
    context.save();
    context.globalCompositeOperation = 'soft-light';
    context.fillStyle = MAP_PALETTE.terrainGrade;
    context.fillRect(northwest[0], northwest[1], southeast[0] - northwest[0], southeast[1] - northwest[1]);
    context.restore();
  }
  paintGrid(context, viewport, width, height);

  context.save();
  context.font = '600 10px system-ui, sans-serif';
  context.textBaseline = 'middle';
  context.letterSpacing = '2.35px';
  for (const [name, lon, lat, angle] of REGIONS) {
    const [x, y] = viewport.locate([lon, lat]);
    const halfLabel = context.measureText(name).width / 2;
    if (x - halfLabel < 10 || x + halfLabel > width - 10 || y < 65 || y > height - 39) continue;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    paintLabel(context, name, 0, 0, MAP_PALETTE.regionLabel, 'center');
    context.restore();
  }
  context.restore();

  context.font = '530 11px system-ui, sans-serif';
  context.textBaseline = 'middle';
  const occupied = markers.map(({ x, y, name, endpoint }) => {
    const labelWidth = endpoint ? context.measureText(name).width + 26 : 0;
    const labelOnLeft = x > width - 100;
    return {
      x0: x - 15 - (labelOnLeft ? labelWidth : 0),
      x1: x + 15 + (labelOnLeft ? 0 : labelWidth),
      y,
    };
  });
  for (const [name, longitude, latitude, side, minZoom = 0] of TOWNS) {
    if (zoom < minZoom) continue;
    const [x, y] = viewport.locate([longitude, latitude]);
    if (x < 6 || x > width - 6 || y < 40 || y > height - 39) continue;
    const textWidth = context.measureText(name).width;
    const opposite = side === 'left' ? 'right' : 'left';
    const placement = [[side, 11], [side, 24], [opposite, 11], [opposite, 24]]
      .map(([position, offset]) => {
        const labelX = x + (position === 'left' ? -offset : offset);
        const x0 = position === 'left' ? labelX - textWidth : labelX;
        return { x0, x1: x0 + textWidth, labelX, position, y };
      })
      .find(({ x0, x1 }) => x0 >= 14 && x1 <= width - 52
        && occupied.every(label => Math.abs(y - label.y) >= 15 || x0 >= label.x1 + 3 || x1 <= label.x0 - 3));
    if (!placement) continue;
    occupied.push(placement);
    context.fillStyle = MAP_PALETTE.townDot;
    context.beginPath();
    context.arc(x, y, 1.75, 0, Math.PI * 2);
    context.fill();
    paintLabel(context, name, placement.labelX, y + 0.7, MAP_PALETTE.townLabel,
      placement.position === 'left' ? 'right' : 'left');
  }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  return reduced;
}

function scaleLabel(viewport) {
  const latitude = Math.atan(Math.sinh(Math.PI * (1 - 2 * viewport.originY)));
  const kmPerPixel = EARTH_CIRCUMFERENCE_KM * Math.cos(latitude) / viewport.scale;
  const distance = [200, 100, 50, 25, 10, 5, 2, 1].find(km => km / kmPerPixel <= 78) ?? 1;
  return { distance, width: distance / kmPerPixel };
}

function durationLabel(minutes) {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  return [hours ? `${hours}h` : '', remainder ? `${remainder}m` : ''].filter(Boolean).join(' ') || '0m';
}

function markersFor(stops, activeRoute, selectedDay, viewport, width, height) {
  const geometry = activeRoute?.geometry ?? [];
  const endpoints = [
    { ...activeRoute?.points?.[0], name: activeRoute?.points?.[0]?.name ?? 'Delhi', coordinates: geometry[0], kind: 'START' },
    { ...activeRoute?.points?.at(-1), name: activeRoute?.points?.at(-1)?.name ?? 'Leh', coordinates: geometry.at(-1), kind: 'DESTINATION' },
  ];
  for (const [index, endpoint] of endpoints.entries()) {
    const stop = stops.find(stop => stop.kind === endpoint.kind);
    if (stop) endpoints[index] = { ...endpoint, ...stop, coordinates: coordinates(stop) ?? endpoint.coordinates };
    else endpoints[index] = { ...endpoint, id: null };
  }
  const intermediate = stops.filter(stop => (
    stop.kind !== 'START' && stop.kind !== 'DESTINATION' && (selectedDay == null || Number(stop.day) === Number(selectedDay))
  ));
  const result = [];
  for (const [index, stop] of [...endpoints, ...intermediate].entries()) {
    if (!coordinates(stop)) continue;
    const [x, y] = viewport.locate(coordinates(stop));
    if (x < 17 || x > width - 17 || y < 20 || y > height - 20) continue;
    const available = [[x, y], [x - 21, y - 13], [x + 21, y + 13], [x + 21, y - 13], [x - 21, y + 13]]
      .find(([left, top]) => result.every(other => Math.hypot(left - other.x, top - other.y) >= 25));
    result.push({ ...stop, x: available?.[0] ?? x, y: available?.[1] ?? y, anchorX: x, anchorY: y, endpoint: index < 2 });
  }
  return result;
}

const MARKER_GLYPH = {
  START: 'start',
  DESTINATION: 'waypoint',
  FUEL: 'fuel',
  REST: 'rest',
  HOTEL: 'bed',
  WAYPOINT: 'waypoint',
};

export default function RouteMap({
  routes = [],
  activeRouteId,
  stops = [],
  selectedDay,
  focusedStopId,
  onSelectStop,
  isPreview = false,
}) {
  const surfaceRef = useRef(null);
  const canvasRef = useRef(null);
  const routesCanvasRef = useRef(null);
  const routeTraceRef = useRef({ key: '', startedAt: 0 });
  const cameraAnimationRef = useRef(null);
  const gestureRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [camera, setCamera] = useState(CENTERED);
  const [relief, setRelief] = useState(null);
  const [hoveredMarker, setHoveredMarker] = useState(null);
  const [dragging, setDragging] = useState(false);
  const reducedMotion = useReducedMotion();
  const { width, height } = dimensions;
  const displayedRoute = routes.find(route => route.id === activeRouteId) ?? routes[0];
  const visibleRouteId = displayedRoute?.id;
  const routeTraceKey = useMemo(() => JSON.stringify([visibleRouteId, displayedRoute?.geometry]),
    [visibleRouteId, displayedRoute?.geometry]);
  const viewport = useMemo(() => createViewport(routes, width, height, camera), [routes, width, height, camera]);
  const markers = useMemo(
    () => markersFor(stops, displayedRoute, selectedDay, viewport, width, height),
    [stops, displayedRoute, selectedDay, viewport, width, height],
  );
  const scale = scaleLabel(viewport);
  const focused = markers.find(marker => marker.id && marker.id === focusedStopId);
  const tooltip = markers.find(marker => marker.id && marker.id === hoveredMarker) ?? focused;
  const showDetails = tooltip && tooltip === focused;
  const tooltipWidth = showDetails ? 230 : 170;
  const tuckBelow = tooltip?.y < (showDetails ? 164 : 103);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setDimensions({ width, height });
    });
    observer.observe(surfaceRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setRelief(image);
    image.src = reliefUrl;
    return () => { image.onload = null; };
  }, []);

  useLayoutEffect(() => {
    if (!width || !height) return;
    paintMap(canvasRef.current, relief, viewport, width, height, camera.zoom, markers);
  }, [relief, viewport, width, height, camera.zoom, markers]);

  useLayoutEffect(() => {
    if (!width || !height) return;
    const context = prepareCanvas(routesCanvasRef.current, width, height);
    if (!context) return;
    const alternatePoints = routes.filter(route => route.id !== visibleRouteId)
      .map(route => routePixels(route, viewport.locate)).filter(points => points.length > 1);
    const activePoints = displayedRoute ? routePixels(displayedRoute, viewport.locate) : [];
    const trace = activePoints.length > 1 ? buildTrace(activePoints) : null;
    const now = performance.now();
    if (routeTraceRef.current.key !== routeTraceKey || reducedMotion) {
      routeTraceRef.current = { key: routeTraceKey, startedAt: reducedMotion ? now - TRACE_DURATION : now };
    }
    const { startedAt } = routeTraceRef.current;
    let frame;
    function step(time) {
      const progress = trace?.distance ? Math.max(0, Math.min(1, (time - startedAt) / TRACE_DURATION)) : 1;
      const eased = 1 - (1 - progress) ** 1.65;
      paintRoutes(context, width, height, alternatePoints, trace, eased);
      if (progress < 1) frame = requestAnimationFrame(step);
    }

    step(now);
    return () => cancelAnimationFrame(frame);
  }, [routes, visibleRouteId, displayedRoute, routeTraceKey, viewport, width, height, reducedMotion]);

  useEffect(() => () => cancelAnimationFrame(cameraAnimationRef.current?.frame), []);

  useEffect(() => {
    if (!reducedMotion || !cameraAnimationRef.current) return;
    const { frame, target } = cameraAnimationRef.current;
    cancelAnimationFrame(frame);
    cameraAnimationRef.current = null;
    setCamera(target);
  }, [reducedMotion]);

  useEffect(() => {
    const selected = stops.find(stop => stop.id === focusedStopId);
    const point = coordinates(selected);
    if (!point || !width || !height) return;
    // Recenter when an itinerary selection falls outside the visible map.
    cancelCameraAnimation();
    setCamera(previous => {
      const current = createViewport(routes, width, height, previous);
      const [x, y] = current.locate(point);
      if (x > 24 && x < width - 36 && y > 36 && y < height - 40) return previous;
      return constrainCamera(routes, width, height, {
        ...previous,
        x: previous.x + (x - width / 2) / current.scale,
        y: previous.y + (y - height / 2) / current.scale,
      });
    });
  }, [focusedStopId, width, height]);

  function cancelCameraAnimation() {
    cancelAnimationFrame(cameraAnimationRef.current?.frame);
    cameraAnimationRef.current = null;
  }

  function moveCamera(target) {
    cancelCameraAnimation();
    if (reducedMotion) {
      setCamera(target);
      return;
    }
    if (target.zoom === camera.zoom && target.x === camera.x && target.y === camera.y) return;

    const startedAt = performance.now();
    function step(now) {
      const progress = Math.max(0, Math.min(1, (now - startedAt) / CAMERA_DURATION));
      const eased = 1 - (1 - progress) ** 3;
      setCamera({
        zoom: camera.zoom + (target.zoom - camera.zoom) * eased,
        x: camera.x + (target.x - camera.x) * eased,
        y: camera.y + (target.y - camera.y) * eased,
      });
      if (progress < 1) cameraAnimationRef.current.frame = requestAnimationFrame(step);
      else cameraAnimationRef.current = null;
    }
    cameraAnimationRef.current = { frame: requestAnimationFrame(step), target };
  }

  function zoomBy(factor) {
    const previous = cameraAnimationRef.current?.target ?? camera;
    moveCamera(constrainCamera(routes, width, height, {
      ...previous,
      zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, previous.zoom * factor)),
    }));
  }

  function moveBy(x, y) {
    cancelCameraAnimation();
    setCamera(previous => constrainCamera(routes, width, height, {
      ...previous,
      x: previous.x + x / viewport.scale,
      y: previous.y + y / viewport.scale,
    }));
  }

  function onMapKeyDown(event) {
    const moves = { ArrowLeft: [-44, 0], ArrowRight: [44, 0], ArrowUp: [0, -44], ArrowDown: [0, 44] };
    if (moves[event.key]) {
      event.preventDefault();
      moveBy(...moves[event.key]);
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(1.28);
    } else if (event.key === '-') {
      event.preventDefault();
      zoomBy(1 / 1.28);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveCamera(CENTERED);
    }
  }

  function startDrag(event) {
    if (event.button !== 0 || event.target.closest('button, a')) return;
    cancelCameraAnimation();
    gestureRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function dragMap(event) {
    const previous = gestureRef.current;
    if (!previous) return;
    moveBy(previous.x - event.clientX, previous.y - event.clientY);
    gestureRef.current = { x: event.clientX, y: event.clientY };
  }

  function endDrag() {
    gestureRef.current = null;
    setDragging(false);
  }

  const routeStatus = isPreview ? 'Proposed route' : 'Active route';
  const description = visibleRouteId
    ? `${routeStatus} from Delhi to Leh ${displayedRoute.name}. Use arrow keys to pan, plus or minus to zoom, and Home to fit both routes.`
    : 'Delhi to Leh terrain. Route and stops appear when the plan loads.';

  return (
    <section className="road-map" ref={surfaceRef} aria-label="Route map" data-dragging={dragging || undefined}
      onPointerDown={startDrag} onPointerMove={dragMap} onPointerUp={endDrag}
      onLostPointerCapture={endDrag} onPointerCancel={endDrag}>
      <canvas className="road-map__canvas" ref={canvasRef} tabIndex={0} aria-label={description} onKeyDown={onMapKeyDown} />
      <canvas className="road-map__route-lines" ref={routesCanvasRef} aria-hidden="true" />
      <div className="road-map__map-type"><MapIcon name="terrain" size={17} /> Himalayan terrain</div>

      {markers.map((marker, index) => {
        const kind = marker.kind?.toLowerCase() ?? 'waypoint';
        const active = marker.id && marker.id === focusedStopId;
        const icon = marker.completed ? 'check' : MARKER_GLYPH[marker.kind] ?? 'waypoint';
        const leftLabel = marker.x > width - 100;
        const klass = `road-map__pin road-map__pin--${kind}${active ? ' road-map__pin--focused' : ''}`;
        const label = `${marker.name}, ${KIND_LABELS[marker.kind] ?? 'stop'}${marker.day ? `, day ${marker.day}` : ''}`;
        const iconElement = <><MapIcon name={icon} size={14} />{marker.endpoint && (
          <span className={`road-map__endpoint-label${leftLabel ? ' road-map__endpoint-label--left' : ''}`}>{marker.name}</span>
        )}</>;
        const anchorDistance = Math.hypot(marker.x - marker.anchorX, marker.y - marker.anchorY);
        return (
          <div className="road-map__marker" key={`${marker.id ?? kind}:${marker.day ?? 0}:${index}`}
            data-day-pin={!marker.endpoint || undefined}
            style={{ left: marker.x, top: marker.y, '--pin-delay': `${Math.min(96, Math.max(0, index - 2) * 16)}ms` }}>
            {anchorDistance > 1 && <i className="road-map__leader" style={{
              width: anchorDistance,
              transform: `rotate(${Math.atan2(marker.anchorY - marker.y, marker.anchorX - marker.x)}rad)`,
            }} />}
            {marker.id && onSelectStop ? (
              <button type="button" className={klass} aria-label={label} aria-pressed={!!active}
                onMouseEnter={() => setHoveredMarker(marker.id)} onMouseLeave={() => setHoveredMarker(null)}
                onFocus={() => setHoveredMarker(marker.id)} onBlur={() => setHoveredMarker(null)}
                onClick={() => onSelectStop(marker.id)}>{iconElement}</button>
            ) : <span className={klass} aria-label={label}>{iconElement}</span>}
          </div>
        );
      })}

      {tooltip && (
        <div className="road-map__tooltip" role="status" key={tooltip.id} style={{
          width: tooltipWidth,
          left: Math.max(9, Math.min(width - tooltipWidth - 9, tooltip.x - tooltipWidth / 2)),
          top: tuckBelow ? tooltip.y + 21 : tooltip.y - 22,
          transform: tuckBelow ? 'none' : 'translateY(-100%)',
        }}>
          <strong>{tooltip.name}</strong>
          <span>{tooltip.day ? `Day ${tooltip.day} · ` : ''}{KIND_LABELS[tooltip.kind] ?? 'Stop'}</span>
          {showDetails && (
            <>
              {tooltip.arrivalMinutes > 0 && (
                <span>{durationLabel(tooltip.arrivalMinutes)} after departure
                  {tooltip.durationMinutes > 0 && ` · ${durationLabel(tooltip.durationMinutes)} stop`}
                </span>
              )}
              {tooltip.reason && <p>{tooltip.reason}</p>}
            </>
          )}
        </div>
      )}

      <div className="road-map__controls" aria-label="Map controls">
        <div className="road-map__compass" title="North is up"><span>N</span><MapIcon name="north" size={14} /></div>
        <div className="road-map__zoom">
          <button type="button" aria-label="Zoom in" title="Zoom in" disabled={camera.zoom >= MAX_ZOOM} onClick={() => zoomBy(1.28)}><MapIcon name="plus" /></button>
          <button type="button" aria-label="Zoom out" title="Zoom out" disabled={camera.zoom <= MIN_ZOOM} onClick={() => zoomBy(1 / 1.28)}><MapIcon name="minus" /></button>
        </div>
        <button className="road-map__fit" type="button" aria-label="Fit routes" title="Fit routes" onClick={() => moveCamera(CENTERED)}><MapIcon name="fit" /></button>
      </div>

      <div className="road-map__legend" aria-label="Map legend">
        <span><i />{routeStatus}</span>
        {routes.length > 1 && <span><i />Alternate</span>}
      </div>
      {width > 0 && <div className="road-map__scale" style={{ width: scale.width }} aria-hidden="true">{scale.distance} km</div>}
      <div className="road-map__credit">
        <span title="Illustrative routes">Demo</span><span aria-hidden="true"> · </span>
        <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer" title="Terrain data: USGS SRTM and GMTED2010, compiled by Mapzen">USGS</a>
        <span aria-hidden="true"> · </span><a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>
      </div>
    </section>
  );
}
