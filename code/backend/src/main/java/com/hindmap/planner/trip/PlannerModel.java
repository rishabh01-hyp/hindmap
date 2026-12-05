package com.hindmap.planner.trip;

import java.util.List;
import java.util.Set;

final class PlannerModel {
    private PlannerModel() {}

    enum Fuel { PETROL, DIESEL }

    enum Vehicle {
        MOTORCYCLE(Fuel.PETROL), PETROL_CAR(Fuel.PETROL), DIESEL_CAR(Fuel.DIESEL);

        final Fuel fuel;

        Vehicle(Fuel fuel) {
            this.fuel = fuel;
        }
    }

    enum HotelBand { BUDGET, MID_RANGE, PREMIUM }
    enum Kind { START, FUEL, REST, HOTEL, WAYPOINT, DESTINATION }

    record FuelStop(String id, Set<Fuel> fuels, int accessKm, int accessMinutes) {}
    record Hotel(String id, String name, HotelBand band, boolean parking, int accessKm,
                 int accessMinutes, int indicativePriceInr) {}
    record Waypoint(String id, String name, String description, double longitude, double latitude,
                    int accessKm, int accessMinutes) {}

    record Point(String id, String name, double longitude, double latitude, int distanceKm,
                 int drivingMinutes, FuelStop fuel, boolean rest, List<Hotel> hotels,
                 List<Waypoint> waypoints) {
        MapPoint overview() {
            return new MapPoint(id, name, longitude, latitude, distanceKm);
        }

        List<Double> coordinates() {
            return List.of(longitude, latitude);
        }
    }

    record Route(String id, String name, String via, List<Point> points, Set<Vehicle> vehicles) {
        Point destination() {
            return points.getLast();
        }

        List<List<Double>> geometry(String waypointId) {
            return points.stream().flatMap(point -> {
                var location = point.coordinates();
                return point.waypoints().stream()
                        .filter(waypoint -> waypoint.id().equals(waypointId))
                        .findFirst()
                        .map(waypoint -> List.of(location,
                                List.of(waypoint.longitude(), waypoint.latitude()), location))
                        .orElseGet(() -> List.of(location)).stream();
            }).toList();
        }

        List<Waypoint> waypoints() {
            return points.stream().flatMap(point -> point.waypoints().stream()).toList();
        }

        List<WaypointOverview> waypointOverview() {
            return points.stream().flatMap(point -> point.waypoints().stream()
                    .map(waypoint -> new WaypointOverview(waypoint.id(), waypoint.name(), waypoint.description(),
                            point.id(), waypoint.longitude(), waypoint.latitude()))).toList();
        }

        int indexOf(String pointId) {
            for (int index = 0; index < points.size(); index++) {
                if (points.get(index).id().equals(pointId)) {
                    return index;
                }
            }
            return -1;
        }
    }

    record MapPoint(String id, String name, double longitude, double latitude, int distanceKm) {}
    record WaypointOverview(String id, String name, String description, String pointId, double longitude,
                            double latitude) {}
    record RouteOverview(String id, String name, String via, int distanceKm, int drivingMinutes,
                         List<List<Double>> geometry, List<MapPoint> points, List<WaypointOverview> waypoints) {}
    record Demo(String origin, String destination, String source, String checkedDate,
                String datasetVersion, List<RouteOverview> routes) {}

    record Progress(String pointId, Integer day, Integer remainingRangeKm,
                    Integer drivingTodayMinutes, Integer drivingSinceBreakMinutes) {}
    record Booking(String hotelId, Integer day) {}
    record Request(String origin, String destination, Vehicle vehicle, Integer fullRangeKm,
                   Integer currentRangeKm, Integer reserveKm, Integer maxContinuousMinutes,
                   Integer maxDailyMinutes, HotelBand hotelBand, boolean parkingPreferred,
                   String routeId, String waypointId, String hotelId, Integer hotelDay,
                   List<Booking> lockedHotels, Set<String> skippedStopIds, Progress progress) {
        Request {
            hotelBand = hotelBand == null ? HotelBand.MID_RANGE : hotelBand;
            lockedHotels = lockedHotels == null ? List.of() : lockedHotels;
            skippedStopIds = skippedStopIds == null ? Set.of() : skippedStopIds;
        }
    }

    record Conflict(String code, String message) {}
    record LockedBooking(String id, String name, int day, String pointId, double longitude, double latitude) {}
    record HotelOption(String id, String name, HotelBand band, boolean parking, int accessKm,
                       String pointId, int indicativePriceInr, double longitude, double latitude) {}

    record PlannedStop(String id, String name, Kind kind, int day, String pointId, double longitude,
                       double latitude, int distanceKm, int arrivalMinutes, int rangeOnArrivalKm,
                       int durationMinutes, String reason, boolean resetsBreak, boolean locked,
                       int drivingTodayMinutes, int drivingSinceBreakMinutes) {}
    record PlannedDay(int day, String from, String to, int distanceKm, int drivingMinutes,
                      int elapsedMinutes, List<PlannedStop> stops, List<HotelOption> hotelOptions,
                      String hotelOptionsMessage) {}
    record RoutePlan(String id, String name, String via, int distanceKm, int drivingMinutes,
                     List<List<Double>> geometry, List<MapPoint> points, List<WaypointOverview> waypoints,
                     boolean feasible, String reason, List<Conflict> conflicts, List<PlannedDay> days,
                     List<LockedBooking> lockedBookings) {
        RoutePlan withReason(String explanation) {
            return new RoutePlan(id, name, via, distanceKm, drivingMinutes, geometry, points, waypoints,
                    feasible, explanation, conflicts, days, lockedBookings);
        }
    }
    record Preview(String recommendedRouteId, String selectedRouteId, String source, String checkedDate,
                   String datasetVersion, List<RoutePlan> routes) {}
}
