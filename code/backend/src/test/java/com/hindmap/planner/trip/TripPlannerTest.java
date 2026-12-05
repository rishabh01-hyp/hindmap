package com.hindmap.planner.trip;

import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import static com.hindmap.planner.trip.PlannerModel.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TripPlannerTest {
    private final TripPlanner planner = new TripPlanner(DemoRoutes.ROUTES);

    @Test
    void motorcycleWithShorterRangeTakesTheAlternate() {
        Preview motorcycle = planner.preview(request(Vehicle.MOTORCYCLE, 210, 210, 180,
                null, null, HotelBand.MID_RANGE, null, null, List.of(), Set.of(), null));
        Preview car = planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 180,
                null, null, HotelBand.MID_RANGE, null, null, List.of(), Set.of(), null));

        assertEquals("srinagar", motorcycle.recommendedRouteId());
        assertFalse(route(motorcycle, "manali").feasible());
        assertTrue(route(motorcycle, "manali").reason().contains("220 km gap from Tandi to Upshi"));
        assertEquals("manali", car.recommendedRouteId());
        assertTrue(route(car, "manali").feasible());
        assertTrue(route(car, "manali").reason().contains("Fewer travel days"));
    }

    @Test
    void protectsTheReserveAtTheExactStationBoundaryIncludingAccess() {
        Request request = request(Vehicle.PETROL_CAR, 200, 150, 180,
                null, null, HotelBand.MID_RANGE, null, null, List.of(), Set.of(), null);
        RoutePlan exact = new TripPlanner(List.of(boundaryRoute(119))).preview(request).routes().getFirst();
        RoutePlan over = new TripPlanner(List.of(boundaryRoute(120))).preview(request).routes().getFirst();

        assertTrue(exact.feasible());
        assertEquals(30, stops(exact).stream().filter(stop -> stop.kind() == Kind.FUEL).findFirst().orElseThrow()
                .rangeOnArrivalKm());
        assertFalse(over.feasible());
        assertEquals("FUEL_GAP", over.conflicts().getFirst().code());
    }

    @Test
    void keepsBookedHotelForSmallDetourAndReportsTooLongDetour() {
        List<Booking> locked = List.of(new Booking("keylong-mid", 2));
        RoutePlan original = route(planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 180, "manali",
                null, HotelBand.MID_RANGE, null, null, locked, Set.of(), null)), "manali");
        RoutePlan shortDetour = route(planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 180, "manali",
                "solang-valley", HotelBand.MID_RANGE, null, null, locked, Set.of(), null)), "manali");
        RoutePlan longDetour = route(planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 180, "manali",
                "rohtang-pass", HotelBand.MID_RANGE, null, null, locked, Set.of(), null)), "manali");

        assertTrue(original.feasible(), original.reason());
        assertTrue(shortDetour.feasible(), shortDetour.reason());
        assertTrue(shortDetour.distanceKm() > original.distanceKm());
        assertTrue(shortDetour.days().get(1).stops().stream()
                .anyMatch(stop -> stop.id().equals("keylong-mid") && stop.locked()));
        assertFalse(longDetour.feasible());
        assertEquals("keylong-mid", longDetour.lockedBookings().getFirst().id());
        assertEquals(2, longDetour.lockedBookings().getFirst().day());
        assertTrue(longDetour.conflicts().stream().anyMatch(conflict -> conflict.code().equals("LOCKED_BOOKING_UNREACHABLE")));
    }

    @Test
    void skippingFuelUsesEnteredRangeAndKeepsTodaysDrivingTime() {
        Request enough = request(Vehicle.PETROL_CAR, 390, 390, 180, "manali",
                null, HotelBand.MID_RANGE, null, null, List.of(), Set.of("tandi-fuel"),
                new Progress("tandi", 2, 260, 20, 8));
        Request tooLittle = request(Vehicle.PETROL_CAR, 390, 390, 180, "manali",
                null, HotelBand.MID_RANGE, null, null, List.of(), Set.of("tandi-fuel"),
                new Progress("tandi", 2, 240, 20, 8));
        RoutePlan resumed = route(planner.preview(enough), "manali");
        RoutePlan gap = route(planner.preview(tooLittle), "manali");

        assertTrue(resumed.feasible(), resumed.reason());
        assertEquals(2, resumed.days().getFirst().day());
        assertEquals(20, resumed.days().getFirst().stops().getFirst().drivingTodayMinutes());
        PlannedStop nextFuel = stops(resumed).stream().filter(stop -> stop.kind() == Kind.FUEL).findFirst().orElseThrow();
        assertEquals("upshi-fuel", nextFuel.id());
        assertEquals(40, nextFuel.rangeOnArrivalKm());
        assertFalse(gap.feasible());
        assertEquals("FUEL_GAP", gap.conflicts().getFirst().code());
    }

    @Test
    void schedulesNinetyMinuteBreaksAndReportsAnImpossibleInterval() {
        RoutePlan regular = route(planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 90, "manali",
                null, HotelBand.MID_RANGE, null, null, List.of(), Set.of(), null)), "manali");
        RoutePlan strict = route(planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 50, "manali",
                null, HotelBand.MID_RANGE, null, null, List.of(), Set.of(), null)), "manali");

        assertTrue(regular.feasible(), regular.reason());
        assertTrue(stops(regular).stream().allMatch(stop -> stop.drivingSinceBreakMinutes() <= 90));
        assertTrue(regular.days().stream().allMatch(day -> day.drivingMinutes() <= 480));
        assertTrue(regular.days().stream().anyMatch(day -> day.elapsedMinutes() > day.drivingMinutes()));
        assertFalse(strict.feasible());
        assertEquals("REST_GAP", strict.conflicts().getFirst().code());
        assertTrue(strict.conflicts().getFirst().message().contains("Murthal"));
    }

    @Test
    void switchingPriceBandAndSelectingAHotelRecalculatesAccess() {
        Preview budgetPreview = planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 180, "manali",
                null, HotelBand.BUDGET, "bilaspur-budget", 1, List.of(), Set.of(), null));
        RoutePlan budget = route(budgetPreview, "manali");
        RoutePlan premium = route(planner.preview(request(Vehicle.PETROL_CAR, 390, 390, 180, "manali",
                null, HotelBand.PREMIUM, "bilaspur-premium", 1, List.of(), Set.of(), null)), "manali");

        assertTrue(budget.feasible(), budget.reason());
        assertTrue(route(budgetPreview, "srinagar").feasible());
        assertTrue(premium.feasible(), premium.reason());
        PlannedDay budgetDay = budget.days().getFirst();
        PlannedDay premiumDay = premium.days().getFirst();
        assertEquals(HotelBand.BUDGET, budgetDay.hotelOptions().getFirst().band());
        assertEquals(HotelBand.PREMIUM, premiumDay.hotelOptions().getFirst().band());
        assertEquals("bilaspur-premium", premiumDay.stops().getLast().id());
        assertEquals(4, premiumDay.distanceKm() - budgetDay.distanceKm());
        assertEquals(8, premiumDay.drivingMinutes() - budgetDay.drivingMinutes());
    }

    private static Request request(Vehicle vehicle, int full, int current, int continuous, String routeId,
                                   String waypoint, HotelBand band, String hotelId, Integer hotelDay,
                                   List<Booking> locked, Set<String> skipped, Progress progress) {
        return new Request("Delhi", "Leh", vehicle, full, current, 30, continuous, 480, band, false,
                routeId, waypoint, hotelId, hotelDay, locked, skipped, progress);
    }

    private static RoutePlan route(Preview preview, String id) {
        return preview.routes().stream().filter(route -> route.id().equals(id)).findFirst().orElseThrow();
    }

    private static List<PlannedStop> stops(RoutePlan route) {
        return route.days().stream().flatMap(day -> day.stops().stream()).toList();
    }

    private static Route boundaryRoute(int km) {
        return new Route("test", "Boundary route", "", List.of(
                new Point("delhi", "Delhi", 0, 0, 0, 0, null, false, List.of(), List.of()),
                new Point("station", "Station", 0, 0, km, 100,
                        new FuelStop("station-fuel", Set.of(Fuel.PETROL), 1, 2), true, List.of(), List.of()),
                new Point("leh", "Leh", 0, 0, 215, 170, null, false, List.of(), List.of())),
                Set.of(Vehicle.PETROL_CAR));
    }
}
