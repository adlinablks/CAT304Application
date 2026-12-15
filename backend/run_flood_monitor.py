
import sys
import time
import subprocess

from pathlib import Path
from datetime import datetime


BASE_DIR = Path(__file__).resolve().parent

MONITOR_SCRIPT = BASE_DIR / "monitor_flood_risk.py"

CHECK_INTERVAL = 30 * 60  # 30 minutes


print("=== KWIFT AUTOMATIC FLOOD MONITOR ===")
print("Monitoring interval: 30 minutes")
print("Press Ctrl+C to stop monitoring.")

try:

    while True:

        print("\nChecking flood risk at:",
              datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
              flush=True)

        result = subprocess.run(
            [sys.executable, str(MONITOR_SCRIPT)]
        )

        if result.returncode != 0:
            print("Monitoring failed. Will retry next cycle.")

        print("\nNext check in 30 minutes.", flush=True)

        time.sleep(CHECK_INTERVAL)

except KeyboardInterrupt:

    print("\nAutomatic flood monitoring stopped.")
