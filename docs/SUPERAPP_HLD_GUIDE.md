# High-Level Design (HLD) Guide: Real-World Super-App (`Zomato / Uber Scale`)

**Template ID:** `tmpl-superapp-delivery`  
**Category:** Full Showcase (20 Nodes • 20 Weighted Edges • 18 Distinct Component Types)  
**Traffic Profile:** Periodic Burst (`2,500 req/s` baseline → `7,200 req/s` peak bursts every `25s` for `10s`, total `60s` @ `0.1s` step)

---

## 1. Big Picture (Non-Technical vs Technical View)

### Non-Technical Samajh (Real-World Restaurant Analogy)
Soch le ek bahut bada food-delivery & ride app (jaise **Zomato / Swiggy / Uber**), jahan lunch/dinner time (`1 PM` ya `8 PM`) par ekdum se hazaaron users ek saath app kholte hain:

- **Users (`Client`)** app kholte hain aur phone se request bhejte hain.
- **Address Book (`DNS`)** phone ko batata hai ki nearest server ka pata kya hai.
- **Photos Showcase (`CDN + S3`)** restaurant ke menu photos aur bills direct nazdeeki stall se dikha deta hai, taaki main kitchen par load na aaye.
- **Main Gatekeeper (`API Gateway` + `Rate Limiter` + `Auth Service`)** check karta hai ki user genuine hai, login valid hai, aur ek saath bheed andar ghus kar system tod na de.
- **Traffic Police (`Load Balancer`)** andar aane wale logon ko alag-alag counters (**Catalog Search**, **Order Checkout**, **Live ETA**) par baant deta hai.
- **Fast Memory Counter (`Redis`)** aur **Smart Search (`Elasticsearch`)** turant menu dikha dete hain bina main register (`PostgreSQL`) ko baar-baar disturb kiye.
- **Payment Guard (`Circuit Breaker`)** aur **Bank Counter (`Stripe / UPI`)** paise katte hain; agar bank slow ho toh guard baki system ko bachata hai.
- **Parcel Belt (`Kafka` → `Workers` → `Notifications`)** order confirm hone ke baad background me delivery partner assign karta hai aur user ko SMS/Push bhejta hai.
- **Live Tracker (`Lambda` → `MongoDB`)** har second rider ki GPS location save karke live ETA calculate karta hai.

### Technical HLD Architecture Flow

```text
                                 [30%] ──▶ Media Edge CDN (cdn-1) ──(22% miss)──▶ Menu & Receipt S3 (s3-1)
                                │
Mobile & Web Users ──▶ Route 53 DNS (dns-1)
   (client-1)                   │
                                 [70%] ──▶ API Gateway (gw-1) ──▶ Token Bucket (rl-1) ──▶ Auth/JWT (auth-1) ──▶ Core LB (lb-1)
                                                                                                                      │
        ┌───────────────────────────────────────────────────┬─────────────────────────────────────────────────────────┴──────────────────────────┐
     [45%]                                               [35%]                                                                                [20%]
        ▼                                                   ▼                                                                                    ▼
Catalog & Search API (svc-catalog)                 Order & Checkout API (svc-order)                                                     Live ETA & Surge (lambda-1)
   ├──[70%]──▶ Menu & Geo Redis (redis-1)             ├──[40%]──────────────────────────────────────────┐                                        │
   │              └──(15% miss)───────────────────────┼─────────────────────────────────────────────────▼                                        ▼
   └──[30%]──▶ Geo Search Cluster (es-1)              ├──[30%]──▶ Payment Breaker (cb-1) ──▶ Stripe / UPI (ext-1)                       GPS Telemetry Store (mongo-1)
                                                      └──[30%]──▶ Order Events Kafka (kafka-1) ──▶ Dispatch Workers (worker-1) ──▶ Push & SMS (notif-1)
```

---

## 2. Complete End-to-End Request Lifecycles

