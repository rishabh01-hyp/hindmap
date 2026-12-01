# Road Trip Planner

**Product requirements document · Proposed MVP**

## 1. Product goal

Turn a start point, destination, and vehicle profile into a multiday road trip with fuel stops, breaks, and overnight stays. When travellers change their route or skip a stop, rebuild the remainder of the trip and explain what changed.

Long distance travellers can get directions and search for places to stop. They still have to work out whether those stops fit together: Can this vehicle reach the next fuel station with its reserve intact? Does the hotel fit the daily driving limit? If a detour changes the answer, which other stops have to move?

**Primary users:** Motorcycle riders and petrol or diesel car drivers planning unfamiliar multiday trips in India. The first demo covers two sample Delhi–Ladakh routes. The demo dataset illustrates planning decisions and does not represent current road conditions.

**Success in the MVP:** A traveller can generate a plan without manually adding every stop, understand why the route was chosen, and see the consequences of a detour before accepting the revised plan.

## 2. First release scope

| Included | Later releases |
|---|---|
| Motorcycle, petrol car, and diesel car profiles | EV range and charging, other vehicle profiles |
| Two sample routes on one corridor, with curated stops and detours | General routing, larger coverage, current road restrictions |
| Fuel, rest, and hotel stops in a map and day-by-day timeline | Live navigation, automatic rerouting from GPS, offline maps |
| Budget, mid-range, and premium hotel categories | Live room availability, exact prices, booking integrations |
| Mark a stop completed, lock a booked hotel, adjust remaining fuel, and preview a replan | Shared trips and accounts |

Satellite flood overlays could later give context about a route. A confirmed closure or a traveller's manual exclusion would be a separate routing input.

## 3. Main workflow

1. **Set up the trip.** Enter origin and destination, vehicle and fuel type, estimated full-tank range, current usable range, minimum reserve, maximum continuous riding or driving time, and maximum driving time per day. Optionally choose a hotel price band and parking preference. Collect range directly in kilometres to avoid requiring a vehicle database.
2. **Generate a plan.** Compare both available routes. Show the recommended route, reasonable alternatives, total distance, estimated time per day, and why a route or stop was selected. Each day shows fuel stops, breaks, and an overnight town if needed. A fuel stop can double as a break when it meets the break requirement.
3. **Choose a hotel.** Show options in the preferred price band near the proposed overnight point. Switching bands updates those options. If the traveller selects a hotel with a different position, recalculate timing and fuel impact before applying it. A traveller can mark a hotel as booked and lock it to that day.
4. **Change the plan.** Pick an alternate route, add a supported waypoint, or skip a stop. Enter the current position and remaining range if the trip is underway. Show a preview with added, removed, and moved stops, plus any conflicts. Apply the revision only after the traveller accepts it.

## 4. Planning rules

| Rule | Required behavior |
|---|---|
| Vehicle and fuel | Consider routes marked suitable for the selected vehicle in the dataset. Consider only fuel stops that list a matching fuel type. |
| Fuel reserve | Subtract distance along the route, including access to and from stops. A stop or destination is reachable only if the vehicle can arrive with at least the chosen reserve. After a planned refuel, assume a full tank and display that assumption. After a skipped stop, use the actual remaining range entered by the traveller. |
| Rest | Use driving time between breaks to find a suitable stop before the preferred maximum. Add break duration to elapsed time. A qualifying break resets the continuous driving timer. If no eligible stop fits, show the gap and offer a route or schedule change. |
| Day split | End the day at a reachable overnight stop before the daily driving limit is exceeded. Driving and elapsed time are displayed separately so breaks don't disappear from the schedule. Overnight stays reset the daily driving total. |
| Hotel preferences | Rank options by price band, parking preference, and distance from the route. Show an explicit message if no option matches. Prices are indicative and rooms are unverified. |
| Locked bookings | Keep the booked hotel and its day. If the new route makes it unreachable within the limits, retain it and explain the conflict. Ask the traveller to change the route, change their limits, or unlock the booking. |
| Incomplete data | Show where fuel or stop records are missing or stale. Use wording such as “No compatible fuel stop in this dataset” and display the source and last checked date. |

**How to choose the stops:** Store each route as ordered points and legs with distance and estimated driving minutes. Attach eligible stops to their locations on the route. The planner walks the route with the remaining range, driving time since the last break, and the current day's driving time. It looks ahead at reachable stops before choosing one. If that choice leaves the next leg impossible, it tries an earlier stop or a different overnight split. This matters because waiting until the fuel reserve is nearly reached can skip the only station that makes the next gap possible. Rank feasible plans by closeness to traveller preferences, then total elapsed time and stop detour distance.

**How replanning works:** Start from the traveller's current position and remaining range, carrying forward their driving time today and since their last break. Keep completed stops in the trip history. Pass booked hotels back into the same planner as fixed stops. Compare the revised plan with the prior one and return both the change summary and any unresolved conflicts.

## 5. Implementation approach

| Component | Responsibility |
|---|---|
| Planner interface | Profile form, route map, day-by-day timeline, hotel choices, and replan preview. A web app works well for the first version. |
| Planning engine | A deterministic function that takes route candidates, stop data, and trip constraints and returns a feasible itinerary or specific conflicts. Both initial planning and replanning use it. |
| Route and stop dataset | Two versioned route fixtures with geometry, segment distances and times, fuel compatibility, stop detours, hotel price bands, parking, and data freshness. Include one alternate route with a deliberate fuel gap for the demo. |
| Trip records | A trip stores its vehicle profile, constraints, active revision, completed and locked stops, and last entered progress. Itineraries retain the data timestamp and explanation for important decisions. |

Start with fixture data and a planning engine that can be run on its own. Connect it to the map after it can generate a complete itinerary and identify an impossible fuel gap. Routing and place data providers can be selected once the prototype shows what coverage it needs. The product requirements do not depend on a specific frontend language, backend framework, or hosting provider.

## 6. Demo and acceptance criteria

All distances in the demo are illustrative.

| Scenario | Expected result |
|---|---|
| Generate the same trip for a motorcycle with 180 km usable range and a car with 360 km usable range after reserve | A 220 km stretch with no compatible station in the fixture makes that route unavailable to the motorcycle. The planner tries the alternate route and explains the difference. |
| Start with 150 km remaining and a 30 km reserve | A station 120 km away is eligible if otherwise suitable. One 121 km away is rejected. |
| Add a detour and a booked hotel can still be reached | The revised plan keeps that hotel and shows which fuel and rest stops changed, with reasons. |
| Add a detour and the hotel now exceeds that day's driving limit | The booking remains visible, and the preview shows the timing conflict and the decisions that would resolve it. |
| Skip a fuel stop mid-trip | The preview uses the traveller's updated remaining range and identifies the next reachable compatible station or reports a gap. |
| Set a 90-minute break interval | Each planned leg fits the limit, or the preview identifies the leg where the dataset has no suitable break stop. |
| Switch from budget to premium hotels | The app updates the hotel shortlist. If the traveller selects a hotel that changes the route, the app recalculates that day's plan. |

## 7. Build order and validation

1. **Plan one route.** Add sample route and stop data. Calculate fuel, breaks, and overnight stops and expose the results as a text itinerary.
2. **Compare the routes.** Add vehicle profiles, route ranking, the map, and hotel choices. Display a reason when a candidate is excluded.
3. **Replan in progress.** Add saved trip state, completed stops, booked hotels, and a change preview.
4. **Try it with travellers.** Give one rider and one driver the same scenario. See whether they can generate a plan without help, identify the reason for each key stop, and understand what changed after a detour. Use their feedback to refine the inputs and explanations.
