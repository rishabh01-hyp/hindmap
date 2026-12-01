# Road Trip Planner Technology and Delivery

**Technical PRD and developer runbook · 1 December 2026**

Companion document to the Road Trip Planner Product PRD. This document specifies the proposed implementation and the steps to get it live. Commands assume the planned files exist. The sample domains below are placeholders.

## 1. Architecture decisions

| Layer | Choice | Reason |
|---|---|---|
| Website and first mobile experience | React with JavaScript, Vite, React Router, MapLibre GL JS | One responsive UI for desktop and phone. Add a manifest and icons for installability. Keep a text itinerary available when the map fails. |
| Native mobile later | React Native with Expo in a separate app folder | Reuse the API, authentication model, and shared JavaScript client. Start native work when field testing shows a need for background location, push, or native offline support. |
| Backend | Java 21, Spring Boot, Maven Wrapper, Spring MVC and Validation, Spring Security, Actuator | One backend organized into feature packages. The planner is plain Java and can run independently of HTTP or the database. Pin supported dependency versions and commit lockfiles and wrappers. |
| Data | PostgreSQL with Flyway migrations, Spring Data JPA, HikariCP | Durable trips, plan revisions, memberships, chat, and reviews. Use geometry in GeoJSON and indexed corridor segments first. Consider PostGIS when general route overlap becomes necessary. |
| Identity | Firebase Authentication with Google sign-in for the pilot | React obtains a Firebase ID token. Spring verifies the token signature, audience, issuer, expiry, and subject, then checks roles and group membership in PostgreSQL. Use the verified UID as the account key. |
| Map and directions | MapLibre with OpenFreeMap tile style and visible attribution. Versioned route and stop fixtures for two sample corridors. | A map displays geometry. Routing and stop planning are separate functions. Add a directions and places provider behind an adapter when moving beyond the sample corridor. |
| Weather | Open-Meteo via the backend for a noncommercial pilot. Link to IMD for official warnings in India. | Sample forecast points along planned arrival times. Cache provider responses and display attribution and forecast age. Commercial use needs an appropriate plan or provider. |
| Deployment | GitHub monorepo, Cloudflare Pages for static web assets, Render for the Java Docker service, Neon for PostgreSQL | Separate deployments from the same repository. The app can run on free plans for a small demo. |

### How the services connect

```mermaid
flowchart TD
    U["Traveller browser"]
    W["Cloudflare Pages website"]
    I["Firebase sign-in"]
    M["Map tiles"]
    A["Spring Boot API"]
    D["Neon PostgreSQL"]
    F["Weather API"]
    U --> W
    W --> I
    W --> M
    W -->|"HTTPS JSON and bearer ID token"| A
    A -->|"TLS JDBC"| D
    A -->|"Cached forecast requests"| F
```

The user opens the website and signs in. React calls the API with `Authorization: Bearer <Firebase ID token>`. The Spring API validates the token and uses the caller's UID to authorize access. Java handles planning and returns JSON. Only Java connects to PostgreSQL. Browser configuration contains public values such as the API URL and Firebase Web SDK configuration. Database credentials and provider secrets are set only on the server.

For local development, Vite serves the site at `http://localhost:5173` and Spring serves the API at `http://localhost:8080`. Set `VITE_API_BASE_URL=http://localhost:8080/api/v1` and add the local frontend origin to the Spring CORS allowlist. In production, set the Pages environment variable to the Render HTTPS API URL and set the Render origin allowlist to the exact production Pages origin. Permit preflight requests and the `Authorization` and `Content-Type` headers. CORS config controls what the browser may send. The API checks identity and permissions for every private request.

## 2. Repository and API contracts

```text
road-trip-planner/
  frontend/                 React and Vite
  backend/                  Java, Maven Wrapper, Dockerfile
    src/main/resources/
      db/migration/         Flyway SQL files
      data/                 sample route and stop fixtures bundled into the JAR
  docs/                     product PRD, technical PRD, OpenAPI contract
  .github/workflows/        continuous integration
  compose.yaml              local PostgreSQL
  .env.example              variable names and dummy values
  README.md                 setup, deployment, and demo
```