1. **Static Media Flow (30% of total traffic):**
   `Mobile & Web Users` → `DNS` → `Media Edge CDN` (serves **78%** from edge cache in ~`1.8ms`, forwards **22%** misses) → `Menu & Receipt S3` (`Object Storage`).
2. **Browsing & Restaurant Search Flow (70% × 45% = 31.5% of total traffic):**
   `Users` → `DNS` → `API Gateway` → `Rate Limiter` → `Auth Service` → `Load Balancer` → `Catalog & Search API` → splits **70%** to `Redis` (85% hit; only 15% misses hit `PostgreSQL`) and **30%** to `Elasticsearch`.
3. **Order Placement & Payment Flow (70% × 35% = 24.5% of total traffic):**
   `Load Balancer` → `Order & Checkout API` → splits **40%** to `PostgreSQL` (order write), **30%** to `Circuit Breaker` → `Stripe / UPI External API`, and **30%** asynchronously to `Kafka` → `Dispatch Workers` → `Push & SMS Notifications`.
4. **Live Rider GPS & Surge Pricing Flow (70% × 20% = 14% of total traffic):**
   `Load Balancer` → `Live ETA & Surge Lambda` (serverless auto-scaling with cold-start behavior during sudden spikes) → `MongoDB Atlas` (`GPS Telemetry Store`).

---

## 3. Node-by-Node Deep Dive (Every Single Component)

### Layer 1: Traffic, DNS & Static Media Edge

#### 1. `client-1` — **Mobile & Web Users** (`client`)
- **Non-Technical:** Yeh real customers hain jo apne mobile app ya browser se Zomato/Uber use kar rahe hain. Lunch/dinner ke peak time pe traffic achanak jump hota hai.
- **Technical:** Ingress traffic generator (`ClientSimulator`) producing a **burst pattern**: `2,500 req/s` baseline with `7,200 req/s` bursts lasting `10s` every `25s` over `60s` (`dt = 0.1s`, `601` snapshots).
- **Kisse Leta Hai (Input):** Entry point (traffic khud generate karta hai).
- **Aage Kya Deta Hai (Output):** `100%` traffic → `dns-1` (`Route 53 DNS`) via edge `e-c-dns`.
- **Konsa Problem Solve Karta Hai:** Real-world variable load (normal vs rush-hour spike) ko simulate karta hai taaki system ki breaking point check ho sake.

#### 2. `dns-1` — **Route 53 DNS** (`dns`)
- **Non-Technical:** Phone ke liye internet ka contact directory — domain name (`api.zomato.com`) ko actual server IP address me translate karta hai aur static vs API rasta alag karta hai.
- **Technical:** Global DNS resolver (`DNSSimulator`), `lookupLatency: 2.0 ms`, `capacity: 120,000 req/s`, `failureRate: 0.0001`.
- **Kisse Leta Hai (Input):** `client-1` (`100%` of traffic).
- **Aage Kya Deta Hai (Output):**
  - `30%` → `cdn-1` (`Media Edge CDN`, edge `e-dns-cdn`) for restaurant photos, banners, static receipts.
  - `70%` → `gw-1` (`API Gateway`, edge `e-dns-gw`) for dynamic app APIs.
- **Konsa Problem Solve Karta Hai:** Static media ko main backend API se shuru me hi alag kar deta hai aur geo-routing ke through lowest-latency region tak bhejta hai.

#### 3. `cdn-1` — **Media Edge CDN** (`cdn`)
- **Non-Technical:** Har shehar me chhota photo-store room (CloudFront). Restaurant ki photos aur menus user ke paas wale city server se turant mil jati hain.
- **Technical:** Edge caching (`CDNSimulator`), `cacheHitRate: 0.78` (78% hits), `edgeLocations: 65`, `latency: 1.8 ms`. Capacity scales with PoPs (`65 × 5,000 = 325,000 req/s`).
- **Kisse Leta Hai (Input):** `dns-1` (`30%` of total traffic).
- **Aage Kya Deta Hai (Output):** Sirf **22% cache misses** (`throughput × (1 - 0.78)`) → `s3-1` (`Menu & Receipt S3`, edge `e-cdn-s3`).
- **Konsa Problem Solve Karta Hai:** Agar CDN na ho toh har food image request origin S3/server tak jayegi — bandwidth cost aur latency dono explode ho jayenge.

