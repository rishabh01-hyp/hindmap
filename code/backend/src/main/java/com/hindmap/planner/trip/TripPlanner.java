package com.hindmap.planner.trip;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;

import static com.hindmap.planner.trip.PlannerModel.*;

final class TripPlanner {
    private static final int BREAK_MINUTES = 20;
    private static final int REFUEL_MINUTES = 25;
    private static final int OVERNIGHT_MINUTES = 480;
    private static final int FUEL_VISITED = 1;
    private static final int REST_VISITED = 2;
    private static final int HOTEL_VISITED = 4;
    private static final int WAYPOINT_VISITED = 8;
    private static final Comparator<Preference> BY_PREFERENCE = Comparator.comparingInt(Preference::bandMismatches)
            .thenComparingInt(Preference::parkingMismatches);
    private static final Comparator<Estimate> BY_ESTIMATE = Comparator.comparing(Estimate::preference, BY_PREFERENCE)
            .thenComparingInt(Estimate::elapsed).thenComparingInt(Estimate::distance);

    private final List<Route> routes;

    TripPlanner(List<Route> routes) {
        this.routes = List.copyOf(routes);
    }

    Preview preview(Request request) {
        validate(request);
        List<RoutePlan> plans = routes.stream().map(route -> new Search(route, request).solve()).toList();
        List<RoutePlan> ranked = plans.stream().filter(RoutePlan::feasible)
                .sorted(Comparator.comparing((RoutePlan plan) -> routeEstimate(plan, request), BY_ESTIMATE)).toList();
        String recommended = ranked.isEmpty() ? null : ranked.getFirst().id();
        if (recommended != null) {
            String reason = recommendationReason(ranked, request);
            plans = plans.stream().map(plan -> plan.id().equals(recommended) ? plan.withReason(reason) : plan).toList();
        }
        String selected = request.routeId();
        if (selected == null) {
            selected = recommended == null ? plans.getFirst().id() : recommended;
        }
        return new Preview(recommended, selected, DemoRoutes.SOURCE, DemoRoutes.CHECKED_DATE, DemoRoutes.VERSION, plans);
    }

    private Estimate routeEstimate(RoutePlan plan, Request request) {
        int elapsed = scheduledMinutes(plan) + (plan.days().size() - 1) * OVERNIGHT_MINUTES;
        return new Estimate(preference(plan, request), elapsed, plan.distanceKm());
    }

    private String recommendationReason(List<RoutePlan> ranked, Request request) {
        if (ranked.size() == 1) {
            return "The only route that fits your current fuel, driving and overnight limits.";
        }
        RoutePlan recommended = ranked.getFirst();
        RoutePlan alternative = ranked.get(1);
        if (BY_PREFERENCE.compare(preference(recommended, request), preference(alternative, request)) < 0) {
            return "Better matches your hotel preferences while meeting your fuel and driving limits.";
        }
        if (recommended.days().size() < alternative.days().size()) {
            return "Fewer travel days while meeting your fuel and driving limits.";
        }
        if (scheduledMinutes(recommended) < scheduledMinutes(alternative)) {
            return "Less time on the road while meeting your fuel and driving limits.";
        }
        if (recommended.distanceKm() < alternative.distanceKm()) {
            return "Fewer kilometres while meeting your fuel and driving limits.";
        }
        return "Meets your fuel, driving and overnight limits.";
    }

    private static int scheduledMinutes(RoutePlan plan) {
        return plan.days().stream().mapToInt(PlannedDay::elapsedMinutes).sum();
    }

    private Preference preference(RoutePlan plan, Request request) {
        Preference score = Preference.NONE;
        for (PlannedDay day : plan.days()) {
            for (PlannedStop stop : day.stops()) {
                if (stop.kind() == Kind.HOTEL) {
                    Hotel hotel = findHotel(stop.id()).hotel();
                    score = score.withHotel(hotel, request);
                }
            }
        }
        return score;
    }

