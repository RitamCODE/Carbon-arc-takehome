from datetime import datetime

tasks = {}
activity_log = {}
valid_tokens = set()
_next_id = 1


def next_task_id():
    global _next_id
    current = _next_id
    _next_id += 1
    return current


def log_activity(task_id, action, old_value, new_value):
    activity_log[task_id].append({
        "timestamp": datetime.utcnow().isoformat(),
        "action": action,
        "old_value": old_value,
        "new_value": new_value,
    })