#### 4. `s3-1` — **Menu & Receipt S3** (`object-storage`)
- **Non-Technical:** Company ka massive digital godown jahan saari dish photos, restaurant videos, aur PDF invoices store hoti hain.
- **Technical:** Blob/Object storage (`ObjectStorageSimulator`), `readCapacity: 8,000 req/s`, `writeCapacity: 3,000 req/s`, `latency: 20.0 ms`, `failureRate: 0.0005`.
- **Kisse Leta Hai (Input):** `cdn-1` (only the `22%` CDN cache misses).
- **Aage Kya Deta Hai (Output):** Terminal sink (stored files wapas CDN/user ko serve karta hai).
- **Konsa Problem Solve Karta Hai:** Heavy binary files (images/PDFs) ko SQL/NoSQL database me rakhne se bachata hai — cheap, durable, high-IOPS storage deta hai.

---

### Layer 2: Security, Throttling & Traffic Distribution

#### 5. `gw-1` — **API Gateway** (`api-gateway`)
- **Non-Technical:** Building ka main reception desk — har API request ko receive karta hai, basic security/logging check karta hai, aur aage bhejta hai.
- **Technical:** Throttled ingress proxy (`GatewaySimulator`), `rateLimitPerSecond: 15,000 req/s`, `baseLatency: 2.0 ms` + `authEnabled (+1.0 ms)` + `loggingEnabled (+0.5 ms)` = `3.5 ms` total base overhead.
- **Kisse Leta Hai (Input):** `dns-1` (`70%` dynamic traffic).
- **Aage Kya Deta Hai (Output):** `100%` accepted traffic → `rl-1` (`Token Bucket Limiter`, edge `e-gw-rl`).
- **Konsa Problem Solve Karta Hai:** Single entry point deta hai request routing, access logging, TLS termination, aur gross overload protection ke liye.

#### 6. `rl-1` — **Token Bucket Limiter** (`rate-limiter`)
- **Non-Technical:** Gate par laga bouncer jo bolta hai: *"Normal speed pe sab aao, achanak bheed aayi toh thoda burst allow karunga, par limit cross hui toh extra logon ko yahin rok dunga."*
- **Technical:** Stateful **Token Bucket** (`RateLimiterSimulator`), `rateLimitPerSecond: 4,800 req/s`, `burstCapacity: 1,800` extra tokens, `baseLatency: 1.0 ms`. Jab `70%` of `7,200 req/s` (`~5,040 req/s`) aati hai, excess `~240 req/s` burst bucket se absorb hoti hai (`1,800` tokens/`~7.5s` tak, uske baad surplus drop hota hai).
- **Kisse Leta Hai (Input):** `gw-1` (`API Gateway`).
- **Aage Kya Deta Hai (Output):** Throttled/smoothed traffic → `auth-1` (`Auth / JWT Service`, edge `e-rl-auth`).
- **Konsa Problem Solve Karta Hai:** DDoS attacks, bot scraping, aur sudden traffic storms ko backend services crash karne se pehle hi edge par control karta hai.

