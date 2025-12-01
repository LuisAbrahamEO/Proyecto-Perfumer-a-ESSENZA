#from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .models import Usuario, Producto, Pedido
from .serializers import ProductoSerializer
from .utils import verify_password, hash_password
from .jwt_utils import create_jwt

from django.http import JsonResponse
from rest_framework.parsers import MultiPartParser, FormParser


# ---------- LOGIN ----------

@method_decorator(csrf_exempt, name='dispatch')
class LoginView(APIView):
    """
    POST /api/login
    Body JSON: { "email": "...", "password": "..." }
    """

    def post(self, request):
        print("🔴 ENTRANDO A MI LoginView PERSONALIZADA")

        email = request.data.get('email')
        password = request.data.get('password')

        print("DEBUG LOGIN:", email, password)  # para ver en la consola que entra aquí

        if not email or not password:
            return Response(
                {'detail': 'Email y contraseña son obligatorios'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = Usuario.objects.get(email=email)
        except Usuario.DoesNotExist:
            return Response(
                {'detail': 'Credenciales inválidas (email)'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not verify_password(password, user.contraseña_hash):
            return Response(
                {'detail': 'Credenciales inválidas (password)'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        token = create_jwt(user)

        return Response({
            'token': token,
            'user': {
                'id': user.id,
                'email': user.email,
                'rol': user.rol,
                'nombre': user.nombre,
            }
        })


# ---------- PRODUCTOS ----------

class ProductoPublicListView(APIView):
    """
    GET /api/productos (público)
    """
    def get(self, request):
        productos = Producto.objects.all()
        serializer = ProductoSerializer(
            productos,
            many=True,
            context={'request': request}   # 👈 IMPORTANTE
        )
        return Response(serializer.data)



class ProductoDetailView(APIView):
    """
    GET    /api/productos/<id>    (requiere token)
    PUT    /api/productos/<id>    (solo admin, con imagen)
    DELETE /api/productos/<id>    (solo admin)
    """

    # 👇 IMPORTANTE para poder recibir archivos (FormData)
    parser_classes = (MultiPartParser, FormParser)

    def get(self, request, id):
        # Cualquier usuario autenticado puede ver el detalle
        if not hasattr(request, 'user_auth') or request.user_auth is None:
            return Response(
                {'detail': 'Autenticación requerida'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        try:
            producto = Producto.objects.get(id=id)
        except Producto.DoesNotExist:
            return Response(
                {'detail': 'Producto no encontrado'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ProductoSerializer(
            producto,
            context={'request': request}   # para que genere imagen_url
        )
        return Response(serializer.data)

    def put(self, request, id):
        # Solo admin puede editar
        if getattr(request, "user_role", None) != 'admin':
            return Response(
                {'detail': 'Acceso denegado'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            producto = Producto.objects.get(id=id)
        except Producto.DoesNotExist:
            return Response(
                {'detail': 'Producto no encontrado'},
                status=status.HTTP_404_NOT_FOUND
            )

        # ahora aceptamos también archivos (request.data viene del MultiPartParser)
        serializer = ProductoSerializer(
            producto,
            data=request.data,
            partial=True,                  # permite editar solo algunos campos
            context={"request": request}
        )

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        precio = serializer.validated_data.get('precio', producto.precio)
        stock = serializer.validated_data.get('stock', producto.stock)
        if precio <= 0 or stock < 0:
            return Response(
                {'detail': 'Precio debe ser > 0 y stock >= 0'},
                status=status.HTTP_400_BAD_REQUEST
            )

        producto = serializer.save()
        return Response(
            ProductoSerializer(producto, context={"request": request}).data
        )

    def delete(self, request, id):
        # Solo admin puede eliminar
        if getattr(request, "user_role", None) != 'admin':
            return Response(
                {'detail': 'Acceso denegado'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            producto = Producto.objects.get(id=id)
        except Producto.DoesNotExist:
            return Response(
                {'detail': 'Producto no encontrado'},
                status=status.HTTP_404_NOT_FOUND
            )

        producto.delete()
        return Response(
            {'detail': 'Producto eliminado'},
            status=status.HTTP_200_OK
        )



class ProductoAdminCreateView(APIView):
    """
    POST /api/productos/admin  (solo admin)
    """

    parser_classes = (MultiPartParser, FormParser)   # 👈 OBLIGATORIO

    def post(self, request):
        if request.user_role != 'admin':
            return Response({'detail': 'Acceso denegado'}, status=status.HTTP_403_FORBIDDEN)

        serializer = ProductoSerializer(
            data=request.data,
            context={"request": request}     # 👈 necesario para imagen_url
        )

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        precio = serializer.validated_data.get('precio')
        stock = serializer.validated_data.get('stock')

        if precio <= 0 or stock < 0:
            return Response({'detail': 'Precio debe ser > 0 y stock >= 0'}, status=status.HTTP_400_BAD_REQUEST)

        producto = serializer.save()
        return Response(
            ProductoSerializer(producto, context={"request": request}).data,
            status=status.HTTP_201_CREATED
        )



class ComprarProductoView(APIView):
    """
    POST /api/comprar/<id>  (solo cliente)
    Body: { "cantidad": N }
    """

    def post(self, request, id):
        if request.user_auth is None:
            return Response({'detail': 'Autenticación requerida'}, status=status.HTTP_401_UNAUTHORIZED)

        if request.user_role != 'cliente':
            return Response({'detail': 'Solo clientes pueden comprar'}, status=status.HTTP_403_FORBIDDEN)

        cantidad = request.data.get('cantidad')
        try:
            cantidad = int(cantidad)
        except (TypeError, ValueError):
            return Response({'detail': 'Cantidad debe ser un entero'}, status=status.HTTP_400_BAD_REQUEST)

        if cantidad <= 0:
            return Response({'detail': 'Cantidad debe ser mayor que 0'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            producto = Producto.objects.get(id=id)
        except Producto.DoesNotExist:
            return Response({'detail': 'Producto no encontrado'}, status=status.HTTP_404_NOT_FOUND)

        if producto.stock < cantidad:
            return Response({'detail': 'No hay stock suficiente'}, status=status.HTTP_409_CONFLICT)

        # Actualizar stock y crear pedido
        producto.stock -= cantidad
        producto.save()

        Pedido.objects.create(
            usuario=request.user_auth,
            producto=producto,
            cantidad=cantidad
        )

        return Response({'detail': 'Compra realizada con éxito'}, status=status.HTTP_201_CREATED)


from django.http import JsonResponse

def ping(request):
    print("🔥 ENTRÓ A /api/ping CON MÉTODO:", request.method)
    return JsonResponse({'msg': 'pong'})






# 👇 ya lo tienes más abajo, lo dejo aquí solo para que veas que no choca
# def ping(request):
#     ...

# ---------- REGISTRO ----------

@method_decorator(csrf_exempt, name='dispatch')
class RegistroView(APIView):
    """
    POST /api/registro/
    Body JSON: { "nombre": "...", "email": "...", "password": "..." }
    Crea un usuario tipo 'cliente'
    """

    def post(self, request):
        nombre = request.data.get("nombre")
        email = request.data.get("email")
        password = request.data.get("password")

        if not nombre or not email or not password:
            return Response(
                {"detail": "Nombre, email y contraseña son obligatorios."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Verificar que no exista otro usuario con ese email
        if Usuario.objects.filter(email=email).exists():
            return Response(
                {"detail": "Ya existe un usuario con este email."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Hashear contraseña usando tu util
        password_hash = hash_password(password)

        # Crear usuario con rol 'cliente'
        user = Usuario.objects.create(
            nombre=nombre,
            email=email,
            contraseña_hash=password_hash,
            rol="cliente",
        )

        # Si quisieras devolver el token de una vez, podrías:
        # token = create_jwt(user)
        # return Response(
        #     {
        #         "detail": "Usuario creado correctamente.",
        #         "token": token,
        #         "user": {
        #             "id": user.id,
        #             "email": user.email,
        #             "rol": user.rol,
        #             "nombre": user.nombre,
        #         },
        #     },
        #     status=status.HTTP_201_CREATED,
        # )

        # Por ahora, solo devolvemos un mensaje simple
        return Response(
            {"detail": "Usuario creado correctamente."},
            status=status.HTTP_201_CREATED,
        )

# Create your views here.
