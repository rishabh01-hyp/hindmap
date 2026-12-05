package com.hindmap.planner.trip;

import java.util.List;
import java.util.Set;

import static com.hindmap.planner.trip.PlannerModel.*;

final class DemoRoutes {
    static final String SOURCE = "Hindmap sample routes";
    static final String CHECKED_DATE = "2026-12-05";
    static final String VERSION = "delhi-leh-v1";
    static final String ORIGIN = "Delhi";
    static final String DESTINATION = "Leh";

    private static final Set<Vehicle> VEHICLES = Set.of(Vehicle.MOTORCYCLE, Vehicle.PETROL_CAR, Vehicle.DIESEL_CAR);
    private static final Set<Fuel> BOTH_FUELS = Set.of(Fuel.PETROL, Fuel.DIESEL);
    private static final Set<Fuel> DIESEL_ONLY = Set.of(Fuel.DIESEL);

    private static final Point DELHI = point("delhi", "Delhi", 77.2090, 28.6139, 0, 0);

    static final List<Route> ROUTES = List.of(
            new Route("manali", "Via Manali", "Chandigarh · Manali · Keylong", List.of(
                    DELHI,
                    point("murthal", "Murthal", 77.0861, 29.0347, 48, 55, fuel("murthal"), true),
                    point("panipat", "Panipat", 76.9635, 29.3909, 90, 95),
                    point("karnal", "Karnal", 76.9905, 29.6857, 126, 132, fuel("karnal"), true),
                    point("pipli", "Pipli", 76.8760, 29.9947, 155, 163),
                    point("ambala", "Ambala", 76.7821, 30.3752, 203, 210, fuel("ambala"), true),
                    point("chandigarh", "Chandigarh", 76.7794, 30.7333, 248, 270, fuel("chandigarh"), true,
                            hotels("chandigarh", "City Court Lodge", "Sector 17 Residency", "Capitol House"), List.of()),
                    point("rupnagar", "Rupnagar", 76.5260, 30.9681, 292, 318, null, true),
                    point("kiratpur", "Kiratpur", 76.5700, 31.1810, 324, 352),
                    point("swarghat", "Swarghat", 76.7199, 31.2277, 354, 390, null, true),
                    point("bilaspur", "Bilaspur", 76.7599, 31.3406, 387, 430, fuel("bilaspur"), true,
                            hotels("bilaspur", "Lakeside Lodge", "Gobind Sagar Inn", "Reservoir Retreat"), List.of()),
                    point("sundernagar", "Sundernagar", 76.9050, 31.5340, 429, 480, null, true),
                    point("mandi", "Mandi", 76.9260, 31.7087, 453, 509, fuel("mandi"), true,
                            hotels("mandi", "Beas Guesthouse", "Mandi Riverside Inn", "Beas Valley Retreat"), List.of()),
                    point("pandoh", "Pandoh", 77.0500, 31.6720, 474, 540),
                    point("aut", "Aut", 77.2080, 31.7470, 497, 567, null, true),
                    point("kullu", "Kullu", 77.1095, 31.9579, 536, 611, fuel("kullu"), true,
                            hotels("kullu", "Orchard Guesthouse", "Kullu Valley Inn", "Riverstone Retreat"), List.of()),
                    point("manali", "Manali", 77.1892, 32.2432, 575, 674, fuel("manali"), true,
                            hotels("manali", "Pine View Lodge", "Manali Riverside Inn", "Cedar Ridge Retreat"), List.of()),
                    point("solang", "Solang Junction", 77.1336, 32.3220, 591, 701, null, true, List.of(), List.of(
                            new Waypoint("solang-valley", "Solang Valley", "Adds 12 km and about 30 min via Solang Junction.",
                                    77.1533, 32.3172, 6, 15),
                            new Waypoint("rohtang-pass", "Rohtang Pass", "Adds 46 km and about 100 min via Solang Junction.",
                                    77.2468, 32.3727, 23, 50))),
                    point("sissu", "Sissu", 77.1300, 32.4820, 613, 737, null, true),
                    point("tandi", "Tandi", 76.9850, 32.5570, 650, 803, fuel("tandi", BOTH_FUELS, 0, 0), true),
                    point("keylong", "Keylong", 77.0300, 32.5752, 658, 820, null, true,
                            hotels("keylong", "Keylong Travellers Lodge", "Bhaga House", "Lahaul River Retreat"), List.of()),
                    point("jispa", "Jispa", 77.1705, 32.6406, 681, 860, null, true,
                            hotels("jispa", "Bhaga Camp", "Jispa River Lodge", "Valley View Retreat"), List.of()),
                    point("darcha", "Darcha", 77.2340, 32.6690, 691, 875),
                    point("zingzing", "Zingzing Bar", 77.3541, 32.7790, 725, 930, null, true),
                    point("baralacha", "Baralacha La", 77.4160, 32.7560, 743, 959),
                    point("sarchu", "Sarchu", 77.6120, 32.9080, 757, 985,
                            fuel("sarchu", DIESEL_ONLY, 0, 0), true, List.of(
                                    hotel("sarchu-camp", "Sarchu Transit Camp", HotelBand.BUDGET, true, 1, 3, 1900)), List.of()),
                    point("nakee-la", "Nakee La", 77.6860, 33.0290, 785, 1027, null, true),
                    point("pang", "Pang", 77.8250, 33.1620, 826, 1085, null, true),
                    point("debring", "Debring", 77.9960, 33.4380, 849, 1133, null, true),
                    point("tanglang-la", "Tanglang La", 77.7720, 33.5100, 858, 1153),
                    point("upshi", "Upshi", 77.8120, 33.8221, 870, 1179,
                            fuel("upshi", BOTH_FUELS, 0, 0), true),
                    point("karu", "Karu", 77.7370, 33.9160, 891, 1206),
                    point("leh", "Leh", 77.5770, 34.1526, 918, 1245)
            ), VEHICLES),
            new Route("srinagar", "Via Srinagar", "Jammu · Srinagar · Kargil", List.of(
                    DELHI,
                    point("murthal", "Murthal", 77.0861, 29.0347, 48, 55, fuel("murthal"), true),
                    point("panipat", "Panipat", 76.9635, 29.3909, 90, 95),
                    point("karnal", "Karnal", 76.9905, 29.6857, 126, 132, fuel("karnal"), true),
                    point("pipli", "Pipli", 76.8760, 29.9947, 155, 163),
                    point("ambala", "Ambala", 76.7821, 30.3752, 203, 210, fuel("ambala"), true),
                    point("rajpura", "Rajpura", 76.5910, 30.4800, 230, 238),
                    point("sirhind", "Sirhind", 76.3880, 30.6450, 264, 275, null, true),
                    point("ludhiana", "Ludhiana", 75.8573, 30.9010, 314, 331, fuel("ludhiana"), true,
                            hotels("ludhiana", "Miller Ganj Lodge", "Ludhiana Central Inn", "The Sutlej House"), List.of()),
                    point("phagwara", "Phagwara", 75.7716, 31.2240, 352, 374, null, true),
                    point("jalandhar", "Jalandhar", 75.5762, 31.3260, 376, 407, fuel("jalandhar"), true,
                            hotels("jalandhar", "Doaba Guesthouse", "Jalandhar Central Inn", "Garden Court"), List.of()),
                    point("dasuya", "Dasuya", 75.6540, 31.8200, 434, 464, null, true),
                    point("mukerian", "Mukerian", 75.6170, 31.9530, 453, 488),
                    point("pathankot", "Pathankot", 75.6421, 32.2643, 493, 527, fuel("pathankot"), true,
                            hotels("pathankot", "Shivalik Lodge", "Pathankot Gateway Inn", "Hillside Retreat"), List.of()),
                    point("kathua", "Kathua", 75.5170, 32.3870, 522, 560, null, true),
                    point("samba", "Samba", 75.1220, 32.5530, 559, 598, null, true),
                    point("jammu", "Jammu", 74.8570, 32.7266, 600, 653, fuel("jammu"), true,
                            hotels("jammu", "Tawi Guesthouse", "Jammu Central Inn", "Tawi View Hotel"), List.of()),
                    point("nagrota", "Nagrota", 74.9130, 32.8030, 620, 687),
                    point("udhampur", "Udhampur", 75.1410, 32.9160, 661, 729, fuel("udhampur"), true),
                    point("chenani", "Chenani", 75.2850, 33.0321, 693, 778, null, true),
                    point("ramban", "Ramban", 75.2430, 33.2470, 737, 834, fuel("ramban"), true,
                            hotels("ramban", "Chenab Lodge", "Ramban Wayside Inn", null), List.of()),
                    point("banihal", "Banihal", 75.1950, 33.4370, 780, 894, null, true),
                    point("qazigund", "Qazigund", 75.1660, 33.5880, 803, 925, null, true),
                    point("anantnag", "Anantnag", 75.1480, 33.7310, 827, 956, fuel("anantnag"), true),
                    point("awantipora", "Awantipora", 74.9990, 33.9220, 855, 995, null, true),
                    point("srinagar", "Srinagar", 74.7973, 34.0837, 888, 1043, fuel("srinagar"), true,
                            hotels("srinagar", "Old City Guesthouse", "Dal View Residency", "Zabarwan Retreat"), List.of(
                                    new Waypoint("dal-lake", "Dal Lake", "Adds 10 km and about 30 min via Srinagar.",
                                            74.8670, 34.1100, 5, 15),
                                    new Waypoint("gulmarg", "Gulmarg", "Adds 92 km and about 150 min via Srinagar.",
                                            74.3810, 34.0484, 46, 75))),
                    point("ganderbal", "Ganderbal", 74.7820, 34.2300, 915, 1079, null, true),
                    point("kangan", "Kangan", 74.8980, 34.2620, 942, 1115, null, true),
                    point("sonamarg", "Sonamarg", 75.2890, 34.3040, 979, 1168, fuel("sonamarg"), true,
                            hotels("sonamarg", "Sindh View Lodge", "Sonamarg Alpine Inn", "Mountain Meadow Retreat"), List.of()),
                    point("zoji-la", "Zoji La", 75.4740, 34.2790, 1010, 1234, null, true),
                    point("drass", "Drass", 75.7500, 34.4290, 1039, 1285, fuel("drass"), true),
                    point("kargil", "Kargil", 76.1349, 34.5539, 1097, 1360, fuel("kargil"), true,
                            hotels("kargil", "Suru Guesthouse", "Kargil Riverside Inn", "Suru Valley Retreat"), List.of()),
                    point("mulbekh", "Mulbekh", 76.3460, 34.3720, 1135, 1418, null, true),
                    point("fotula", "Fotu La", 76.7330, 34.3050, 1192, 1496, null, true),
                    point("lamayuru", "Lamayuru", 76.7750, 34.2830, 1210, 1521, null, true,
                            hotels("lamayuru", "Moonland Guesthouse", "Lamayuru Wayside Inn", null), List.of()),
                    point("khaltse", "Khaltse", 76.8700, 34.3170, 1230, 1554, fuel("khaltse"), true),
                    point("nimmoo", "Nimmoo", 77.3270, 34.1890, 1281, 1620, null, true),
                    point("leh", "Leh", 77.5770, 34.1526, 1315, 1672)
            ), VEHICLES)
    );

