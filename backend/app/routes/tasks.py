from datetime import datetime
from flask import Blueprint, request, jsonify
from backend.app.store import tasks, activity_log, valid_tokens, next_task_id, log_activity

tasks_bp = Blueprint("tasks", __name__, url_prefix="/tasks")


def require_auth():
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return jsonify({"error": "Missing or malformed Authorization header"}), 401
    token = header[len("Bearer "):]
    if token not in valid_tokens:
        return jsonify({"error": "Invalid or expired token"}), 401
    return None


@tasks_bp.route("", methods=["GET"])
def list_tasks():
    auth_error = require_auth()
    if auth_error:
        return auth_error
    page = request.args.get("page", 1, type=int)
    page_size = request.args.get("page_size", 10, type=int)
    all_tasks = sorted(tasks.values(), key=lambda t: t["id"])
    total = len(all_tasks)
    start = (page - 1) * page_size
    items = all_tasks[start:start + page_size]
    total_pages = max(1, (total + page_size - 1) // page_size)
    return jsonify({
        "items": items, "total": total, "page": page,
        "page_size": page_size, "total_pages": total_pages,
    }), 200


@tasks_bp.route("", methods=["POST"])
def create_task():
    auth_error = require_auth()
    if auth_error:
        return auth_error
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "title is required and cannot be blank"}), 400
    if len(title) > 200:
        return jsonify({"error": "title cannot exceed 200 characters"}), 400

    task_id = next_task_id()
    task = {
        "id": task_id, "title": title, "completed": False,
        "created_at": datetime.utcnow().isoformat(),
    }
    tasks[task_id] = task
    activity_log[task_id] = []
    log_activity(task_id, "created", None, title)
    return jsonify(task), 201


@tasks_bp.route("/stats", methods=["GET"])
def stats():
    auth_error = require_auth()
    if auth_error:
        return auth_error
    total = len(tasks)
    completed = sum(1 for t in tasks.values() if t["completed"])
    return jsonify({"total": total, "completed": completed, "pending": total - completed}), 200


@tasks_bp.route("/<int:task_id>", methods=["GET"])
def get_task(task_id):
    auth_error = require_auth()
    if auth_error:
        return auth_error
    task = tasks.get(task_id)
    if not task:
        return jsonify({"error": f"Task {task_id} not found"}), 404
    return jsonify(task), 200


@tasks_bp.route("/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    auth_error = require_auth()
    if auth_error:
        return auth_error
    task = tasks.get(task_id)
    if not task:
        return jsonify({"error": f"Task {task_id} not found"}), 404
    data = request.get_json(silent=True) or {}
    new_title = data.get("title")
    if new_title is not None:
        new_title = new_title.strip()
        if not new_title:
            return jsonify({"error": "title cannot be blank"}), 400
        old_title = task["title"]
        task["title"] = new_title
        log_activity(task_id, "title_updated", old_title, new_title)
    return jsonify(task), 200


@tasks_bp.route("/<int:task_id>/complete", methods=["PUT"])
def complete_task(task_id):
    auth_error = require_auth()
    if auth_error:
        return auth_error
    task = tasks.get(task_id)
    if not task:
        return jsonify({"error": f"Task {task_id} not found"}), 404
    data = request.get_json(silent=True) or {}
    new_status = bool(data.get("completed", True))
    if task["completed"] != new_status:
        old_status = task["completed"]
        task["completed"] = new_status
        log_activity(task_id, "completed" if new_status else "uncompleted", old_status, new_status)
    return jsonify(task), 200


@tasks_bp.route("/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    auth_error = require_auth()
    if auth_error:
        return auth_error
    if task_id not in tasks:
        return jsonify({"error": f"Task {task_id} not found"}), 404
    del tasks[task_id]
    activity_log.pop(task_id, None)
    return "", 204


@tasks_bp.route("/<int:task_id>/activity", methods=["GET"])
def get_activity(task_id):
    auth_error = require_auth()
    if auth_error:
        return auth_error
    if task_id not in tasks:
        return jsonify({"error": f"Task {task_id} not found"}), 404
    return jsonify(activity_log.get(task_id, [])), 200