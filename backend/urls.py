"""
URL configuration for backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

# 👇 añadimos estos imports y prints de debug
import shop
print("🧩 MÓDULO shop CARGADO DESDE:", shop.__file__)

from shop import urls as shop_urls
print("🧩 MÓDULO shop.urls CARGADO DESDE:", shop_urls.__file__)

urlpatterns = [
    path('admin/', admin.site.urls),
    # 👇 en vez de 'shop.urls' usamos directamente el módulo
    path('api/', include(shop_urls)),
]


# 🔹 servir archivos subidos en modo desarrollo
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)