#### 7. `auth-1` — **Auth / JWT Service** (`auth-service`)
- **Non-Technical:** Security guard jo har user ka ID card (login token) check karta hai ki request kisi valid logged-in customer ki hai ya fake.
- **Technical:** Identity verification service (`AuthServiceSimulator`), `tokenCapacity: 8,000 req/s`, `keyCacheHitRate: 0.92` (JWKS key cache), `baseLatency: 6.0 ms`.
- **Kisse Leta Hai (Input):** `rl-1` (`Token Bucket Limiter`).
- **Aage Kya Deta Hai (Output):** Verified requests → `lb-1` (`Core Load Balancer`, edge `e-auth-lb`).
- **Konsa Problem Solve Karta Hai:** Authentication logic ko har microservice me duplicate karne ke bajaye centralized, fast, cached JWT validation karta hai.

#### 8. `lb-1` — **Core Load Balancer** (`load-balancer`)
- **Non-Technical:** Smart traffic manager jo aane wali requests ko sahi department (Catalog, Order, ya Live ETA) par unke load ke hisab se baant deta hai.
- **Technical:** Flow distributor (`LoadBalancerSimulator`), `algorithm: least-connections`, `maxConnections: 30,000`, `0.5 ms` routing latency.
- **Kisse Leta Hai (Input):** `auth-1` (`Auth / JWT Service`).
- **Aage Kya Deta Hai (Output):** Weighted split across 3 core services:
  - `45%` → `svc-catalog` (`Catalog & Search API`, edge `e-lb-cat`) — *browsing sabse zyada hoti hai*
  - `35%` → `svc-order` (`Order & Checkout API`, edge `e-lb-ord`) — *cart & order placement*
  - `20%` → `lambda-1` (`Live ETA & Surge`, edge `e-lb-lam`) — *rider location & surge pricing*
- **Konsa Problem Solve Karta Hai:** Single server overload (Single Point of Failure) rokta hai aur traffic ko domain services aur replicas me balance karta hai.

---

### Layer 3: Domain Compute Services & Caching / Search

#### 9. `svc-catalog` — **Catalog & Search API** (`microservice`)
- **Non-Technical:** Woh team jo users ko restaurants ki list, dishes, prices, aur filters dikhati hai.
- **Technical:** M/M/c multi-replica service (`ServiceSimulator`), `instances: 3`, `requestsPerSecCapacity: 1,200 req/s` per replica (`3,600 req/s` total), `avgProcessingTime: 16 ms`, `failureRate: 0.001`.
- **Kisse Leta Hai (Input):** `lb-1` (`45%` of authenticated API traffic).
- **Aage Kya Deta Hai (Output):**
  - `70%` → `redis-1` (`Menu & Geo Redis`, edge `e-cat-red`) for hot restaurant menus & cached listings.
  - `30%` → `es-1` (`Geo Search Cluster`, edge `e-cat-es`) for complex text/geo search queries.
- **Konsa Problem Solve Karta Hai:** Heavy read traffic (menu browsing) ko order-processing service se isolate karta hai taaki browsing traffic orders ko slow na kare.

#### 10. `redis-1` — **Menu & Geo Redis** (`redis`)
- **Non-Technical:** Counter ke upar rakhi quick-access memory slip — top restaurants aur menus RAM me rakhta hai taaki millisecond me jawab mile.
- **Technical:** Bounded in-memory cache (`CacheSimulator`), `hitRate: 0.85` (85% cache hit), `readCapacity: 50,000 ops/s`, `writeCapacity: 20,000 ops/s`, `latency: 1.0 ms`, `memory: 8,192 MB`.
- **Kisse Leta Hai (Input):** `svc-catalog` (`70%` of catalog lookups).
- **Aage Kya Deta Hai (Output):** Sirf **15% cache misses** (`throughput × (1 - 0.85)`) → `db-1` (`Orders & Catalog DB`, edge `e-red-db`).
- **Konsa Problem Solve Karta Hai:** Database ko `85%` repeated read queries se bachata hai aur catalog response time ko `< 5ms` level par rakhta hai.

