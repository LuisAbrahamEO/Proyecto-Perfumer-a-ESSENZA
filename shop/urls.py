print("👉 CARGANDO urlpatterns DESDE:", __file__)

from django.urls import path
from .views import (
    LoginView,
    ProductoPublicListView,
    ProductoDetailView,
    ProductoAdminCreateView,
    ComprarProductoView,
    ping,
    RegistroView,
)

urlpatterns = [
    path('login', LoginView.as_view(), name='api_login'),
    path('productos', ProductoPublicListView.as_view(), name='api_productos_public'),
    path('productos/<int:id>', ProductoDetailView.as_view(), name='api_producto_detalle'),
    path('productos/admin', ProductoAdminCreateView.as_view(), name='api_producto_crear'),
    path('comprar/<int:id>', ComprarProductoView.as_view(), name='api_comprar_producto'),
    path('ping', ping, name='api_ping'),
    path('registro/', RegistroView.as_view(), name='api_registro'),  # 👈 NUEVO

]



