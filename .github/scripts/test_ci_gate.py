"""Unit tests for ci-gate.py. Run: python -m unittest discover -s .github/scripts"""
import importlib.util
import os
import unittest
from pathlib import Path
from unittest import mock

SCRIPT = Path(__file__).with_name("ci-gate.py")
ENV = {"GH_TOKEN": "test", "REPO": "owner/repo", "SHA": "0" * 40}


def load_gate():
    spec = importlib.util.spec_from_file_location("ci_gate", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    with mock.patch.dict(os.environ, ENV):
        spec.loader.exec_module(module)
    return module


def make_run(workflow_id, name, path, event, conclusion, status="completed"):
    return {
        "id": workflow_id,
        "workflow_id": workflow_id,
        "name": name,
        "path": path,
        "event": event,
        "status": status,
        "conclusion": conclusion,
        "run_number": 1,
        "run_attempt": 1,
    }


CI = make_run(1, "CI", ".github/workflows/ci.yml", "pull_request", "success")
COPILOT_PATH = "dynamic/agents/copilot-pull-request-reviewer"


class DynamicRunsTest(unittest.TestCase):
    def evaluate(self, *runs):
        gate = load_gate()

        def fake_api(path, method="GET", body=None):
            return {"jobs": []} if "/jobs" in path else {"workflow_runs": list(runs)}

        # Stub only the network call, so that evaluate() filters through newest_runs().
        with mock.patch.object(gate, "api", fake_api):
            return gate.evaluate()

    def test_failed_copilot_run_is_ignored(self):
        copilot = make_run(2, "Running Copilot Code Review", COPILOT_PATH, "dynamic", "failure")
        self.assertEqual(self.evaluate(copilot, CI), ("success", [], [], ["CI"]))

    def test_path_or_event_alone_is_enough(self):
        by_path = make_run(2, "by path", COPILOT_PATH, "pull_request", "failure")
        by_event = make_run(3, "by event", "other", "dynamic", None, status="in_progress")
        self.assertEqual(self.evaluate(by_path, by_event, CI), ("success", [], [], ["CI"]))

    def test_failed_ci_run_still_fails(self):
        self.assertEqual(self.evaluate({**CI, "conclusion": "failure"})[0], "failure")


if __name__ == "__main__":
    unittest.main()