#### 11. `es-1` — **Geo Search Cluster** (`elasticsearch`)
- **Non-Technical:** Smart search engine jo spelling mistakes (*"biriyani"* → *"Biryani"*), filters (*"pure veg under 30 mins"*), aur GPS radius search turant solve karta hai.
- **Technical:** Sharded search cluster (`SearchClusterSimulator`), `shards: 5`, `queryThroughput: 500 req/s` per shard (`2,500 req/s` total using M/M/c Erlang-C), `indexLatency: 14.0 ms`.
- **Kisse Leta Hai (Input):** `svc-catalog` (`30%` search/filter queries).
- **Aage Kya Deta Hai (Output):** Terminal search store (ranked restaurant/dish results wapas Catalog API ko deta hai).
- **Konsa Problem Solve Karta Hai:** Relational DB (`PostgreSQL`) par slow `LIKE '%query%'` full-text aur geo-distance queries ka load khatam karta hai.

#### 12. `svc-order` — **Order & Checkout API** (`microservice`)
- **Non-Technical:** Main billing & order desk — cart validate karta hai, order DB me likhta hai, payment process karta hai, aur kitchen/rider dispatch trigger karta hai. *(Default config me yahi deliberate bottleneck hai!)*
- **Technical:** M/M/c multi-replica service (`ServiceSimulator`), `instances: 2`, `requestsPerSecCapacity: 900 req/s` per replica (**`1,800 req/s` total**), `avgProcessingTime: 24 ms`, `failureRate: 0.001`.
- **Kisse Leta Hai (Input):** `lb-1` (`35%` of authenticated API traffic).
- **Aage Kya Deta Hai (Output):**
  - `40%` → `db-1` (`Orders & Catalog DB`, edge `e-ord-db`) — transactional order record.
  - `30%` → `cb-1` (`Payment Breaker`, edge `e-ord-cb`) — payment authorization.
  - `30%` → `kafka-1` (`Order Events Kafka`, edge `e-ord-kaf`) — async post-order events.
- **Konsa Problem Solve Karta Hai:** Critical transactional workflows (order + payment) ko isolate karke orchestrate karta hai. *(Burst ke time `~1,700–2,000+ req/s` aane par yeh `1,800 req/s` limit cross karke queue buildup dikhata hai!)*

---

### Layer 4: Databases, Resilience & External Payments

#### 13. `db-1` — **Orders & Catalog DB** (`postgresql`)
- **Non-Technical:** Company ka pakka hisaab-kitab register (ACID Relational DB) jahan har order, payment status, aur restaurant record permanently save hota hai.
- **Technical:** Harmonic Read/Write M/M/c DB Pool (`DatabaseSimulator`), `readCapacity: 6,000 req/s`, `writeCapacity: 2,200 req/s`, `baseLatency: 7.0 ms`, `connectionLimit: 120`, `replication: 2` (2 read replicas scaling read throughput).
- **Kisse Leta Hai (Input):**
  - `redis-1` (`15%` catalog cache misses)
  - `svc-order` (`40%` order reads/writes)
- **Aage Kya Deta Hai (Output):** Terminal transactional storage.
- **Konsa Problem Solve Karta Hai:** Strict ACID consistency ensure karta hai (no duplicate orders, zero lost transactions) jabki Redis + Replicas read pressure absorb karte hain.

#### 14. `cb-1` — **Payment Breaker** (`circuit-breaker`)
- **Non-Technical:** Electric MCB fuse ki tarah kaam karta hai — agar bank/UPI server hang ya fail hone lage toh turant connection trip karke main order service ko hang hone se bachata hai.
- **Technical:** Stateful resilience switch (`CircuitBreakerSimulator`), `maxThroughput: 2,500 req/s`, `failureThreshold: 0.35` (35% overload trips circuit Open), `recoveryTimeout: 10s`, `baseLatency: 0.5 ms`.
- **Kisse Leta Hai (Input):** `svc-order` (`30%` payment calls).
- **Aage Kya Deta Hai (Output):** Protected calls → `ext-1` (`Stripe / UPI Gateway`, edge `e-cb-ext`).
- **Konsa Problem Solve Karta Hai:** **Cascading failure** rokta hai — external payment API slow hone par `Order API` ke threads block hokar poora app down nahi hota.

