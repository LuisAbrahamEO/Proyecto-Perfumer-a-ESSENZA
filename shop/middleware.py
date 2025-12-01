from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin
from .jwt_utils import decode_jwt
from .models import Usuario


class JWTAuthenticationMiddleware(MiddlewareMixin):
    """
    Middleware que valida el JWT, y agrega request.user_auth (Usuario) y request.user_role.
    """

    def process_request(self, request):
        # Endpoints públicos: puedes excluir algunos paths si quieres
        # Ej: if request.path.startswith('/api/productos') and request.method == 'GET': return None

        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        if not auth_header.startswith('Bearer '):
            # No ponemos error aquí, solo dejamos sin usuario (para endpoints públicos)
            request.user_auth = None
            request.user_role = None
            return None

        token = auth_header.split(' ')[1]
        payload = decode_jwt(token)
        if payload is None:
            return JsonResponse({'detail': 'Token inválido o expirado'}, status=401)

        try:
            user = Usuario.objects.get(id=payload['id'], email=payload['email'])
        except Usuario.DoesNotExist:
            return JsonResponse({'detail': 'Usuario no encontrado'}, status=401)

        request.user_auth = user
        request.user_role = user.rol

        return None
