from django.db import models
from django.utils import timezone


class Usuario(models.Model):
    ROL_CHOICES = [
        ('admin', 'Administrador'),
        ('cliente', 'Cliente'),
    ]

    id = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    contraseña_hash = models.CharField(max_length=255)
    rol = models.CharField(max_length=10, choices=ROL_CHOICES, default='cliente')
    fecha_creacion = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'usuarios'

    def __str__(self):
        return f"{self.nombre} ({self.email})"


class Producto(models.Model):
    id = models.AutoField(primary_key=True)
    nombre = models.CharField(max_length=200)
    descripcion = models.TextField()
    precio = models.DecimalField(max_digits=10, decimal_places=2)
    stock = models.PositiveIntegerField()
    fecha_creacion = models.DateTimeField(default=timezone.now)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    # 🔹 NUEVO CAMPO: imagen del producto
    imagen = models.ImageField(
        upload_to='productos/',  # carpeta dentro de /media/
        null=True,
        blank=True
    )

    class Meta:
        db_table = 'productos'

    def __str__(self):
        return self.nombre


class Pedido(models.Model):
    id = models.AutoField(primary_key=True)
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='pedidos')
    producto = models.ForeignKey(Producto, on_delete=models.CASCADE, related_name='pedidos')
    cantidad = models.PositiveIntegerField()
    fecha_pedido = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'pedidos'

    def __str__(self):
        return f"Pedido #{self.id} - {self.usuario.email} - {self.producto.nombre}"