Use an OpenAPI contract checked into Git. Agree on the request, success response, and error shape before wiring each screen. Use a machine-readable error code, a short message, and an optional request ID. Keep IDs opaque and date-time values in ISO 8601, with a time zone for each planned day.

| API under `/api/v1` | What it does |
|---|---|
| `POST /plans/preview`, `POST /trips` | Generate a plan from profile, timing, and route candidates. Save a plan when the user accepts it. |
| `POST /trips/{id}/replan`, `POST /trips/{id}/revisions` | Preview a replan and apply an approved revision. Include an expected revision number and return 409 if the active plan changed first. |
| `GET /trips/{id}/weather` | Return forecast checkpoints, preparation suggestions, data timestamps, and missing-data states. |
| `GET /companions`, `POST /join-requests` | Rank opted-in cards by date, direction, shared segment, and pace. Create requests without revealing precise locations. |
| `GET /groups/{id}/messages?after=…`, `POST /groups/{id}/messages` | Read new chat messages by cursor. Validate membership and limit message size and posting frequency. |
| `POST /groups/{id}/location-sessions`, `PUT /groups/{id}/my-location`, `DELETE /groups/{id}/my-location`, `GET /groups/{id}/locations` | Opt in to sharing, publish the latest position, stop sharing, and read current group pins. Never return expired coordinates. |
| `GET /communities/{id}/posts`, `POST /reviews`, `POST /reports` | Support trip discovery, eligible reviews, and a moderator queue. Add posting and moderation endpoints with their corresponding roles. |

Data groups: `users` and `profiles`; `trips`, `plan_revisions`, and `trip_stops`; `trip_listings` and `listing_segments`; `groups`, `group_memberships`, and `join_requests`; `messages`, `community_posts`, `reviews`, `blocks`, and `reports`; `location_sessions` and `latest_locations`. Index group messages by group and cursor, discovery by date and corridor, and location visibility by group and expiry. Enforce one review per eligible reviewer, subject, and completed trip with a unique constraint. Publish revisions and enforce membership changes in database transactions.

## 3. User experience and implementation rules

| Screen | What the user should be able to do |
|---|---|
| Trip setup | Enter a route and vehicle, adjust range, reserve, driving limits, and hotel budget. Show how defaults affect the plan. Offer a demo trip without signing in. |
| Trip map and timeline | Tap a numbered pin to see the stop, reason, timing, and data freshness. On mobile, switch from map to itinerary without losing the selected day. Provide text labels in addition to colors. |
| Replan preview | Compare distance, day timings, and changed stops. Highlight conflicts with booked hotels and require approval before replacing the existing plan. |
| Weather | Show forecast checkpoints with local timestamps. Explain each packing suggestion and provide a separate link to official warnings. Keep the itinerary usable if forecasts fail. |
| Companions and community | Browse by corridor and date, understand why someone matches, request to join, and manage requests. Include clear report, block, and mute actions before opening public chat. |
| Group map and chat | Show whose location is visible and how recent it is. Provide a persistent Stop sharing button, manual check-ins, message history, and reconnect states. |
| Reviews and feedback | Offer structured member reviews after mutual completion. Let users report abusive reviews or privately report incorrect stop information. Collect pilot usability feedback separately from public ratings. |

**Location:** Use browser `watchPosition` in an HTTPS foreground session and send at most one update every 30 seconds when sharing. Start with sharing off and an explicit expiry. Authorize each write and read against active membership and session status. Upsert only the newest position. Show Last seen after 90 seconds and hide a position after five minutes without an update, even if consent has not expired. Stop sharing invalidates the session and deletes its latest row. Removing a member must revoke both read and write access. GPS denial, offline mode, and background throttling get distinct UI states. Do not cache private responses in the service worker or put coordinates in logs. For reconnects, send only a fresh coordinate from an active session.

