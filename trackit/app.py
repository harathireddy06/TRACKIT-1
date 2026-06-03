import sqlite3
import os
import time
import math
from typing import Any, Dict, List, cast
from flask import Flask, jsonify, request, render_template
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "trackit.db")

app = Flask(__name__)
CORS(app)

# In-memory store for active tracking sessions
TRACKING_SESSIONS: Dict[str, Dict[str, Any]] = {}

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

@app.route('/')
def index() -> Any:
    return render_template('index.html')

@app.route('/api/villages', methods=['GET'])
def get_villages() -> Any:
    conn = get_db_connection()
    villages = conn.execute('SELECT id, name_en, name_te, lat, lon FROM villages ORDER BY name_en').fetchall()
    conn.close()
    return jsonify([dict(v) for v in villages])

@app.route('/api/route', methods=['POST'])
def get_route() -> Any:
    data = request.json or {}
    from_id = data.get('from_id')
    to_id = data.get('to_id')
    
    conn = get_db_connection()
    from_village = conn.execute('SELECT * FROM villages WHERE id = ?', (from_id,)).fetchone()
    to_village = conn.execute('SELECT * FROM villages WHERE id = ?', (to_id,)).fetchone()
    conn.close()
    
    if not from_village or not to_village:
        return jsonify({"error": "Invalid villages"}), 400
        
    points: List[Dict[str, float]] = []
    num_segments = 15
    for i in range(num_segments + 1):
        fraction = float(i) / float(num_segments)
        lat = float(from_village['lat']) + (float(to_village['lat']) - float(from_village['lat'])) * fraction
        lon = float(from_village['lon']) + (float(to_village['lon']) - float(from_village['lon'])) * fraction
        points.append({"lat": lat, "lon": lon})
        
    dist = float(calculate_distance(float(from_village['lat']), float(from_village['lon']), float(to_village['lat']), float(to_village['lon'])))
    eta_mins = max(1, int((dist / 40.0) * 60))
    
    rounded_dist = float(f"{dist:.2f}")

    return jsonify({
        "route": points,
        "distance_km": rounded_dist,
        "eta_mins": eta_mins,
        "from": dict(from_village),
        "to": dict(to_village)
    })

@app.route('/api/tracking/start', methods=['POST'])
def start_tracking() -> Any:
    data = request.json or {}
    route = cast(List[Dict[str, float]], data.get('route', []))
    
    session_id = str(time.time_ns())
    TRACKING_SESSIONS[session_id] = {
        "start_time": time.time(),
        "route": route,
        "speed_kmh": 40.0,
        "status": "On Route",
        "bus_id": f"TS-{time.time_ns() % 9999}"
    }
    
    return jsonify({"session_id": session_id})

@app.route('/api/tracking/status/<session_id>', methods=['GET'])
def get_tracking_status(session_id: str) -> Any:
    if session_id not in TRACKING_SESSIONS:
        return jsonify({"error": "Session completely over or not found"}), 404
        
    session = cast(Dict[str, Any], TRACKING_SESSIONS[session_id])
    route = cast(List[Dict[str, float]], session.get('route', []))
    
    total_dist_km = 0.0
    for i in range(len(route) - 1):
        total_dist_km += calculate_distance(float(route[i]['lat']), float(route[i]['lon']), float(route[i+1]['lat']), float(route[i+1]['lon']))
    
    start_time = float(session.get('start_time', 0.0))
    elapsed_seconds = time.time() - start_time
    
    # 550 meters per minute = 33.0 km/h
    session['speed_kmh'] = 33.0
    speed_kmh = 33.0
    
    if total_dist_km > 0:
        simulated_duration = (total_dist_km / speed_kmh) * 3600.0
    else:
        simulated_duration = 1.0
        
    progress = min(1.0, elapsed_seconds / simulated_duration)
    
    total_segments = len(route) - 1 if len(route) > 0 else 0
    current_segment_float = progress * total_segments
    current_segment_idx = int(current_segment_float)
    
    if current_segment_idx >= total_segments and len(route) > 0:
        current_pos = route[-1]
        session['status'] = "Arrived"
    elif len(route) > 1:
        fraction = current_segment_float - current_segment_idx
        p1 = route[current_segment_idx]
        p2 = route[current_segment_idx + 1]
        current_pos = {
            "lat": float(p1['lat']) + (float(p2['lat']) - float(p1['lat'])) * fraction,
            "lon": float(p1['lon']) + (float(p2['lon']) - float(p1['lon'])) * fraction
        }
    else:
        current_pos = {"lat": 0.0, "lon": 0.0}
        
    if len(route) > 0:
        last_pos = route[-1]
        rem_dist = calculate_distance(float(current_pos['lat']), float(current_pos['lon']), float(last_pos['lat']), float(last_pos['lon']))
    else:
        rem_dist = 0.0
    
    speed_kmh = float(session.get('speed_kmh', 40.0))
    eta = max(0, int((rem_dist / speed_kmh) * 60)) if speed_kmh > 0 else 0
    if session.get('status') == "Arrived":
        eta = 0
        rem_dist = 0.0
        speed = 0.0
    else:
        speed = speed_kmh

    rounded_dist = float(f"{rem_dist:.2f}")

    return jsonify({
        "position": current_pos,
        "progress": progress,
        "eta": eta,
        "remaining_distance_km": rounded_dist,
        "speed": speed,
        "status": str(session.get('status', '')),
        "bus_id": str(session.get('bus_id', ''))
    })

@app.route('/api/tracking/stop/<session_id>', methods=['POST'])
def stop_tracking(session_id: str) -> Any:
    if session_id in TRACKING_SESSIONS:
        TRACKING_SESSIONS[session_id]['status'] = 'Stopped'
        
    return jsonify({"status": "Stopped"})

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    lat1_rad = math.radians(lat1)
    lon1_rad = math.radians(lon1)
    lat2_rad = math.radians(lat2)
    lon2_rad = math.radians(lon2)
    
    dlat = lat2_rad - lat1_rad
    dlon = lon2_rad - lon1_rad
    
    a = math.sin(dlat / 2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return R * c

if __name__ == '__main__':
    if not os.path.exists(DB_PATH):
        import database
        database.initialize_database()
    import os

    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000))
    )