#### 15. `ext-1` — **Stripe / UPI Gateway** (`external-api`)
- **Non-Technical:** Third-party bank / UPI / card payment provider jo hamare control me nahi hai (natural latency zyada hoti hai aur kabhi-kabhi 1–2% errors aate hain).
- **Technical:** Rate-constrained external dependency (`ExternalAPISimulator`), `capacity: 1,800 req/s`, `latency: 95.0 ms`, `errorRate: 0.015` (1.5% intrinsic provider error).
- **Kisse Leta Hai (Input):** `cb-1` (`Payment Breaker`).
- **Aage Kya Deta Hai (Output):** Terminal external gateway (payment success/failure response).
- **Konsa Problem Solve Karta Hai:** Real-world third-party API slowness (`95ms`) aur random failures ko model karta hai taaki aap Circuit Breaker aur timeouts test kar sakein.

---

### Layer 5: Asynchronous Event Pipeline & Serverless Real-Time Tracking

#### 16. `kafka-1` — **Order Events Kafka** (`kafka`)
- **Non-Technical:** Ek high-speed conveyor belt / inbox jahan order confirm hote hi message daal diya jata hai taaki user ko turant "Order Confirmed!" screen dikh jaye aur baaki kaam background me chalta rahe.
- **Technical:** Bounded distributed log (`QueueSimulator`), `consumerRate: 4,500 msg/s`, `queueCapacity: 80,000 messages`, `processingLatency: 2.5 ms`.
- **Kisse Leta Hai (Input):** `svc-order` (`30%` async order events).
- **Aage Kya Deta Hai (Output):** Buffered event stream → `worker-1` (`Dispatch Workers`, edge `e-kaf-wrk`).
- **Konsa Problem Solve Karta Hai:** Producer (`Order API`) aur slow consumers (rider dispatch, SMS/email) ko **decouple** karta hai — burst spikes buffer ho jati hain bina request drop kiye.

#### 17. `worker-1` — **Dispatch Workers** (`worker`)
- **Non-Technical:** Back-office staff jo Kafka belt se naye orders uthate hain, nearest delivery rider assign karte hain, aur notification bhejte hain.
- **Technical:** Async M/M/c worker pool (`ServiceSimulator`), `instances: 3`, `requestsPerSecCapacity: 900 tasks/s` per worker (`2,700 tasks/s` total), `avgProcessingTime: 28 ms`.
- **Kisse Leta Hai (Input):** `kafka-1` (`Order Events Kafka`).
- **Aage Kya Deta Hai (Output):** Alert triggers → `notif-1` (`Push & SMS Alerts`, edge `e-wrk-not`).
- **Konsa Problem Solve Karta Hai:** Heavy background jobs (rider matching, invoice PDF generation) ko user-facing checkout API se alag thread/process pool me chalata hai.

#### 18. `notif-1` — **Push & SMS Alerts** (`notification`)
- **Non-Technical:** Messaging desk jo customer ko *"Order Accepted"* / *"Rider Arriving"* push notification aur SMS bhejta hai.
- **Technical:** Bounded async dispatch buffer (`NotificationServiceSimulator`), `deliveryThroughput: 3,000 msg/s`, `providerLatency: 25.0 ms`, `maxBuffer: 30,000`.
- **Kisse Leta Hai (Input):** `worker-1` (`Dispatch Workers`).
- **Aage Kya Deta Hai (Output):** Terminal notification sink (FCM/APNs/SMS delivery).
- **Konsa Problem Solve Karta Hai:** External SMS/push providers ki rate limits handle karta hai without blocking core checkout.