**Matching and group plans:** Compare ordered segments and their direction, with overlapping date windows. Use a stable scoring rule and show the matched distance. Use approximate discovery locations until both people accept. For group planning, check each vehicle's constraints, not a group average. Block controls must affect discovery and new contact. Moderators can remove content and suspend accounts, and actions are recorded for review.

**Weather:** Sample start, end, overnight towns, and a capped number of intermediate points using planned arrival times. Batch or cache compatible provider queries. Cache by forecast grid bucket and time window, and record fetch time. Recalculate after a replan. For cold, hot, wet, or windy segments, show preparation suggestions with the checkpoint that triggered them. For trips outside the forecast window, show when to check again. A provider timeout must never hold up route generation.

## 4. Developer setup and first deployment

These are the steps the account owner handles. A coding assistant can produce the files and commands, but account login, GitHub authorization, sign-in configuration, billing decisions, secret entry, DNS ownership, and launch approval need an authorized person.

1. **Create the repository.** In GitHub select **New repository**, name it `road-trip-planner`, choose Private initially, and leave README initialization unchecked if the code folder already has one. Enable two-factor authentication and restrict contributor access. In your project folder, check `git status` and `git remote -v` before adding a remote. Use a new folder or deliberately verify the existing history belongs to this project.

   ```powershell
   git init -b main
   git remote add origin https://github.com/YOUR_USERNAME/road-trip-planner.git
   git remote -v
   git status --short
   git add .
   git commit -m "Initialize road trip planner"
   git push -u origin main
   ```

   If `origin` already exists and you have confirmed this is the right local repo, use `git remote set-url origin <new-repository-url>`. Ignore `.env`, environment overrides, service credentials, `frontend/dist/`, `node_modules/`, and `backend/target/`. Review staged files before pushing.

2. **Install local prerequisites.** Install Git, JDK 21, an active Node LTS release supported by the chosen Vite version, and Docker Desktop or a compatible engine. Check `java -version`, `node -v`, and `docker compose version`. Use the repo's Maven Wrapper on Windows.
3. **Run the three local pieces.** From the repo root run `docker compose up -d db`. In a second PowerShell window, set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `APP_ALLOWED_ORIGINS` using the values in the local README. From `backend/`, run `./mvnw.cmd spring-boot:run`. In a third window, set the Vite API URL in `frontend/.env.local`, then run `npm ci` and `npm run dev` from `frontend/`. Use the demo to verify the browser calls Spring and Flyway creates the expected local schema.
4. **Create the production database.** Create a Neon project and choose a region near the Render service. Use the Connect panel to obtain the Java JDBC connection details. Put the database endpoint, DB user, and password into Render secrets with TLS enabled. For the pilot, use a direct endpoint and cap Hikari connections at 5 as a starting point. A PostgreSQL URI from the dashboard may need converting to the `jdbc:postgresql://host/database?sslmode=require` form. Use synthetic seed data in the public demo. Keep staging separate from production.
5. **Set up sign-in.** Create a Firebase project and a web app, enable the Google sign-in provider, and list the local and deployed frontend origins' hostnames under authorized domains as appropriate. Copy the public web configuration to the Vite environment variables. Set `FIREBASE_PROJECT_ID` on Spring. Configure Spring to verify Firebase ID tokens against the Firebase issuer and project audience. Protect the private endpoints first and test a request with a missing token and with the wrong group membership. Keep auth disabled only for the public fixture demo endpoint.
6. **Deploy Spring.** In Render create a Web Service, connect the GitHub repository, choose Docker, and set the root directory to `backend` with a Dockerfile there. The Dockerfile builds with Maven and runs the packaged JAR as a non-root process. Set `server.port=${PORT:8080}` and bind to `0.0.0.0`. Configure a minimal `/actuator/health` check without public health details. Add the database and auth settings, deploy, and inspect the Flyway and startup logs. Save the generated HTTPS API URL.
7. **Deploy React.** In Cloudflare create a Pages project connected to the same GitHub repository. Select `main`, set root directory to `frontend`, build command to `npm ci && npm run build`, and output to `dist`. Set `VITE_API_BASE_URL=https://YOUR-SERVICE.onrender.com/api/v1` and the public auth values. Deploy, then add the actual Pages origin in Render and its hostname in Firebase. Trigger a new frontend build when changing any Vite build-time setting. Verify that refreshing a nested trip route loads the app. Add a custom domain and DNS records only if you want one.
8. **Set up releases.** Create a GitHub Actions workflow to compile Java with the wrapper, run the planner checks, install JS dependencies with `npm ci`, and build React. Use pull requests and required checks if your GitHub plan supports them. Deploy successful merges to `main`. Confirm the release sha in both hosts and open the deployed site on a phone. Check the planner, protected API access, two-account group permissions, location revocation, and weather fallbacks before inviting users.

