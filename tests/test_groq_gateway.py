"""Mock-only checks for the Groq gateway; these tests never contact Groq."""
import json
import io
import tempfile
import sys
import unittest
from io import BytesIO
from pathlib import Path
from urllib.error import HTTPError, URLError
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server
import configure_groq_key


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
    def test_key_save_writes_one_private_config_without_echoing_key(self):
        with tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parents[1]) as temporary:
            target = Path(temporary) / "private" / "groq.json"
            with patch.object(configure_groq_key, "config_path", return_value=target), patch("sys.stdout", new_callable=io.StringIO) as output:
                configure_groq_key.save_key("gsk_simulated_only")
            self.assertEqual(json.loads(target.read_text())["api_key"], "gsk_simulated_only")
            self.assertNotIn("gsk_simulated_only", output.getvalue())
            self.assertTrue(target.is_relative_to(Path(temporary)))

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
            self.assertEqual(request.get_header("User-agent"), server.USER_AGENT)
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

    def test_conversation_history_keeps_both_roles_and_derived_seed_only(self):
        value = payload()
        value["history"] = [
            {"role": "user", "content": "Original question and immutable cards."},
            {"role": "assistant", "content": "My first interpretation."},
            {"role": "user", "content": "A follow-up detail."},
        ]
        value["influences"] = {"seed": 456, "style": "wry", "symbolic": {"name": {"total": 79}}}
        messages = server.groq_messages(value)
        self.assertEqual([m["role"] for m in messages[1:]], ["user", "assistant", "user"])
        self.assertEqual(messages[2]["content"], "My first interpretation.")
        self.assertNotIn("timing", json.dumps(messages).lower())
        self.assertIn("Eris: identity", messages[0]["content"])

    def test_optional_numeric_seed_is_forwarded_without_raw_timing(self):
        value = payload()
        value["history"] = [{"role": "user", "content": "Question and cards."}]
        value["influences"] = {"seed": 98765, "style": "measured"}
        def opener(request, timeout):
            body = json.loads(request.data)
            self.assertEqual(body["seed"], 98765)
            self.assertNotIn("selectionMono", request.data.decode())
            return FakeResponse({"choices": [{"message": {"content": "A reflection."}}]})
        server.groq_request(value, "simulated-secret", opener)

    def test_rejects_unbounded_conversation_history(self):
        value = payload()
        value["history"] = [{"role": "user", "content": "x"}] * 11
        with self.assertRaisesRegex(server.GatewayError, "history"):
            server.groq_messages(value)

    def test_unconfigured_key_never_calls_provider(self):
        def forbidden(*args, **kwargs):
            self.fail("provider must not be called without a configured key")
        with self.assertRaises(server.GatewayError) as error:
            server.groq_request(payload(), "", forbidden)
        self.assertEqual(error.exception.status, 409)

    def test_connection_test_checks_model_catalog_without_completion(self):
        fake = FakeResponse({"object": "list", "data": [{"id": "openai/gpt-oss-120b"}]})
        def opener(request, timeout):
            self.assertEqual(request.full_url, server.GROQ_MODELS_URL)
            self.assertEqual(request.get_method(), "GET")
            self.assertEqual(request.get_header("Authorization"), "Bearer simulated-secret")
            self.assertEqual(request.get_header("User-agent"), server.USER_AGENT)
            self.assertEqual(timeout, 15)
            return fake
        result = server.test_groq("simulated-secret", opener)
        self.assertTrue(result["model_available"])
        self.assertIsNone(result["usage"])
        self.assertGreaterEqual(result["duration_ms"], 0)

    def test_connection_test_reports_when_model_is_not_listed(self):
        result = server.test_groq("simulated-secret", lambda request, timeout: FakeResponse({"data": [{"id": "some-other-model"}]}))
        self.assertFalse(result["model_available"])
        self.assertIsNone(result["usage"])

    def test_connection_test_does_not_contact_provider_without_key(self):
        with self.assertRaisesRegex(server.GatewayError, "not configured"):
            server.test_groq("", lambda *args, **kwargs: self.fail("catalog must not be requested without a key"))

    def test_401_and_cloudflare_403_have_distinct_safe_explanations(self):
        error_body = b'{"error":{"code":"invalid_api_key","message":"secret must not be shown"}}'
        invalid_key = HTTPError(server.GROQ_MODELS_URL, 401, "unauthorized", {}, BytesIO(error_body))
        message = server.groq_error_message(invalid_key)
        self.assertIn("401 invalid credentials", message)
        self.assertNotIn("secret must not be shown", message)

        with self.assertRaisesRegex(server.GatewayError, "401 invalid credentials"):
            server.test_groq("simulated-secret", lambda *args, **kwargs: (_ for _ in ()).throw(HTTPError(server.GROQ_MODELS_URL, 401, "unauthorized", {}, BytesIO(error_body))))

        cloudflare = HTTPError(server.GROQ_MODELS_URL, 403, "forbidden", {}, BytesIO(b'{"cloudflare_error":true,"error_code":1010}'))
        message = server.groq_error_message(cloudflare)
        self.assertIn("Cloudflare", message)
        self.assertNotIn("secret", message)

        permissions = HTTPError(server.GROQ_URL, 403, "forbidden", {}, BytesIO(b'{"error":{"type":"permissions_error","code":"model_permission_blocked_org"}}'))
        self.assertIn("accepted the key", server.groq_error_message(permissions))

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