    private void validate(Request request) {
        require(request != null && DemoRoutes.ORIGIN.equalsIgnoreCase(request.origin())
                        && ("Leh".equalsIgnoreCase(request.destination()) || "Ladakh".equalsIgnoreCase(request.destination())
                        || "Leh, Ladakh".equalsIgnoreCase(request.destination())),
                "Choose Delhi as the start and Leh, Ladakh as the destination for the demo.");
        require(request.vehicle() != null, "Choose a motorcycle, petrol car or diesel car.");
        require(inRange(request.fullRangeKm(), 1, 10000)
                        && inRange(request.currentRangeKm(), 0, request.fullRangeKm())
                        && inRange(request.reserveKm(), 0, request.fullRangeKm()),
                "Use a full-tank range from 1 to 10,000 km and a current range and reserve within that range.");
        require(inRange(request.maxContinuousMinutes(), 1, 1440) && inRange(request.maxDailyMinutes(), 1, 1440),
                "Set continuous and daily driving limits between 1 and 1,440 minutes.");
        require(request.routeId() == null || routes.stream().anyMatch(route -> route.id().equals(request.routeId())),
                "Choose one of the demo routes.");
        require(request.waypointId() == null || routes.stream().flatMap(route -> route.waypoints().stream())
                .anyMatch(waypoint -> waypoint.id().equals(request.waypointId())), "Choose a supported waypoint.");
        if (request.hotelId() != null) {
            require(findHotel(request.hotelId()) != null && inRange(request.hotelDay(), 1, 60),
                    "Choose a listed hotel and the day you want to stay there.");
        }
        for (Booking booking : request.lockedHotels()) {
            require(booking != null && findHotel(booking.hotelId()) != null && inRange(booking.day(), 1, 60),
                    "A booking must include a demo hotel and a valid trip day.");
        }
        if (request.progress() != null) {
            Progress progress = request.progress();
            require(routes.stream().anyMatch(route -> route.indexOf(progress.pointId()) >= 0),
                    "Choose a checkpoint on the demo route for your current position.");
            require(inRange(progress.day(), 1, 60) && inRange(progress.remainingRangeKm(), 0, request.fullRangeKm())
                            && inRange(progress.drivingTodayMinutes(), 0, 1440)
                            && inRange(progress.drivingSinceBreakMinutes(), 0, progress.drivingTodayMinutes()),
                    "Enter the current day, remaining range, driving today and driving since the last break.");
        }
    }

    private static boolean inRange(Integer value, int min, int max) {
        return value != null && value >= min && value <= max;
    }

    private static void require(boolean condition, String message) {
        if (!condition) {
            throw new IllegalArgumentException(message);
        }
    }

    private HotelLocation findHotel(String hotelId) {
        for (Route route : routes) {
            for (Point point : route.points()) {
                for (Hotel hotel : point.hotels()) {
                    if (hotel.id().equals(hotelId)) {
                        return new HotelLocation(point, hotel);
                    }
                }
            }
        }
        return null;
    }

    private static double hotelLongitude(Point point, Hotel hotel) {
        return point.longitude() + hotel.accessKm() * 0.006;
    }

    private static double hotelLatitude(Point point, Hotel hotel) {
        return point.latitude() + hotel.accessKm() * 0.004;
    }

    private record HotelLocation(Point point, Hotel hotel) {}
    private record FixedHotel(String id, int pointIndex, int day, boolean locked) {}
    private record State(int index, int day, int range, int drivingToday, int sinceBreak, int visited, int fixedIndex) {}
    private record Preference(int bandMismatches, int parkingMismatches) {
        private static final Preference NONE = new Preference(0, 0);

        Preference withHotel(Hotel hotel, Request request) {
            int outsideBand = hotel.band() == request.hotelBand() ? 0 : 1;
            int missingParking = request.parkingPreferred() && !hotel.parking() ? 1 : 0;
            return new Preference(bandMismatches + outsideBand, parkingMismatches + missingParking);
        }
    }
    private record Estimate(Preference preference, int elapsed, int distance) {}
    private record Step(PlannedStop stop, int dayDistance) {}
    private record Node(State state, Preference preference, int elapsed, int tripDistance, int dayDistance, int dayElapsed,
                        int tripDriving, Node previous, Step step) {
        Estimate estimate() {
            return new Estimate(preference, elapsed, tripDistance);
        }
    }