**AWS option:** If using your AWS credits is a project goal, keep the same Docker image and move Java to ECS on Fargate with an HTTPS ingress, or to an EC2 instance you manage. Reuse the React host and database initially. Check the actual account's credits, expiry date, and eligible services first. Network, compute, storage, and logging can incur charges. Set a budget alert before provisioning. A budget alert does not cap spending. The pilot runbook above uses Render so you can deploy without provisioning AWS infrastructure.

## 5. Capacity, limits, and scaling

Provider limits were checked on 1 December 2026. Recheck plan details in each console before launch.

| Service | Pilot capacity and consequence |
|---|---|
| Cloudflare Pages Free | 500 builds per month and one concurrent build per account. Static hosting removes frontend assets from the Java server's workload. |
| Render Free Web Service | One instance, 512 MB RAM, 750 running hours per workspace per month. Sleeps after 15 minutes without inbound traffic and can take about a minute to wake. Files are ephemeral. Bandwidth and build quotas are separate. Render may restrict unusually high outbound traffic. View the current allowances and spend settings in your console. |
| Neon Free | The current pricing page lists 100 compute-unit hours monthly and 1 GB storage per project. Compute usage depends on how long the database stays active and how much compute it uses. Check usage and scale-to-zero settings in the project dashboard. |
| Open-Meteo Free API | Noncommercial use only, with fewer than 10,000 calls per day, 5,000 per hour, and 600 per minute under current terms. Cache by arrival window and checkpoint, enforce an app-level request cap, and fall back to stale or unavailable weather. |

No provider limit translates directly to a fixed count of users. For example, 20 riders sending one location update every 30 seconds produce about 0.67 writes per second. If those same 20 clients fetch their group pins every 30 seconds, that adds about 0.67 reads per second before chat or trip requests. This is only a traffic estimate. Load test in a staging environment you control before increasing pilot size.

Start with invite-only groups, 20 members per group, cursor-paginated chat, location polling every 30 seconds while the map is open, and chat polling every 15 seconds while visible. Add server-side limits per user and endpoint, return 429 with retry guidance, and use backoff after errors. Put request deadlines on planner and provider calls. Send weather outside the core planning request and disable weather or public chat independently if they overload the pilot. Keep the Java heap below the container memory ceiling and watch total memory, including JVM overhead.

Move to always-on compute when cold starts interrupt trips or when availability is part of the promise. Upgrade whichever constraint measurements identify first. Persistent high memory calls for more RAM. High database utilization calls for query tuning, indexing, and possibly a different compute or storage plan. When polling becomes the bottleneck, use a group event stream or WebSockets on always-on hosting, and add shared pub/sub before running multiple API instances.

## 6. Monitoring, incidents, and operations