    private DemoRoutes() {}

    static Demo demo() {
        return new Demo(ORIGIN, DESTINATION, SOURCE, CHECKED_DATE, VERSION, ROUTES.stream()
                .map(route -> new RouteOverview(route.id(), route.name(), route.via(),
                        route.destination().distanceKm(), route.destination().drivingMinutes(), route.geometry(null),
                        route.points().stream().map(Point::overview).toList(), route.waypointOverview())).toList());
    }

    private static Point point(String id, String name, double longitude, double latitude, int km, int minutes) {
        return point(id, name, longitude, latitude, km, minutes, null, false);
    }

    private static Point point(String id, String name, double longitude, double latitude, int km, int minutes,
                               FuelStop fuel, boolean rest) {
        return point(id, name, longitude, latitude, km, minutes, fuel, rest, List.of(), List.of());
    }

    private static Point point(String id, String name, double longitude, double latitude, int km, int minutes,
                               FuelStop fuel, boolean rest, List<Hotel> hotels, List<Waypoint> waypoints) {
        return new Point(id, name, longitude, latitude, km, minutes, fuel, rest, hotels, waypoints);
    }

    private static FuelStop fuel(String pointId) {
        return fuel(pointId, BOTH_FUELS, 1, 3);
    }

    private static FuelStop fuel(String pointId, Set<Fuel> fuels, int km, int minutes) {
        return new FuelStop(pointId + "-fuel", fuels, km, minutes);
    }

    private static List<Hotel> hotels(String pointId, String budget, String midRange, String premium) {
        var standard = List.of(
                hotel(pointId + "-budget", budget, HotelBand.BUDGET, false, 1, 3, 1600),
                hotel(pointId + "-mid", midRange, HotelBand.MID_RANGE, true, 2, 5, 3600));
        if (premium == null) {
            return standard;
        }
        return List.of(standard.getFirst(), standard.getLast(),
                hotel(pointId + "-premium", premium, HotelBand.PREMIUM, true, 5, 11, 7200));
    }

    private static Hotel hotel(String id, String name, HotelBand band, boolean parking,
                               int accessKm, int accessMinutes, int price) {
        return new Hotel(id, name, band, parking, accessKm, accessMinutes, price);
    }
}
