# ColdTrace Load Test

Load-test scripts for the backend's write path and its Redis-backed subscription fan-out.

| Script | Measures |
|--------|----------|
| `verify` | One-shot check that a `createReading` mutation reaches a `temperatureUpdates` subscriber (HTTP to backend to Redis PubSub to WebSocket). |
| `publisher` | `createReading` write throughput and latency. `CONCURRENT` workers send mutations back to back for `DURATION_SECONDS` and report successful writes per second plus average and p95 round-trip latency. |
| `subscriber` | Subscription fan-out. `NUM_SUBSCRIBERS` separate WebSocket clients each subscribe to `temperatureUpdates` and count the messages they receive. |

## How fan-out adds up

Every successful `createReading` is published once to the `TEMPERATURE_UPDATES` channel, and every unfiltered `temperatureUpdates` subscriber receives a copy. So:

```
messages delivered per second = writes per second × subscriber count
```

For example, 200 writes/sec with 50 subscribers is 10,000 messages delivered per second.

The subscriber divides by its own window (60 s by default), which is longer than the publisher's (30 s by default), so its `Messages/sec` line will read lower than that formula. Compare totals instead: when the subscriber window covers the whole publisher run, `Total messages` should equal the publisher's `Success` count times `NUM_SUBSCRIBERS`.

## Prerequisites

- Backend running with Redis (`pnpm docker:up` starts Postgres and Redis locally)
- Database seeded with at least one device (`pnpm db:setup`)
- Simulator stopped, so its readings don't add to the counts

## Running it

```bash
pnpm docker:up                          # Postgres + Redis
pnpm db:setup                           # Schema + seed data
pnpm --filter @coldtrace/backend dev    # Backend, in its own terminal

pnpm stress:verify                      # Sanity check the PubSub path first
```

Then run the load test in two terminals, starting the subscribers first:

```bash
# Terminal 1: 20 subscribers for 60 s (defaults)
pnpm stress:subscriber

# Terminal 2: 50 concurrent writers for 30 s (defaults)
pnpm stress:publisher
```

Override the defaults with environment variables, for example:

```bash
NUM_SUBSCRIBERS=50 DURATION_SECONDS=90 pnpm stress:subscriber
CONCURRENT=80 DURATION_SECONDS=60 pnpm stress:publisher
```

To test a remote backend, set `GRAPHQL_HTTP_URL=https://<host>/graphql`. The WebSocket URL is derived from it (`http` becomes `ws`, `https` becomes `wss`) unless `GRAPHQL_WS_URL` is set.

### WebSocket origin

The backend checks the `Origin` header on WebSocket connections, and Node's `ws` client doesn't send one by default, so these scripts send `Origin: https://coldtrace.app`. That origin is in the backend's built-in allowlist. If you set `ALLOWED_ORIGINS` on the backend, either include it or set `GRAPHQL_WS_ORIGIN` to an origin you do allow.

## Environment variables

| Variable | Default | Used by |
|----------|---------|---------|
| `GRAPHQL_HTTP_URL` | `http://localhost:4000/graphql` | all |
| `GRAPHQL_WS_URL` | derived from `GRAPHQL_HTTP_URL` | `verify`, `subscriber` |
| `GRAPHQL_WS_ORIGIN` | `https://coldtrace.app` | `verify`, `subscriber` |
| `DURATION_SECONDS` | 30 (publisher), 60 (subscriber) | `publisher`, `subscriber` |
| `CONCURRENT` | 50 | `publisher` |
| `NUM_SUBSCRIBERS` | 20 | `subscriber` |

## Reading the output

- **Throughput** (publisher): successful `createReading` mutations divided by `DURATION_SECONDS`. Each one covers the device lookup, the reading insert, the device battery update, and the Redis publish. The generated readings stay between 2 and 8 °C with battery between 50 and 100%, so against the seeded devices (all 2 to 8 °C) no alerts are created during a run.
- **Latency avg / p95** (publisher): client-side round trip per successful mutation, so it includes network time. Local runs skip the network hop but share one machine between the load generator and the backend, so they aren't directly comparable to a remote run.
- **Messages/sec** (subscriber): total messages received across all clients divided by the subscriber's window.
- **Avg per client** (subscriber): should be close to the publisher's `Success` count if every client received every message.
