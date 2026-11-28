# ColdTrace Simulator

A Node.js process that stands in for the IoT temperature sensors. It loads the devices from the backend over GraphQL and sends a `createReading` mutation for each online device on a fixed interval.

## What it does

- Loads devices with `getDevices` at startup (3 attempts before giving up).
- Every `SIM_INTERVAL_MINUTES` (default 10), sends one reading per online device. Temperatures vary by up to ±1.5 °C around 5 °C, with a 0.1% chance per reading of an excursion outside the device's range. Battery drops 0.5% per reading.
- Devices whose name contains "mobile", "transport", "vehicle", "truck", or "unit" also report a changing location, so they move on the map.
- Every `SIM_REFETCH_MINUTES` (default 5), refetches device status, so changes made from the dashboard (device offline, power outage, return to normal) are picked up in both directions.
- Makes up to 3 attempts per reading, with exponential backoff between them.
- Stops cleanly on SIGINT or SIGTERM and prints run statistics.

Demo scenarios such as excursions, low battery, and outages are not driven from the simulator. They are backend mutations, triggered from the **Simulator Controls** panel on the dashboard. See the [main README](../../README.md#simulator-controls).

## Running

From the repo root:

```bash
pnpm simulator:demo       # Run the simulator
pnpm simulator:dev        # Run with file watching
pnpm simulator:start      # Run the compiled build (build first)
pnpm simulator:validate   # Check env, imports, and scripts (no backend needed)
pnpm simulator:test       # Smoke test: needs Postgres and the backend running
```

`pnpm dev` at the repo root also starts the simulator.

## Configuration

Set these in `apps/simulator/.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `GRAPHQL_ENDPOINT` | `http://localhost:4000/graphql` | Backend GraphQL URL |
| `SIM_INTERVAL_MINUTES` | `10` | Minutes between rounds of readings |
| `SIM_REFETCH_MINUTES` | `5` | Minutes between device status refetches (`0` disables) |
| `SIM_RUN_ONCE` | `false` | `true` sends one round of readings and exits |

`simulator:validate` and `simulator:test` also import the database package, which reads `DATABASE_URL` from `packages/database/.env`.
