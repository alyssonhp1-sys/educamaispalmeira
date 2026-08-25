from flask import jsonify, request


def ok(data=None, status=200):
    return jsonify({"data": data, "error": None}), status


def err(message, status=400):
    return jsonify({"data": None, "error": message}), status


def read_json_dict():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return None
    return payload
