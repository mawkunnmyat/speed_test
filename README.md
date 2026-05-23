# ⚡ Speed Test — TWork Engagement API Load Testing

[![k6](https://img.shields.io/badge/k6-Grafana-FECC00?style=flat-square&logo=k6&logoColor=black)](https://k6.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![Node](https://img.shields.io/badge/runtime-k6%20%28Go%29-00ADD8?style=flat-square)](https://k6.io/docs/)

> 🚀 **Professional load & performance testing suite** for the [TWork WordPress REST API](https://mingalarbuy.com/wp-json/twork/v1) — simulating real user journeys across engagement feed, quiz interactions, and point history endpoints.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Prerequisites](#-prerequisites)
- [Quick Start](#-quick-start)
- [Configuration](#-configuration)
- [Test Scenarios](#-test-scenarios)
- [Thresholds & SLA](#-thresholds--sla)
- [Running Tests](#-running-tests)
- [Interpreting Results](#-interpreting-results)
- [Project Structure](#-project-structure)
- [Best Practices](#-best-practices)
- [Troubleshooting](#-troubleshooting)
- [Contributing](#-contributing)
- [Author](#-author)

---

## 🎯 Overview

This repository contains [**k6**](https://k6.io/) load test scripts designed to validate the performance and reliability of the **TWork Engagement API** under realistic traffic patterns.

The test simulates a typical mobile-app user session:

1. 📱 **App launch** — fetch the engagement feed
2. ✍️ **User interaction** — submit a quiz/poll answer
3. 📊 **History view** — retrieve point transaction history

Tests use **ramped virtual users (VUs)** to model warm-up, peak load, and cool-down phases — mirroring production traffic curves.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔄 **Realistic user flow** | Sequential read → write → read pattern with think-time (`sleep`) |
| 📈 **Staged load profile** | 20 → 100 → 0 VUs over ~2 minutes |
| 🎯 **SLA thresholds** | p(95) latency, error rate, and check pass rate gates |
| 🏷️ **Tagged requests** | Per-endpoint metrics via k6 `tags` |
| ⚙️ **Environment overrides** | `BASE_URL` and `USER_ID` via `-e` flags |
| 📝 **Custom summary** | Human-readable stdout report after each run |
| 🔒 **Safe defaults** | `.env.example` template; secrets excluded via `.gitignore` |

---

## 🏗 Architecture

```text
┌─────────────┐     HTTP/JSON      ┌──────────────────────────────┐
│   k6 VUs    │ ─────────────────► │  WordPress REST API (TWork)  │
│  (1–100)    │ ◄───────────────── │  /wp-json/twork/v1/*         │
└─────────────┘                    └──────────────────────────────┘
       │
       ▼
  Metrics: latency, throughput, error rate, check pass rate
```

**Load profile (stages):**

```text
VUs
100 │          ╭────────╮
 80 │         ╱          ╲
 60 │        ╱            ╲
 40 │       ╱              ╲
 20 │──────╯                ╲──────
  0 └──────────────────────────────► time
    0s   30s        1m30s       2m
    │ warm-up │  ramp-up  │ cool-down │
```

---

## 📦 Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| **k6** | ≥ 0.48 | [k6.io/docs/get-started/installation](https://k6.io/docs/get-started/installation/) |

<details>
<summary>🍎 macOS (Homebrew)</summary>

```bash
brew install k6
```

</details>

<details>
<summary>🐧 Linux (Debian/Ubuntu)</summary>

```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | \
  sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

</details>

<details>
<summary>🪟 Windows (Chocolatey)</summary>

```bash
choco install k6
```

</details>

Verify installation:

```bash
k6 version
```

---

## 🚀 Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/mawkunnmyat/speed_test.git
cd speed_test

# 2. Run the default load test
k6 run scripts/twork-load-test.js
```

Expected output includes live metrics and a custom summary block at the end.

---

## ⚙ Configuration

Environment variables are passed to k6 with the `-e` flag:

| Variable | Default | Description |
|----------|---------|-------------|
| `BASE_URL` | `https://mingalarbuy.com/wp-json/twork/v1` | TWork API base URL |
| `USER_ID` | `1` | WordPress user ID (must exist in DB) |

**Example — staging environment:**

```bash
k6 run \
  -e BASE_URL=https://staging.example.com/wp-json/twork/v1 \
  -e USER_ID=5 \
  scripts/twork-load-test.js
```

Copy `.env.example` to `.env` for local reference (k6 does not auto-load `.env`; use `-e` or a wrapper script).

> ⚠️ **Important:** `USER_ID` must map to a real user in the database. Engagement `item_id: 1` must also exist for interaction tests to pass.

---

## 🧪 Test Scenarios

### 1️⃣ Engagement Feed (Read)

| | |
|---|---|
| **Method** | `GET` |
| **Endpoint** | `/engagement/feed/{USER_ID}` |
| **Checks** | HTTP 200, response &lt; 1 s |
| **Think time** | 1 s |

Simulates app launch — loading the user's engagement feed.

---

### 2️⃣ Quiz / Poll Interaction (Write)

| | |
|---|---|
| **Method** | `POST` |
| **Endpoint** | `/engagement/interact` |
| **Body** | `{ "user_id", "item_id": 1, "answer": "0" }` |
| **Checks** | HTTP 200, response &lt; 2 s |
| **Think time** | 2 s |

Simulates a user submitting a quiz answer.

---

### 3️⃣ Point Transaction History (Read)

| | |
|---|---|
| **Method** | `GET` |
| **Endpoint** | `/points/transactions/{USER_ID}?per_page=10` |
| **Checks** | HTTP 200, response &lt; 1.5 s |
| **Think time** | 1 s |

Simulates viewing point history (heavier server-side calculation).

---

## 🎯 Thresholds & SLA

| Metric | Threshold | Meaning |
|--------|-----------|---------|
| `http_req_duration` | `p(95) < 2000ms` | 95th percentile under 2 seconds |
| `http_req_failed` | `rate < 0.01` | Error rate below 1% |
| `checks` | `rate > 0.95` | At least 95% of assertions pass |

If any threshold fails, k6 exits with a non-zero code — suitable for CI/CD gates.

---

## ▶ Running Tests

### Standard run

```bash
k6 run scripts/twork-load-test.js
```

### Shorter smoke test (override stages inline — optional)

```bash
k6 run --vus 5 --duration 30s scripts/twork-load-test.js
```

### Export results to JSON

```bash
k6 run --out json=results.json scripts/twork-load-test.js
```

### HTML report (k6 Cloud or third-party)

```bash
k6 run --out cloud scripts/twork-load-test.js
```

---

## 📊 Interpreting Results

After each run, a summary is printed:

```text
══════════════════════════════════════════
  TWork Load Test — Summary
══════════════════════════════════════════
  Total requests : 1240
  Failed requests: 0.00%
  p(95) duration : 842.15ms
  Check pass rate: 98.50%
══════════════════════════════════════════
```

| Metric | ✅ Good | ⚠️ Investigate |
|--------|---------|----------------|
| Failed requests | &lt; 1% | ≥ 1% — check API logs, DB, network |
| p(95) duration | &lt; 2 s | ≥ 2 s — profile slow endpoints |
| Check pass rate | &gt; 95% | &lt; 95% — verify test data (`USER_ID`, `item_id`) |

---

## 📁 Project Structure

```text
speed_test/
├── .env.example          # Environment variable template
├── .gitignore            # Ignores reports, secrets, OS files
├── README.md             # This file
└── scripts/
    └── twork-load-test.js   # Main k6 load test script
```

---

## 💡 Best Practices

1. **🧊 Always warm up** — staged ramp avoids cold-start false positives.
2. **📌 Use real test data** — invalid `USER_ID` or `item_id` skews results.
3. **🔁 Run off-peak first** — baseline before production-like load.
4. **🏷️ Tag requests** — enables per-endpoint analysis in Grafana/k6 Cloud.
5. **🚦 Gate releases with thresholds** — integrate `k6 run` in CI pipelines.
6. **📈 Compare runs** — store JSON output and track regressions over time.

---

## 🔧 Troubleshooting

| Problem | Likely cause | Fix |
|---------|--------------|-----|
| ❌ `feed: status is 200` fails | Invalid `USER_ID` | Use an existing user ID from the DB |
| ❌ `interact: status is 200` fails | Missing engagement item | Ensure `item_id: 1` exists |
| ⚠️ High p(95) latency | Server under-provisioned | Scale infra or optimize queries |
| ⚠️ `http_req_failed` spikes | Network / SSL / 5xx errors | Check server logs and uptime |
| 🐛 k6 not found | k6 not installed | Follow [Prerequisites](#-prerequisites) |

---

## 🤝 Contributing

1. 🍴 Fork the repository
2. 🌿 Create a feature branch (`git checkout -b feat/my-change`)
3. ✅ Run tests locally (`k6 run scripts/twork-load-test.js`)
4. 📝 Commit using [Conventional Commits](https://www.conventionalcommits.org/) with date prefix:
   - `feat: 24052026 - add new scenario`
   - `fix: 24052026 - correct threshold value`
   - `docs: 24052026 - update README`
5. 🔃 Open a Pull Request

---

## 👤 Author

**Maung Maung** — [mawkunnmyat](https://github.com/mawkunnmyat)

📧 [mapoeeiphyu2017.miitinternship@gmail.com](mailto:mapoeeiphyu2017.miitinternship@gmail.com)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

<p align="center">
  Made with ❤️ for reliable, measurable API performance
</p>