    private final class Search {
        private final Route route;
        private final Request request;
        private final int startIndex;
        private final int startDay;
        private final int startRange;
        private final int maxDaily;
        private final String waypointId;
        private final Waypoint waypoint;
        private final List<FixedHotel> fixed = new ArrayList<>();
        private final List<LockedBooking> locks;
        private final List<Conflict> setupConflicts = new ArrayList<>();
        private final Map<State, Estimate> best = new HashMap<>();
        // Completed hotel choices are a lower bound on preference mismatches for any continuation.
        private final PriorityQueue<Node> open = new PriorityQueue<>(Comparator
                .comparing(Node::preference, BY_PREFERENCE)
                .thenComparingInt(node -> node.elapsed() + lowerBound(node.state()))
                .thenComparingInt(Node::tripDistance)
                .thenComparingInt(node -> -node.state().index()));

        private Conflict bestFailure;
        private int farthestFailure = -1;

        Search(Route route, Request request) {
            this.route = route;
            this.request = request;
            maxDaily = request.maxDailyMinutes();
            Progress progress = request.progress();
            startIndex = progress == null ? 0 : route.indexOf(progress.pointId());
            startDay = progress == null ? 1 : progress.day();
            startRange = progress == null ? request.currentRangeKm() : progress.remainingRangeKm();
            boolean appliesDraft = request.routeId() == null || route.id().equals(request.routeId());
            waypointId = appliesDraft ? request.waypointId() : null;
            waypoint = route.waypoints().stream().filter(choice -> choice.id().equals(waypointId))
                    .findFirst().orElse(null);
            locks = request.lockedHotels().stream().map(booking -> {
                HotelLocation location = findHotel(booking.hotelId());
                Point point = location.point();
                Hotel hotel = location.hotel();
                return new LockedBooking(hotel.id(), hotel.name(), booking.day(), point.id(),
                        hotelLongitude(point, hotel), hotelLatitude(point, hotel));
            }).sorted(Comparator.comparingInt(LockedBooking::day)).toList();
            for (LockedBooking lock : locks) {
                addFixed(lock.id(), lock.day(), true);
            }
            if (appliesDraft && request.hotelId() != null) {
                addFixed(request.hotelId(), request.hotelDay(), false);
            }
            fixed.sort(Comparator.comparingInt(FixedHotel::day));
        }

        private void addFixed(String id, int day, boolean locked) {
            if (day < startDay) {
                if (!locked) {
                    setupConflicts.add(new Conflict("HOTEL_DAY_COMPLETED", "Choose a hotel on a remaining day."));
                }
                return;
            }
            HotelLocation location = findHotel(id);
            int index = route.indexOf(location.point().id());
            if (index < 0 || index < startIndex || skipped(id, location.point().id())) {
                setupConflicts.add(new Conflict(locked ? "LOCKED_BOOKING_UNREACHABLE" : "HOTEL_UNREACHABLE",
                        "%s on day %d lies outside this route's remaining stops. %s".formatted(location.hotel().name(), day,
                                locked ? "Change the route or unlock the booking." : "Choose a hotel on this route.")));
                return;
            }
            for (FixedHotel booking : fixed) {
                if (booking.day() == day) {
                    if (!booking.id().equals(id)) {
                        setupConflicts.add(new Conflict("HOTEL_DAY_CONFLICT",
                                "Day %d already has a hotel selected. Unlock the booking to replace it.".formatted(day)));
                    }
                    return;
                }
                if (booking.id().equals(id)) {
                    setupConflicts.add(new Conflict("HOTEL_DAY_CONFLICT",
                            "%s is already fixed on day %d.".formatted(location.hotel().name(), booking.day())));
                    return;
                }
            }
            fixed.add(new FixedHotel(id, index, day, locked));
        }

