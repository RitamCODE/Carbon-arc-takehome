import uuid
from flask import Blueprint, request, jsonify
from backend.app.store import valid_tokens

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")

VALID_EMAIL = "demo@example.com"
VALID_PASSWORD = "password123"


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = data.get("email")
    password = data.get("password")
    if not email or not password:
        return jsonify({"error": "email and password are required"}), 400
    if email != VALID_EMAIL or password != VALID_PASSWORD:
        return jsonify({"error": "Invalid email or password"}), 401
    token = uuid.uuid4().hex
    valid_tokens.add(token)
    return jsonify({"token": token, "email": email}), 200