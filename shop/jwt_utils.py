import datetime
import jwt
from django.conf import settings

# Pon una clave secreta en settings.py si no la tienes
JWT_SECRET = getattr(settings, 'JWT_SECRET', settings.SECRET_KEY)
JWT_ALGORITHM = 'HS256'
JWT_EXP_MINUTES = 60  # duración del token


def create_jwt(user):
    payload = {
        'id': user.id,
        'email': user.email,
        'rol': user.rol,
        'exp': datetime.datetime.utcnow() + datetime.timedelta(minutes=JWT_EXP_MINUTES),
        'iat': datetime.datetime.utcnow(),
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    # En PyJWT>=2 devuelve str; si fuera bytes -> token.decode('utf-8')
    return token


def decode_jwt(token):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