        RoutePlan solve() {
            if (!route.vehicles().contains(request.vehicle())) {
                setupConflicts.add(new Conflict("VEHICLE_UNSUITABLE", "This sample route is unavailable for the selected vehicle."));
            }
            if (startIndex < 0) {
                setupConflicts.add(new Conflict("POSITION_OFF_ROUTE", "The current checkpoint is outside this route."));
            }
            if (waypointId != null && waypoint == null) {
                setupConflicts.add(new Conflict("WAYPOINT_UNAVAILABLE", "The chosen waypoint is outside this route."));
            }
            if (waypoint != null && startIndex >= 0
                    && route.points().subList(startIndex, route.points().size()).stream()
                    .noneMatch(point -> point.waypoints().contains(waypoint))) {
                setupConflicts.add(new Conflict("WAYPOINT_PASSED", "The chosen waypoint is behind your current checkpoint."));
            }
            if (!setupConflicts.isEmpty()) {
                return result(null, setupConflicts);
            }
            Conflict fuelGap = fuelGap();
            if (fuelGap != null) {
                var conflicts = new ArrayList<Conflict>();
                conflicts.add(fuelGap);
                addBookingConflict(conflicts);
                return result(null, conflicts);
            }

            State first = new State(startIndex, startDay, startRange,
                    request.progress() == null ? 0 : request.progress().drivingTodayMinutes(),
                    request.progress() == null ? 0 : request.progress().drivingSinceBreakMinutes(), 0, 0);
            Point start = route.points().get(startIndex);
            Node initial = new Node(first, Preference.NONE, 0, start.distanceKm(), 0, first.drivingToday(), 0, null, null);
            String originReason = request.progress() == null ? "Start of the planned route."
                    : "Planning continues with the range and driving time you entered at this checkpoint.";
            offer(mark(initial, start, "start", start.name(), Kind.START, start.longitude(), start.latitude(),
                    0, originReason, false, false, initial));
            while (!open.isEmpty()) {
                Node node = open.remove();
                State state = node.state();
                if (!node.estimate().equals(best.get(state))) {
                    continue;
                }
                Point point = route.points().get(state.index());
                if (state.index() == route.points().size() - 1 && state.fixedIndex() == fixed.size()) {
                    return result(mark(node, point, "destination", point.name(), Kind.DESTINATION,
                            point.longitude(), point.latitude(), 0, "Arrival keeps the chosen fuel reserve.",
                            false, false, node), List.of());
                }
                expand(node, point);
            }
            var conflicts = new ArrayList<Conflict>();
            addBookingConflict(conflicts);
            if (bestFailure != null) {
                conflicts.add(bestFailure);
            }
            if (conflicts.isEmpty()) {
                conflicts.add(new Conflict("NO_FEASIBLE_PLAN", "The remaining stops do not fit these trip limits."));
            }
            return result(null, conflicts);
        }

        private Conflict fuelGap() {
            if (startRange < request.reserveKm()) {
                return new Conflict("FUEL_RESERVE", "The entered remaining range is already below your reserve.");
            }
            Point start = route.points().get(startIndex);
            String previousName = start.name();
            int previousKm = start.distanceKm();
            int range = startRange;
            for (int index = startIndex; index < route.points().size(); index++) {
                Point point = route.points().get(index);
                FuelStop fuel = compatibleFuel(point);
                boolean destination = index == route.points().size() - 1;
                if (fuel == null && !destination) {
                    continue;
                }
                int accessKm = fuel == null ? 0 : fuel.accessKm();
                int gap = point.distanceKm() + accessKm - previousKm;
                if (gap > range - request.reserveKm()) {
                    if (!destination && point.distanceKm() - previousKm <= range - request.reserveKm()) {
                        continue;
                    }
                    return new Conflict("FUEL_GAP", "No compatible fuel stop in this dataset closes the %d km gap from %s to %s. You can drive %d km while keeping your %d km reserve."
                            .formatted(gap, previousName, point.name(), range - request.reserveKm(), request.reserveKm()));
                }
                if (fuel != null && point.distanceKm() - accessKm + request.fullRangeKm() > previousKm + range) {
                    previousKm = point.distanceKm() - accessKm;
                    previousName = point.name();
                    range = request.fullRangeKm();
                }
            }
            return null;
        }

        private void addBookingConflict(List<Conflict> conflicts) {
            for (FixedHotel booking : fixed) {
                if (booking.locked()) {
                    conflicts.add(new Conflict("LOCKED_BOOKING_UNREACHABLE",
                            "%s stays booked on day %d. This revision cannot reach it within your driving and fuel limits. Change the route or limits, or unlock the booking."
                                    .formatted(findHotel(booking.id()).hotel().name(), booking.day())));
                } else {
                    conflicts.add(new Conflict("HOTEL_UNREACHABLE",
                            "%s cannot be reached on day %d within these trip limits."
                                    .formatted(findHotel(booking.id()).hotel().name(), booking.day())));
                }
            }
        }

