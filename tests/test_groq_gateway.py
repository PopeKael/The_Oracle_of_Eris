"""Mock-only checks for the Groq gateway; these tests never contact Groq."""
import json
import sys
import unittest
from io import BytesIO
from pathlib import Path
from urllib.error import HTTPError, URLError
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server


def payload():
    return {"mode": "external", "name": "Reader", "question": "What pattern should I notice?", "followup": "", "history": ["I am weighing a change."],
            "cards": [{"position": p, "name": f"Card {i}", "orientation": "upright", "keywords": "reflection", "meaning": "A prompt."}
                      for i, p in enumerate(("PAST", "PRESENT", "FUTURE"))]}


class FakeResponse:
    def __init__(self, value):
        self.data = json.dumps(value).encode()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self):
        return self.data


class GroqGatewayTests(unittest.TestCase):
    def test_configuration_is_server_side_and_status_exposes_only_presence(self):
        with patch.object(server, "CONFIG_FILE") as path:
            path.read_text.return_value = '{"api_key":"secret-never-return"}'
            self.assertEqual(server.read_config(), "secret-never-return")
        with patch.object(server, "read_config", return_value="configured"):
            status = {"external_configured": bool(server.read_config()), "provider": "Groq", "model": server.GROQ_MODEL}
        self.assertEqual(status, {"external_configured": True, "provider": "Groq", "model": "openai/gpt-oss-120b"})
        self.assertNotIn("secret-never-return", json.dumps(status))

    def test_request_uses_fixed_endpoint_model_parameters_and_maps_usage(self):
        fake = FakeResponse({"choices": [{"message": {"content": "A reflective answer."}}], "usage": {"prompt_tokens": 21, "completion_tokens": 12, "total_tokens": 33}})
        def opener(request, timeout):
            self.assertEqual(request.full_url, server.GROQ_URL)
            self.assertEqual(request.get_header("Authorization"), "Bearer simulated-secret")
            self.assertEqual(timeout, 60)
            body = json.loads(request.data)
            self.assertEqual(body["model"], "openai/gpt-oss-120b")
            self.assertEqual({k: body[k] for k in server.GROQ_SETTINGS}, server.GROQ_SETTINGS)
            self.assertIn("Reader", body["messages"][1]["content"])
            self.assertIn("Card 2", body["messages"][1]["content"])
            self.assertIn("I am weighing a change.", body["messages"][1]["content"])
            return fake
        result = server.groq_request(payload(), "simulated-secret", opener)
        self.assertEqual(result["answer"], "A reflective answer.")
        self.assertEqual(result["usage"]["total_tokens"], 33)
        self.assertGreaterEqual(result["duration_ms"], 0)

    def test_unconfigured_key_never_calls_provider(self):
        def forbidden(*args, **kwargs):
            self.fail("provider must not be called without a configured key")
        with self.assertRaises(server.GatewayError) as error:
            server.groq_request(payload(), "", forbidden)
        self.assertEqual(error.exception.status, 409)

    def test_connection_test_is_a_small_simulated_chat_request(self):
        fake = FakeResponse({"choices": [{"message": {"content": "Groq connection is working."}}], "usage": {"total_tokens": 9}})
        def opener(request, timeout):
            body = json.loads(request.data)
            self.assertEqual(body["model"], "openai/gpt-oss-120b")
            self.assertEqual(body["messages"][1]["content"], "Connection test.")
            self.assertNotIn("Cards:", json.dumps(body["messages"]))
            return fake
        result = server.test_groq("simulated-secret", opener)
        self.assertEqual(result["answer"], "Groq connection is working.")
        self.assertEqual(result["usage"]["total_tokens"], 9)

    def test_provider_failures_are_readable_and_do_not_include_response_body(self):
        def unavailable(request, timeout):
            raise HTTPError(server.GROQ_URL, 429, "rate limited", {}, BytesIO(b"private-provider-body"))
        with self.assertRaises(server.GatewayError) as error:
            server.groq_request(payload(), "simulated-secret", unavailable)
        self.assertIn("rate limit or quota", str(error.exception))
        self.assertNotIn("private-provider-body", str(error.exception))

        def offline(request, timeout):
            raise URLError("simulated offline")
        with self.assertRaisesRegex(server.GatewayError, "Could not reach Groq"):
            server.groq_request(payload(), "simulated-secret", offline)

    def test_rejects_draws_that_are_not_three_cards(self):
        invalid = payload()
        invalid["cards"].pop()
        with self.assertRaisesRegex(server.GatewayError, "exactly three"):
            server.groq_request(invalid, "simulated-secret", lambda *args, **kwargs: self.fail("invalid draw sent"))


if __name__ == "__main__":
    unittest.main()