| Signal | Where to look and what to do |
|---|---|
| API uptime and errors | Render deploy status, health checks, and structured application logs. Track 5xx, 429, p95 response time, and cold starts separately. Public health reveals status only. Restrict internal metrics. |
| Database | Track Neon storage, compute, connection usage, and slow queries. Set quota warnings where available. Document how to export encrypted backups and verify a restore into a separate database before accepting real user data. Exclude location data from app-managed exports and check the provider's recovery retention. If that retention does not fit the privacy promise, move coordinates to an expiring store before enabling sharing for real users. |
| External services | Track weather timeouts, cache hit rate, and quota usage. Log provider status and latency without logging route coordinates or tokens. |
| User-facing quality | Track completed trip plans, conflict reasons, accepted replans, successful join requests, and stale map state. Review pilot feedback weekly and separate product issues from missing provider data. |
| Moderation | Review reports regularly, set an owner for suspensions and appeals, and keep moderator access auditable. Keep public chat off until moderation coverage exists. |

Example pilot alert thresholds are sustained 5xx above 2% for five minutes with enough traffic to be meaningful, warm p95 above two seconds for ten minutes, or projected resource usage above 80% of a quota. Add a synthetic check on always-on infrastructure. On free hosting, frequent external pings change the sleep behavior and can consume the quota.

When a release breaks, reproduce using the request ID and inspect the last deploy. Roll back the failing frontend or backend to a compatible revision and disable the affected feature if needed. Prefer additive database migrations so old and new code can temporarily work against the same schema. Never assume rolling back the application reverses a database migration. Confirm service recovery and record the cause and follow-up.

## 7. Delivery sequence

| Stage | Ship | Exit criteria |
|---|---|---|
| A | Planner engine, fixture routes, map and timeline, replan preview | Same route produces explainably different plans by vehicle, and locked hotels survive or show a conflict. |
| B | Hosted website and API, accounts and saved trips, weather | A trip survives restart. Deployed browser calls the correct API. Unknown and stale forecast states are clear. |
| C | Companion cards, partial-route matching, join requests, private groups, and group chat | Two accounts can agree on an overlapping segment. A third account cannot access their private group. |
| D | Foreground group location, community posts, reviews, reporting and moderation | Consent, stale pins, revocation, and review eligibility work on two phones. The pilot has a named moderation owner. |
| E | Moderated global chat, native app, broader route coverage and EV profiles | Prioritize using pilot feedback and measured load. Validate mobile permission and background behavior on real devices before release. |

## 8. Official references

- [Render Free limits](https://render.com/docs/free) · [Web services](https://render.com/docs/web-services) · [Health checks](https://render.com/docs/health-checks)
- [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) · [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Neon pricing](https://neon.com/pricing) · [AWS Free Tier](https://aws.amazon.com/free/)
- [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) · [Verify Firebase ID tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- [OpenFreeMap quick start](https://openfreemap.org/quick_start/) · [Open-Meteo terms](https://open-meteo.com/en/terms) · [India Meteorological Department](https://mausam.imd.gov.in/) · [Browser geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition)

## 9. Design choices and additions made for this PRD

- Chose a site that works on phones first and a native app later. This lets the pilot validate trip planning before taking on continuous background location and app store distribution.
- Proposed one GitHub repo and a single Java service to make the frontend and backend easier to develop and deploy together.
- Proposed private group chat first, then moderated global chat. Added partial-route matching, public meeting points, and explicit acceptance for shared trips.
- Added structured reviews tied to mutually confirmed trips, a private report channel, and a moderation owner. No identity or safety guarantee is implied by a review count.
- Chose foreground, expiring location sharing and a last-known pin instead of retaining a route trail. Initial update intervals, expiry rules, and group caps are proposed pilot settings.
- Added weather freshness, checkpoint-based packing advice, and a fallback when forecasts are unavailable. Added user-controlled replan previews and explicit conflicts for locked bookings.
- Selected a free-tier demo deployment and documented AWS as an option. This PRD specifies services, setup, and acceptance criteria. It does not create repositories, provision cloud services, or claim that capacity has been measured.
