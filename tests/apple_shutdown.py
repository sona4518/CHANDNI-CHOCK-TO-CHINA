"""Stop only the selected simulator and verify a delayed shutdown independently."""
import json
import subprocess
import sys
import time
from uuid import UUID


def shutdown(device, run=subprocess.run, sleep=time.sleep):
    device = str(UUID(device)).upper()
    # simctl can leave its client waiting after CoreSimulator accepted the stop.
    # Limit that wait and never shut down any other device on the runner.
    for attempt in range(2):
        try:
            result = run(["xcrun", "simctl", "shutdown", device], timeout=80)
            if result.returncode == 0:
                print("simctl completed shutdown")
                return
        except subprocess.TimeoutExpired:
            print("Checking simulator state after a slow shutdown", flush=True)
        for _ in range(3):
            try:
                status = run(["xcrun", "simctl", "list", "devices", "-j"],
                             capture_output=True, text=True, check=True, timeout=12)
                devices = json.loads(status.stdout)["devices"]
                state = next((d["state"] for group in devices.values() for d in group
                              if d["udid"].upper() == device), None)
                print("Selected simulator state", state, flush=True)
                if state == "Shutdown":
                    return
            except (subprocess.SubprocessError, ValueError, KeyError) as exc:
                print("Could not confirm shutdown", exc, flush=True)
            sleep(4)
    raise SystemExit("Selected simulator did not confirm shutdown")


if __name__ == "__main__":
    shutdown(sys.argv[1])