        private void expand(Node node, Point point) {
            State state = node.state();
            FixedHotel nextFixed = state.fixedIndex() == fixed.size() ? null : fixed.get(state.fixedIndex());
            FuelStop fuel = compatibleFuel(point);
            if (fuel != null && (state.visited() & FUEL_VISITED) == 0) {
                stopForFuel(node, point, fuel);
            }
            if (point.rest() && state.sinceBreak() > 0 && (state.visited() & REST_VISITED) == 0
                    && !skipped(point.id() + "-rest", point.id())) {
                stopForRest(node, point);
            }
            boolean waypointPending = waypoint != null && point.waypoints().contains(waypoint)
                    && (state.visited() & WAYPOINT_VISITED) == 0;
            if (waypointPending) {
                visitWaypoint(node, point);
                return;
            }
            if ((state.visited() & HOTEL_VISITED) == 0) {
                for (Hotel hotel : point.hotels()) {
                    if (!skipped(hotel.id(), point.id()) && permitsHotel(state, nextFixed, hotel)) {
                        stayOvernight(node, point, hotel, nextFixed);
                    }
                }
            }
            if (state.index() < route.points().size() - 1 && (nextFixed == null || state.index() < nextFixed.pointIndex())) {
                Point next = route.points().get(state.index() + 1);
                Node arrival = travel(node, next.distanceKm() - point.distanceKm(),
                        next.drivingMinutes() - point.drivingMinutes(), point.name(), next.name());
                if (arrival != null) {
                    State after = arrival.state();
                    State advanced = new State(after.index() + 1, after.day(), after.range(),
                            after.drivingToday(), after.sinceBreak(), 0, after.fixedIndex());
                    offer(transition(arrival, advanced, 0));
                }
            }
        }

        private boolean permitsHotel(State state, FixedHotel booking, Hotel hotel) {
            if (booking == null) {
                return true;
            }
            if (state.day() == booking.day()) {
                return booking.id().equals(hotel.id());
            }
            return state.day() < booking.day() && state.index() < booking.pointIndex();
        }

        private FuelStop compatibleFuel(Point point) {
            FuelStop fuel = point.fuel();
            return fuel != null && fuel.fuels().contains(request.vehicle().fuel) && !skipped(fuel.id(), point.id())
                    ? fuel : null;
        }

        private boolean skipped(String id, String pointId) {
            return request.skippedStopIds().contains(id) || request.skippedStopIds().contains(pointId);
        }

        private void stopForFuel(Node node, Point point, FuelStop fuel) {
            Node arrival = travel(node, fuel.accessKm(), fuel.accessMinutes(), point.name(), "the fuel stop");
            if (arrival == null) {
                return;
            }
            State before = arrival.state();
            State after = new State(before.index(), before.day(), request.fullRangeKm(), before.drivingToday(),
                    0, before.visited() | FUEL_VISITED | REST_VISITED, before.fixedIndex());
            Node departure = transition(arrival, after, REFUEL_MINUTES);
            Node marked = mark(arrival, point, fuel.id(), point.name() + " fuel stop", Kind.FUEL,
                    point.longitude(), point.latitude(), REFUEL_MINUTES,
                    "Reach this compatible stop with %d km remaining. A full tank restores %d km of range and the stop counts as a break."
                            .formatted(before.range(), request.fullRangeKm()), true, false, departure);
            offer(travel(marked, fuel.accessKm(), fuel.accessMinutes(), "the fuel stop", point.name()));
        }

        private void stopForRest(Node node, Point point) {
            State before = node.state();
            State after = new State(before.index(), before.day(), before.range(), before.drivingToday(),
                    0, before.visited() | REST_VISITED, before.fixedIndex());
            Node departure = transition(node, after, BREAK_MINUTES);
            offer(mark(node, point, point.id() + "-rest",
                    point.name() + " rest break", Kind.REST,
                    point.longitude(), point.latitude(), BREAK_MINUTES,
                    "A %d-minute break resets the continuous driving timer after %d minutes on the road."
                            .formatted(BREAK_MINUTES, before.sinceBreak()), true, false, departure));
        }

