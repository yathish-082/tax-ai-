"""
Python Tax Engine REST Service.
Uses Flask when installed (standard local deployment), and seamlessly falls back
to Python's built-in ThreadingHTTPServer when running in minimal containers without pip.
"""

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from tax_calculator import compare_regimes, optimize_tax_plan
from tax_rules import TAX_RULES_BY_FY, get_rules


def handle_calculate(payload: dict) -> dict:
    income = payload.get("income") or {}
    deductions = payload.get("deductions") or {}
    profile = payload.get("profile") or {}
    fy = str(payload.get("financial_year") or "2025-26")
    return compare_regimes(income, deductions, profile, fy)


def handle_optimize(payload: dict) -> dict:
    income = payload.get("income") or {}
    deductions = payload.get("deductions") or {}
    profile = payload.get("profile") or {}
    fy = str(payload.get("financial_year") or "2025-26")
    return optimize_tax_plan(income, deductions, profile, fy)


def run_flask_app(port: int) -> None:
    from flask import Flask, jsonify, request

    app = Flask(__name__)

    @app.get("/health")
    def health():
        return jsonify({"status": "ok", "engine": "python-flask", "supported_fy": list(TAX_RULES_BY_FY.keys())})

    @app.get("/api/tax/rules")
    def rules():
        fy = request.args.get("fy", "2025-26")
        return jsonify(get_rules(fy))

    @app.post("/api/tax/calculate")
    def calculate():
        data = request.get_json(silent=True) or {}
        return jsonify(handle_calculate(data))

    @app.post("/api/tax/optimize")
    def optimize():
        data = request.get_json(silent=True) or {}
        return jsonify(handle_optimize(data))

    app.run(host="127.0.0.1", port=port, debug=False, use_reloader=False)


class FallbackTaxHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def _send_json(self, status_code: int, body: dict):
        encoded = json.dumps(body).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/health":
            self._send_json(200, {"status": "ok", "engine": "python-http", "supported_fy": list(TAX_RULES_BY_FY.keys())})
            return
        if parsed.path == "/api/tax/rules":
            fy = "2025-26"
            if "fy=" in parsed.query:
                fy = parsed.query.split("fy=")[-1].split("&")[0]
            self._send_json(200, get_rules(fy))
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        parsed = urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON payload"})
            return

        if parsed.path == "/api/tax/calculate":
            self._send_json(200, handle_calculate(payload))
            return
        if parsed.path == "/api/tax/optimize":
            self._send_json(200, handle_optimize(payload))
            return
        self._send_json(404, {"error": "Not found"})


def run_stdlib_server(port: int) -> None:
    server = ThreadingHTTPServer(("127.0.0.1", port), FallbackTaxHandler)
    print(f"Python Tax Engine (stdlib HTTP) listening on http://127.0.0.1:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    port = int(os.environ.get("PYTHON_TAX_PORT", "5001"))
    try:
        import flask  # noqa: F401
        print(f"Python Tax Engine (Flask) listening on http://127.0.0.1:{port}", flush=True)
        run_flask_app(port)
    except ImportError:
        run_stdlib_server(port)
