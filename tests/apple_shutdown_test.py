import json
import subprocess
import unittest
from unittest.mock import Mock
from apple_shutdown import shutdown


class ShutdownTests(unittest.TestCase):
    device = "F3E967CA-501F-41E8-B140-55B5524FFC0E"

    def status(self, state):
        return Mock(stdout=json.dumps({"devices": {"iOS": [
            {"udid": "other", "state": "Shutdown"},
            {"udid": self.device, "state": state},
        ]}}))

    def test_fast(self):
        run = Mock(return_value=Mock(returncode=0))
        shutdown(self.device, run)
        run.assert_called_once_with(["xcrun", "simctl", "shutdown", self.device], timeout=80)

    def test_slow_exit(self):
        run = Mock(side_effect=[subprocess.TimeoutExpired("simctl", 80),
                                self.status("Shutting Down"), self.status("Shutdown")])
        shutdown(self.device, run, Mock())
        self.assertEqual(run.call_count, 3)

    def test_target_does_not_stop(self):
        run = Mock(side_effect=[Mock(returncode=1)] + [self.status("Booted")]*3
                               + [subprocess.TimeoutExpired("simctl", 80)] + [self.status("Booted")]*3)
        with self.assertRaises(SystemExit):
            shutdown(self.device, run, Mock())
        self.assertEqual(run.call_count, 8)

    def test_reject_wildcard(self):
        run = Mock()
        with self.assertRaises(ValueError):
            shutdown("all", run)
        run.assert_not_called()


if __name__ == "__main__":
    unittest.main()
