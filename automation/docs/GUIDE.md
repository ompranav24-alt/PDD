# PCOSense Android Appium E2E Automation & Reporting Guide

## 1. Framework Folder Structure

```text
automation/
├── config/          # FrameworkConfig (settings.py) and pytest.ini
├── data/            # 500-case data-driven catalog (test_catalog.py, test_cases.json)
├── docs/            # Local, CI/CD, Troubleshooting, and Repo Configuration guides
├── drivers/         # Appium UiAutomator2 driver factory and health probe
├── listeners/       # ResultTracker collecting screenshots, logcat, stack traces
├── logs/            # Structured logger & adb logcat capture utilities
├── pages/           # Page Object Model (Login, Signup, TabBar, Home, Analyze, Report, Chat, Wellness, Profile)
├── reports/         # Excel (7-sheet), HTML (execution-report/dashboard/trends), Markdown generators
├── resources/       # Sample clinical payloads
├── runners/         # run_e2e.py (execution + gating) & prepare_pages.py (GitHub Pages history)
├── screenshots/     # Runtime screenshot folder
├── tests/           # Pytest suite (conftest.py, executor.py, test_e2e_suite.py)
└── utils/           # Retry decorator, screenshot helpers, history persistence
```

---

## 2. Local Execution Guide

### Prerequisites
- **Java JDK 17** (`JAVA_HOME` configured)
- **Android SDK** (`ANDROID_HOME` configured, platform-tools `adb`, Android 14 / API 34 emulator image)
- **Node.js 20+** and **Appium 2.x** (`npm install -g appium && appium driver install uiautomator2`)
- **Python 3.11+**

### Steps
1. **Install Python dependencies** (from repository root):
   ```bash
   python -m venv .venv
   # Windows: .venv\Scripts\activate
   # Linux/macOS: source .venv/bin/activate
   pip install -r PCOSenseAI-Backend/requirements.txt -r automation/requirements.txt
   ```
2. **Start the FastAPI backend**:
   ```bash
   cd PCOSenseAI-Backend
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
3. **Build the standalone Android APK** (with JS bundle embedded and cleartext localhost API enabled):
   ```bash
   cd PCOSenseAI
   npm install --legacy-peer-deps
   EXPO_PUBLIC_API_URL=http://10.0.2.2:8000 npx expo prebuild --platform android --non-interactive
   cd android
   ./gradlew assembleRelease
   ```
4. **Start Android Emulator & Appium Server**:
   ```bash
   emulator -avd Pixel_6_API_34 -no-snapshot-load &
   adb wait-for-device
   adb reverse tcp:8000 tcp:8000
   adb install -r PCOSenseAI/android/app/build/outputs/apk/release/app-release.apk
   appium --address 127.0.0.1 --port 4723 --relaxed-security &
   ```
5. **Run the 500-case Appium E2E suite & generate reports**:
   ```bash
   python -m automation.runners.run_e2e --reruns 1 --min-pass-pct 95.0
   ```
   *(For multi-device parallel execution across N attached emulators/devices, pass `--workers N`.)*
6. **Dry-run report & catalog verification** (without emulator):
   ```bash
   python -m automation.runners.run_e2e --dry-run
   ```

---

## 3. CI/CD Execution Guide

Two coordinated GitHub Actions workflows automate the entire lifecycle:

1. **[`.github/workflows/android-e2e.yml`](../../.github/workflows/android-e2e.yml)**
   - **Triggers:** `push` to `main`, `pull_request` to `main`, `workflow_dispatch`, and nightly `schedule` (`0 2 * * *`).
   - **Pipeline:** Sets up Java 17, Node 20, Python 3.11, Android SDK -> builds standalone `app-release.apk` from `PCOSenseAI` with `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000` -> launches `PCOSenseAI-Backend` -> enables `/dev/kvm` -> installs Appium + UiAutomator2 -> boots API 34 `x86_64` Pixel 6 emulator -> installs APK -> executes `run_e2e.py` -> uploads `Test Results/` artifact (30-day retention, `if: always()`) -> writes Markdown summary to `$GITHUB_STEP_SUMMARY`.
   - **Gate:** Fails if infrastructure fails or if `pass_percentage < 95.0%`.
2. **[`.github/workflows/deploy-reports.yml`](../../.github/workflows/deploy-reports.yml)**
   - **Triggers:** Automatically after `Android E2E Automation & Reporting` finishes (`workflow_run`), or manually via `workflow_dispatch`.
   - **Pipeline:** Downloads `android-e2e-test-results` -> updates `gh-pages` branch preserving `reports/history/build-NNN/` and refreshing `reports/latest/` + `history.json` + `trends.html` + `index.html`.

---

## 4. Repository Configuration Guide (GitHub Pages & Actions)

1. Open **Settings -> Actions -> General** on `https://github.com/ompranav24-alt/PDD`:
   - Ensure **Workflow permissions** allow **Read and write permissions** (required for `deploy-reports.yml` to push to `gh-pages`).
2. After the first run of `Deploy E2E Reports to GitHub Pages` creates the `gh-pages` branch, open **Settings -> Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `gh-pages` / `/ (root)` -> **Save**
3. **Live Report URLs** once GitHub Pages deploys:
   - Latest Report: `https://ompranav24-alt.github.io/PDD/reports/latest/execution-report.html`
   - Dashboard: `https://ompranav24-alt.github.io/PDD/reports/latest/dashboard.html`
   - Historical Trends: `https://ompranav24-alt.github.io/PDD/reports/latest/trends.html`

---

## 5. Troubleshooting Guide

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| `Permission denied` on `/dev/kvm` in Linux CI | Runner user lacks KVM device group permissions | Ensure the `Enable KVM Group Permissions` udev step runs before `reactivecircus/android-emulator-runner@v2`. |
| App cannot reach FastAPI backend inside emulator | `EXPO_PUBLIC_API_URL` points to LAN IP instead of emulator host loopback | Build APK with `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000` and run `adb reverse tcp:8000 tcp:8000`. |
| `uiautomator2` server install timeout | Slow cold boot or stale instrumentation | Increase `uiautomator2ServerInstallTimeout` in `appium_driver.py` and verify `sys.boot_completed == 1`. |
| Element not found on Login/Signup/Profile | Keyboard covering button below the fold | `BasePage.dismiss_keyboard()` + `scroll_down()` fallback already handled in Page Objects; check `Test Results/Screenshots/`. |
| GitHub Pages deploy fails with 403 | `GITHUB_TOKEN` lacks write permission | Enable **Read and write permissions** under **Settings -> Actions -> General**. |