#### 19. `lambda-1` — **Live ETA & Surge** (`lambda`)
- **Non-Technical:** On-demand smart calculator — jab traffic kam ho toh 0 kharcha, aur rush hour aate hi automatically scale hoke live traffic ETA aur surge pricing calculate karta hai.
- **Technical:** Serverless compute (`ServerlessSimulator`), `concurrencyLimit: 500`, `memory: 512 MB`, `avgProcessingTime: 38.0 ms`, `coldStartLatency: 180.0 ms` (applies cold-start fraction when arrivals surge).
- **Kisse Leta Hai (Input):** `lb-1` (`20%` of authenticated API traffic).
- **Aage Kya Deta Hai (Output):** Location & telemetry writes → `mongo-1` (`GPS Telemetry Store`, edge `e-lam-mon`).
- **Konsa Problem Solve Karta Hai:** Spiky, event-driven workloads ko bina idle EC2 servers pay kiye auto-scale karta hai (aur cold-start latency trade-off demonstrate karta hai).

#### 20. `mongo-1` — **GPS Telemetry Store** (`mongodb`)
- **Non-Technical:** Flexible high-speed logbook jahan har 5 second me lakhon riders ke GPS coordinates (JSON format) save hote hain.
- **Technical:** Document DB (`DatabaseSimulator`), `readCapacity: 10,000 ops/s`, `writeCapacity: 5,000 ops/s`, `baseLatency: 5.0 ms`, `connectionLimit: 200`, `replication: 2`.
- **Kisse Leta Hai (Input):** `lambda-1` (`Live ETA & Surge`).
- **Aage Kya Deta Hai (Output):** Terminal telemetry database.
- **Konsa Problem Solve Karta Hai:** High-write, schema-flexible geospatial/JSON telemetry data handle karta hai jisse main PostgreSQL (`Orders DB`) pollute aur slow nahi hota.

---

## 4. Observed Baseline Simulation & Live Demo Story (Viva / Presentation)

Jab aap is template ko bina kisi edit ke **Run Simulation** par chalate ho (`60s` Burst, `seed = 42`, `0.1s` timeStep), exact observed results:

| Metric | Observed Baseline Value | Meaning |
|---|---|---|
| **Total Requests** | `291,935` (`601` snapshots) | 60s burst traffic across 20 nodes |
| **Avg / Peak Throughput** | `4,857.5 req/s` / `7,590.32 req/s` | Healthy baseline (`2.5k`) + burst peaks (`7.2k`) |
| **P50 Latency** | `165.34 ms` | Normal non-burst half of requests stay fast |
| **P95 / P99 Latency** | `5,267.76 ms` / `5,777.82 ms` | Burst saturation causes sharp tail-latency spike |
| **Overall Error Rate** | `0.46%` | Minor burst drops when Rate Limiter burst tokens exhaust |
| **Detected Bottleneck** | **Order & Checkout API** (`High`, max queue `2,418.8` reqs) | `2` replicas (`1,800 req/s`) saturate during bursts |

### Multi-Cloud Monthly Cost Estimate (19 Billable Components)
- **AWS:** `$2,443.87 / mo` (`$29,326.44 / yr`)
- **GCP:** `$2,513.30 / mo` (`$30,159.60 / yr`)
- **Azure:** `$2,569.45 / mo` (`$30,833.40 / yr`)

### Live Optimization Demo (How to Fix the Bottleneck in Front of Judges)
1. Click **`Order & Checkout API`** (`svc-order`) on the canvas.
2. In the right **Inspector**, change **Replicas / Instances** from `2` → `3` (total capacity `1,800` → `2,700 req/s`) and click **Save Specs**.
3. Click **Run Simulation** again (same `burst` config).
4. Open **History → Compare** and select Run 1 vs Run 2 to show how adding 1 replica eliminates the `2,418`-request queue backlog and drops P95 latency dramatically, while increasing monthly cost by only `~$35–$70/mo`!
