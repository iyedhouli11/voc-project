import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

OPENVAS_HOST="localhost"
OPENVAS_PORT=9390

OPENVAS_USER = os.getenv("OPENVAS_USERNAME", "admin")
OPENVAS_PASSWORD = os.getenv("OPENVAS_PASSWORD", "")


TARGETS = {
    "redis": {
        "ip": "172.21.0.2"
    },

    "activemq": {
        "ip": "172.19.0.2"
    }
}


DOJO_URL = os.getenv("DOJO_URL", "http://localhost:8080")
DOJO_API_KEY = os.getenv("DOJO_API_KEY", "")
