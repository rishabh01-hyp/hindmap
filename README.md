# Hindmap

Hindmap is a road trip planner for a two-route Delhi–Leh demo. The Java planner builds itineraries around fuel reserve, breaks, and overnight stops. The React app displays the map, route comparison, and day-by-day plan. It saves the active trip, completed stops, and locked bookings in the current browser.

## Run locally

You need JDK 21 or newer, Maven, and a Node.js version supported by Vite 7.

1. In a terminal at the repository root, start the Spring Boot backend and leave it running:
   ```powershell
   cd code/backend
   mvn spring-boot:run
   ```
   Verify that [the API status endpoint](http://localhost:8080/api/v1/status) returns `{"status":"UP"}`. If it doesn't, check the Maven terminal for startup errors or a port 8080 conflict.
2. In a second terminal at the repository root, start the React frontend:
   ```powershell
   cd code/frontend
   npm ci
   npm run dev
   ```
3. Open [the planner](http://localhost:5173). It starts with a sample trip. The Vite development server forwards planning requests to the Java service.

## Try the demo

- Compare **Via Manali** and **Via Srinagar**. A 220 km gap between compatible fuel stations can make Manali infeasible for a shorter-range vehicle. Enter a 210 km full tank and a 30 km reserve to try it.
- Open the itinerary for an overnight day, view the hotel options, and switch price bands. Select **Preview stay** to assess the effect of a different location. Use the lock button beside an overnight stop to keep the booking on its day.
- Choose **Change plan** to preview an alternate route or supported detour. For a trip in progress, enter the current position, remaining range, and driving times. You can also skip fuel or rest from its itinerary row. Apply the preview to update the active trip.

The routes, distances, stop records, and hotel prices are illustrative. The terrain uses SRTM and GMTED2010 data distributed via Mapzen. The map credits [USGS](https://www.usgs.gov/) and [Natural Earth](https://www.naturalearthdata.com/).

## Validate

Run `mvn test` in `code/backend` and `npm run build` in `code/frontend`.

## Commit changes

Review `git status --short` first. From the repository root in PowerShell:

```powershell
.\commit-all.ps1 "Update trip setup"
```

Run `.\commit-all.ps1` without a message to be prompted. The script stages additions, edits, and deletions across the repository (except ignored, untracked files), then creates a local commit. It does not push or run in the background.

## Requirements

- [Product PRD](Road_Trip_Planner_PRD.md)
- [Technology and delivery PRD](Road_Trip_Planner_Technology_and_Delivery_PRD.md)
