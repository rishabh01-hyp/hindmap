# Hindmap

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Motorcycle riders and petrol or diesel car drivers in India planning unfamiliar multiday road trips. The first demo serves travellers planning between Delhi and Leh in Ladakh.

## Product Purpose

Turn a start, destination, vehicle range, and driving limits into a multiday itinerary with reachable fuel, rest, and overnight stops. Travellers should be able to understand why stops were chosen and assess a detour before accepting a revision.

## Positioning

The planner checks that stops fit together across the trip. It tracks fuel reserve, time between breaks, time driven each day, and the effect of booked hotels on replanning.

## Operating Context

Travellers compare two sample routes, choose hotel preferences, and follow a map or a day-by-day timeline. During a trip, they can mark stops complete, lock a booked hotel, enter progress, and preview changes from that point.

## Capabilities and Constraints

- The first release uses versioned fixtures for two Delhi–Leh routes with illustrative distances, times, stops, and detours.
- Fuel availability and hotel records are illustrative. Hotel prices are indicative and rooms are unverified. The demo is for evaluating the planner.
- The demo accepts range directly in kilometres. Each planned refuel assumes a full tank.
- A revision preserves completed stops and locked bookings. If a booking exceeds a limit, the preview names the conflict and leaves the active itinerary in place.

## Evidence on Hand

[Product requirements](Road_Trip_Planner_PRD.md) and [technology and delivery plan](Road_Trip_Planner_Technology_and_Delivery_PRD.md).

## Product Principles

- Explain why a route or stop fits the traveller’s limits.
- Surface gaps in the sample data at the point of decision.
- Show the impact of a change and ask for acceptance before replacing the plan.
- Keep the timeline usable on a phone and independent of the map.