        private void stayOvernight(Node node, Point point, Hotel hotel, FixedHotel nextFixed) {
            Node arrival = travel(node, hotel.accessKm(), hotel.accessMinutes(), point.name(), hotel.name());
            if (arrival == null) {
                return;
            }
            State before = arrival.state();
            boolean isFixed = nextFixed != null && nextFixed.id().equals(hotel.id()) && nextFixed.day() == before.day();
            boolean locked = isFixed && nextFixed.locked();
            State after = new State(before.index(), before.day() + 1, before.range(), 0, 0,
                    before.visited() | HOTEL_VISITED, before.fixedIndex() + (isFixed ? 1 : 0));
            Node newDay = new Node(after, arrival.preference().withHotel(hotel, request),
                    arrival.elapsed() + OVERNIGHT_MINUTES, arrival.tripDistance(), 0, 0, arrival.tripDriving(), arrival, null);
            String reason = locked ? "Your booked hotel stays on day %d.".formatted(before.day())
                    : "An overnight in %s keeps day %d within your driving limit.".formatted(point.name(), before.day());
            if (hotel.band() != request.hotelBand()) {
                reason += " This hotel is outside your preferred price band.";
            }
            if (request.parkingPreferred() && !hotel.parking()) {
                reason += " This hotel does not list parking.";
            }
            Node marked = mark(arrival, point, hotel.id(), hotel.name(), Kind.HOTEL, hotelLongitude(point, hotel),
                    hotelLatitude(point, hotel), 0, reason, true, locked, newDay);
            offer(travel(marked, hotel.accessKm(), hotel.accessMinutes(), hotel.name(), point.name()));
        }

        private void visitWaypoint(Node node, Point point) {
            Node arrival = travel(node, waypoint.accessKm(), waypoint.accessMinutes(), point.name(), waypoint.name());
            if (arrival == null) {
                return;
            }
            State before = arrival.state();
            State after = new State(before.index(), before.day(), before.range(), before.drivingToday(),
                    before.sinceBreak(), before.visited() | WAYPOINT_VISITED, before.fixedIndex());
            Node visit = transition(arrival, after, 0);
            Node marked = mark(arrival, point, waypoint.id(), waypoint.name(), Kind.WAYPOINT,
                    waypoint.longitude(), waypoint.latitude(), 0, waypoint.description(), false, false, visit);
            offer(travel(marked, waypoint.accessKm(), waypoint.accessMinutes(), waypoint.name(), point.name()));
        }

        private Node travel(Node node, int km, int minutes, String from, String to) {
            State before = node.state();
            if (before.range() - km < request.reserveKm()) {
                fail(before.index(), "FUEL_RESERVE", "%s to %s uses %d km and would take you below your %d km reserve."
                        .formatted(from, to, km, request.reserveKm()));
                return null;
            }
            if (before.sinceBreak() + minutes > request.maxContinuousMinutes()) {
                fail(before.index(), "REST_GAP", "No suitable break fits before %s on this itinerary. Driving from %s to %s would make it %d minutes since the last break, above your %d-minute limit."
                        .formatted(to, from, to, before.sinceBreak() + minutes, request.maxContinuousMinutes()));
                return null;
            }
            if (before.drivingToday() + minutes > maxDaily) {
                fail(before.index(), "DAILY_LIMIT", "Driving from %s to %s would bring day %d to %d driving minutes, above your %d-minute daily limit."
                        .formatted(from, to, before.day(), before.drivingToday() + minutes, maxDaily));
                return null;
            }
            State after = new State(before.index(), before.day(), before.range() - km, before.drivingToday() + minutes,
                    before.sinceBreak() + minutes, before.visited(), before.fixedIndex());
            return new Node(after, node.preference(), node.elapsed() + minutes, node.tripDistance() + km, node.dayDistance() + km,
                    node.dayElapsed() + minutes, node.tripDriving() + minutes, node, null);
        }

        private void fail(int index, String code, String message) {
            if (index > farthestFailure) {
                bestFailure = new Conflict(code, message);
                farthestFailure = index;
            }
        }

        private Node transition(Node node, State state, int time) {
            return new Node(state, node.preference(), node.elapsed() + time, node.tripDistance(), node.dayDistance(),
                    node.dayElapsed() + time, node.tripDriving(), node, null);
        }

