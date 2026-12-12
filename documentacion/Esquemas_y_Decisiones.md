# Esquemas y decisiones de modelado

## MongoDB — `clientes`
```javascript
{
  _id: "CLI0018",
  nombre: "Ana Quispe",
  correo: "cliente018@megashop.test",
  telefono: "910000018",
  direccion: { distrito: "Ate", referencia: "Referencia 18" },
  fecha_registro: ISODate("2026-07-19T10:00:00Z"),
  activo: true
}
```

## MongoDB — `pedidos`
```javascript
{
  _id: "PED00001",
  cliente_id: "CLI0018",
  fecha_pedido: ISODate("2026-01-02T11:30:00Z"),
  estado_codigo: "CONFIRMADO",
  items: [{ producto: "Cargador USB-C", cantidad: 2, precio_unitario: 24.50 }],
  subtotal: 49.00, costo_envio: 4.90, total: 53.90,
  direccion_entrega: { distrito: "Ate", referencia: "Puerta principal" },
  metodo_pago: "TARJETA",
  historial_estados: [{ estado: "PENDIENTE", fecha: ISODate("...") }]
}
```

## MongoDB — `estados_pedido`
```javascript
{ _id: "EST01", codigo: "PENDIENTE", descripcion: "...", orden: 1, terminal: false }
```

## Redis — clave-valor
- `megashop:sesion:<cliente_id>` → STRING + TTL.
- `megashop:pedido:<pedido_id>` → HASH con cliente_id, estado, total y distrito.
- `megashop:cliente:<cliente_id>` → HASH con resumen de cliente.
- `megashop:metricas:consultas` → STRING numérico actualizado con INCR.

## Embebido frente a referencia
Se embeben ítems e historial porque pertenecen al ciclo de vida del pedido y suelen leerse juntos. Se referencia cliente para no duplicar datos personales en cada pedido y permitir actualizaciones del perfil en un solo lugar. En una solución productiva se debe definir política de consistencia entre MongoDB y Redis.