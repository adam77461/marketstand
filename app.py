from flask import Flask, request, jsonify, render_template, Response
import os, gc, time, re, json, threading, subprocess, hashlib, secrets, sqlite3


AUTH_DB     = os.getenv("AUTH_DB",   "marketPlace.db")

app = Flask(__name__, template_folder="templates")
conn = sqlite3.connect(AUTH_DB)
conn.row_factory = sqlite3.Row
tables = conn.execute(
    "SELECT name FROM sqlite_master WHERE type='table'"
).fetchall()

print("Tables:", tables)

def init_auth_db():
    conn = sqlite3.connect(AUTH_DB)
    conn.row_factory = sqlite3.Row
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        username     TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at   TEXT DEFAULT (datetime('now')),
        last_login   TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
        token      TEXT PRIMARY KEY,
        user_id    INTEGER NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)
    conn.commit(); conn.close()

def _hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode("utf-8")).hexdigest()

def auth_create_user(username: str, password: str) -> bool:
    try:
        conn = sqlite3.connect(AUTH_DB)
        conn.execute("INSERT INTO users(username,password_hash) VALUES(?,?)",
                     (username.strip().lower(), _hash_pw(password)))
        conn.commit(); conn.close(); return True
    except sqlite3.IntegrityError:
        return False

def auth_login(username: str, password: str):
    conn = sqlite3.connect(AUTH_DB)
    conn.row_factory = sqlite3.Row
    row = conn.execute(
        "SELECT id FROM users WHERE username=? AND password_hash=?",
        (username.strip().lower(), _hash_pw(password))
    ).fetchone()
    if row:
        conn.execute("UPDATE users SET last_login=datetime('now') WHERE id=?", (row["id"],))
        conn.commit()
    conn.close()
    return row["id"] if row else None

def auth_make_token(user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    conn = sqlite3.connect(AUTH_DB)
    conn.execute("INSERT INTO sessions(token,user_id) VALUES(?,?)", (token, user_id))
    conn.commit(); conn.close()
    return token

def auth_verify_token(token: str):
    if not token: return None
    conn = sqlite3.connect(AUTH_DB)
    conn.row_factory = sqlite3.Row
    row = conn.execute("SELECT user_id FROM sessions WHERE token=?", (token,)).fetchone()
    conn.close()
    return row["user_id"] if row else None

def auth_logout(token: str):
    conn = sqlite3.connect(AUTH_DB)
    conn.execute("DELETE FROM sessions WHERE token=?", (token,))
    conn.commit(); conn.close()

def get_username(user_id: int) -> str:
    conn = sqlite3.connect(AUTH_DB)
    conn.row_factory = sqlite3.Row
    row = conn.execute("SELECT username FROM users WHERE id=?", (user_id,)).fetchone()
    conn.close()
    return row["username"] if row else "user"

def require_auth(f):
    """Decorator — checks Authorization: Bearer <token> header."""
    from functools import wraps
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
        if not token:
            token = request.cookies.get("luna_token")
        user_id = auth_verify_token(token)
        if not user_id:
            return jsonify({"error": "Unauthorized"}), 401
        request.user_id = user_id
        request.username = get_username(user_id)
        return f(*args, **kwargs)
    return decorated




@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/auth/register", methods=["POST"])
def auth_register():
    data = request.get_json()
    username = (data.get("username") or "").strip().lower()
    password = data.get("password") or ""
    if len(username) < 3:
        return jsonify({"error":"Username must be at least 3 characters"}), 400
    if len(password) < 6:
        return jsonify({"error":"Password must be at least 6 characters"}), 400
    if auth_create_user(username, password):
        user_id = auth_login(username, password)
        token = auth_make_token(user_id)
        return jsonify({"ok":True,"token":token,"username":username})
    return jsonify({"error":"Username already taken"}), 409

@app.route("/api/auth/login", methods=["POST"])
def auth_login_route():
    data = request.get_json()
    username = (data.get("username") or "").strip().lower()
    password = data.get("password") or ""
    user_id = auth_login(username, password)
    if user_id:
        token = auth_make_token(user_id)
        return jsonify({"ok":True,"token":token,"username":username,"user_id":user_id})
    return jsonify({"error":"Invalid username or password"}), 401

@app.route("/api/auth/logout", methods=["POST"])
def auth_logout_route():
    token = request.headers.get("Authorization","")[7:]
    auth_logout(token)
    return jsonify({"ok":True})

@app.route("/api/auth/me")
@require_auth
def auth_me():
    return jsonify({"user_id":request.user_id,"username":request.username})


if __name__ == "__main__":
    print(" Server → http://localhost:2000")
    app.run(host="0.0.0.0", port=2000, debug=True, threaded=True)