        private Node mark(Node arrival, Point point, String id, String name, Kind kind, double longitude,
                          double latitude, int duration, String reason, boolean resetsBreak, boolean isLocked,
                          Node outcome) {
            State state = arrival.state();
            PlannedStop stop = new PlannedStop(id, name, kind, state.day(), point.id(), longitude, latitude,
                    arrival.tripDistance(), arrival.dayElapsed(), state.range(), duration, reason, resetsBreak,
                    isLocked, state.drivingToday(), state.sinceBreak());
            return new Node(outcome.state(), outcome.preference(), outcome.elapsed(), outcome.tripDistance(), outcome.dayDistance(),
                    outcome.dayElapsed(), outcome.tripDriving(), arrival, new Step(stop, arrival.dayDistance()));
        }

        private int lowerBound(State state) {
            // The direct route and minimum nights omit break time, stop access and detours.
            int remaining = route.destination().drivingMinutes() - route.points().get(state.index()).drivingMinutes();
            int nights = remaining == 0 ? 0 : Math.max(0, (state.drivingToday() + remaining - 1) / maxDaily);
            return remaining + OVERNIGHT_MINUTES * nights;
        }

        private void offer(Node node) {
            if (node == null) {
                return;
            }
            Estimate previous = best.get(node.state());
            if (previous == null || BY_ESTIMATE.compare(node.estimate(), previous) < 0) {
                best.put(node.state(), node.estimate());
                open.add(node);
            }
        }

        private RoutePlan result(Node end, List<Conflict> conflicts) {
            boolean feasible = end != null;
            List<PlannedDay> days = feasible ? itinerary(end) : List.of();
            String reason = feasible
                    ? "Fits your fuel and driving limits across %d travel %s."
                            .formatted(days.size(), days.size() == 1 ? "day" : "days")
                    : conflicts.getFirst().message();
            return new RoutePlan(route.id(), route.name(), route.via(),
                    feasible ? end.tripDistance() : route.destination().distanceKm() + (waypoint == null ? 0 : 2 * waypoint.accessKm()),
                    feasible ? end.tripDriving() : route.destination().drivingMinutes() + (waypoint == null ? 0 : 2 * waypoint.accessMinutes()),
                    route.geometry(waypointId), route.points().stream().map(Point::overview).toList(),
                    route.waypointOverview(), feasible, reason, List.copyOf(conflicts),
                    days, locks);
        }

        private List<PlannedDay> itinerary(Node end) {
            List<Step> steps = new ArrayList<>();
            for (Node node = end; node != null; node = node.previous()) {
                if (node.step() != null) {
                    steps.add(node.step());
                }
            }
            List<PlannedDay> days = new ArrayList<>();
            List<PlannedStop> stops = new ArrayList<>();
            String from = steps.getLast().stop().name();
            for (Step step : steps.reversed()) {
                PlannedStop stop = step.stop();
                stops.add(stop);
                if (stop.kind() == Kind.HOTEL || stop.kind() == Kind.DESTINATION) {
                    Point point = route.points().get(route.indexOf(stop.pointId()));
                    List<HotelOption> options = stop.kind() == Kind.HOTEL ? hotelOptions(point) : List.of();
                    String optionsMessage = stop.kind() == Kind.HOTEL && options.isEmpty()
                            ? "No hotel in this price band is listed for " + point.name() + "." : "";
                    days.add(new PlannedDay(stop.day(), from, point.name(), step.dayDistance(),
                            stop.drivingTodayMinutes(), stop.arrivalMinutes(), List.copyOf(stops), options, optionsMessage));
                    stops.clear();
                    from = point.name();
                }
            }
            return List.copyOf(days);
        }

        private List<HotelOption> hotelOptions(Point point) {
            return point.hotels().stream().filter(hotel -> hotel.band() == request.hotelBand())
                    .sorted(Comparator.comparing((Hotel hotel) -> Preference.NONE.withHotel(hotel, request), BY_PREFERENCE)
                            .thenComparingInt(Hotel::accessKm))
                    .map(hotel -> new HotelOption(hotel.id(), hotel.name(), hotel.band(), hotel.parking(), hotel.accessKm(),
                            point.id(), hotel.indicativePriceInr(), hotelLongitude(point, hotel), hotelLatitude(point, hotel))).toList();
        }
    }
}
