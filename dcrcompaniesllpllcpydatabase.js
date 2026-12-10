import json
import os
import subprocess
import requests
from flask import Flask, jsonify

app = Flask(__name__)

REPO = "MTW24902/DCRCompaniesLLP"
LOCAL_DIR = "./DCRCompaniesLLP"
JSON_PATH = os.path.join(LOCAL_DIR, "dcr_config.json")
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")

def sync_private_repo():
    env = os.environ.copy()
    env["GH_TOKEN"] = GITHUB_TOKEN  # Authenticates gh CLI automatically

    if not os.path.exists(LOCAL_DIR):
        subprocess.run(["gh", "repo", "clone", REPO, LOCAL_DIR], env=env, check=True)
    else:
        subprocess.run(["git", "-C", LOCAL_DIR, "pull"], env=env, check=True)

def read_or_init_json():
    if os.path.exists(JSON_PATH):
        with open(JSON_PATH, "r", encoding="utf-8") as f:
            return json.load(f)

    # Create default JSON file if not yet in repo
    default_data = {
        "repository": {"owner": "MTW24902", "name": "DCRCompaniesLLP", "branch": "main"},
        "scene": {"background": "#050510", "title": {"text": "DCR 3D", "glow_color": [0.2, 2.5, 3.0]}}
    }
    os.makedirs(LOCAL_DIR, exist_ok=True)
    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(default_data, f, indent=2)
    return default_data

@app.route("/api/config")
def get_config():
    # Option A: Read from local cloned repo
    # sync_private_repo()
    # return jsonify(read_or_init_json())

    # Option B: Fetch dcr_config.json directly via GitHub REST API (no git clone needed)
    url = f"https://github.com{REPO}/contents/dcr_config.json"
    headers = {
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "Accept": "application/vnd.github.raw+json"
    }
    res = requests.get(url, headers=headers, timeout=10)
    if res.status_code == 200:
        return jsonify(res.json())
    return jsonify(read_or_init_json())

if __name__ == "__main__":
    app.run(debug=True, port=5000)
import os
import subprocess
from flask import Flask, jsonify

app = Flask(__name__)
REPO_SLUG = "MTW24902/DCRCompaniesLLP"
LOCAL_DIR = "./DCRCompaniesLLP"

def ensure_repo_cloned():
    if not os.path.exists(LOCAL_DIR):
        # Executes: gh repo clone MTW24902/DCRCompaniesLLP
        subprocess.run(["gh", "repo", "clone", REPO_SLUG, LOCAL_DIR], check=True)
    else:
        subprocess.run(["git", "-C", LOCAL_DIR, "pull"], check=True)

@app.route("/api/repo-files")
def list_repo_files():
    ensure_repo_cloned()
    files = []
    for root, _, filenames in os.walk(LOCAL_DIR):
        if ".git" in root:
            continue
        for f in filenames:
            files.append(os.path.relpath(os.path.join(root, f), LOCAL_DIR))
    return jsonify({
        "repo": REPO_SLUG,
        "cli_command": f"gh repo clone {REPO_SLUG}",
        "files": files
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)
# app.py
from flask import Flask, jsonify, render_template_string

app = Flask(__name__)

# Dynamic 3D coordinates & glow settings served by Python
SCENE_DATA = {
    "label": "DCR 3D NODE",
    "coordinates": [
        {"x": -2, "y": 0.5, "z": -1, "color": "#00ffff"},
        {"x":  0, "y": 1.2, "z":  0, "color": "#ff00ff"},
        {"x":  2, "y": 0.5, "z":  1, "color": "#00ff88"}
    ]
}

HTML_TEMPLATE = """
<!DOCTYPE html>
<html>
<head>
  <style>body { margin: 0; overflow: hidden; background: #050510; }</style>
  <script src="https://unpkg.com"></script>
</head>
<body>
<script>
  fetch('/api/scene').then(res => res.json()).then(data => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);
    camera.position.set(0, 2, 6);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(innerWidth, innerHeight);
    document.body.appendChild(renderer.domElement);

    // Plot glowing nodes from Python API
    data.coordinates.forEach(pt => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 24, 24),
        new THREE.MeshBasicMaterial({ color: pt.color })
      );
      mesh.position.set(pt.x, pt.y, pt.z);
      scene.add(mesh);
    });

    function animate() {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.005;
      renderer.render(scene, camera);
    }
    animate();
  });
</script>
</body>
</html>
"""

@app.route("/")
def index():
    return render_template_string(HTML_TEMPLATE)

@app.route("/api/scene")
def scene_api():
    return jsonify(SCENE_DATA)

if __name__ == "__main__":
    app.run(debug=True, port=5000)
from ursina import *

app = Ursina(borderless=False)
window.color = color.rgb(5, 5, 16)

# Enable 3D Orbit/Pan/Zoom Camera
EditorCamera()

# 3D Reference Floor Grid
grid = Entity(model=Grid(20, 20), rotation_x=90, color=color.rgba(0, 255, 255, 60), scale=10)

# Glowing 3D Text (Layered Core + Outer Halo)
glow_halo = Text(
    text='DCR 3D',
    scale=18,
    origin=(0, 0),
    position=(0, 1.5, 0.02),
    color=color.rgba(0, 220, 255, 90),
    unlit=True
)

core_text = Text(
    text='DCR 3D',
    scale=17.5,
    origin=(0, 0),
    position=(0, 1.5, 0),
    color=color.rgb(180, 255, 255),
    unlit=True
)

def update():
    # Gentle floating animation
    core_text.y = 1.5 + math.sin(time.time() * 2) * 0.15
    glow_halo.y = core_text.y

app.run()

      import json
from jsonschema import validate, ValidationError

with open("dcr_schema.json", "r", encoding="utf-8") as s_file:
    schema = json.load(s_file)

with open("dcr_data.json", "r", encoding="utf-8") as d_file:
    data = json.load(d_file)

try:
    validate(instance=data, schema=schema)
    print("Valid: dcr_data.json matches dcr_schema.json")
except ValidationError as e:
    print(f"Schema Validation Error: {e.message}")
