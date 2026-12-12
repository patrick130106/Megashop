// MEGASHOP | Consultas avanzadas y evidencia de optimización
// Ejecutar: mongosh "mongodb://localhost:27017/megashop" scripts/consultas.js
const mdb=db.getSiblingDB("megashop");

// 1) Búsqueda por cliente: filtro + proyección + ordenamiento + límite.
// El índice compuesto ix_pedidos_cliente_fecha atiende filtro y sort.
print("\n[1] Historial reciente del cliente CLI0018");
mdb.pedidos.find(
  {cliente_id:"CLI0018"},
  {_id:1,fecha_pedido:1,estado_codigo:1,total:1}
).sort({fecha_pedido:-1}).limit(5).forEach(printjson);

// 2) Rango de fechas semiabierto: incluye inicio y excluye fin.
print("\n[2] Pedidos del segundo trimestre de 2026");
mdb.pedidos.find(
  {fecha_pedido:{$gte:ISODate("2026-04-01T00:00:00Z"),$lt:ISODate("2026-07-01T00:00:00Z")},
   total:{$gte:50}},
  {_id:1,cliente_id:1,fecha_pedido:1,total:1,estado_codigo:1}
).sort({fecha_pedido:-1}).limit(10).forEach(printjson);

// 3) Pipeline analítico: match -> unwind -> group -> sort -> limit.
// Calcula unidades e ingresos por producto.
print("\n[3] Top 5 productos por unidades e ingresos");
mdb.pedidos.aggregate([
  {$match:{fecha_pedido:{$gte:ISODate("2026-01-01"),$lt:ISODate("2027-01-01")}}},
  {$unwind:"$items"},
  {$group:{_id:"$items.producto",
    unidades:{$sum:"$items.cantidad"},
    ingresos:{$sum:{$multiply:["$items.cantidad","$items.precio_unitario"]}}}},
  {$sort:{unidades:-1,ingresos:-1}},
  {$limit:5}
]).forEach(printjson);

// 4) Análisis por estado con $facet: resumen general y pedidos de alto valor.
print("\n[4] Indicadores por estado");
mdb.pedidos.aggregate([
  {$facet:{
    resumen:[{$group:{_id:"$estado_codigo",pedidos:{$sum:1},venta_total:{$sum:"$total"},ticket_promedio:{$avg:"$total"}}},{$sort:{venta_total:-1}}],
    altoValor:[{$match:{total:{$gte:150}}},{$project:{_id:1,estado_codigo:1,total:1}},{$sort:{total:-1}},{$limit:5}]
  }}
]).forEach(printjson);

// 5) $lookup para enriquecer pedidos con datos del cliente.
print("\n[5] Pedidos con datos del cliente");
mdb.pedidos.aggregate([
  {$match:{estado_codigo:"EN_CAMINO"}},
  {$lookup:{from:"clientes",localField:"cliente_id",foreignField:"_id",as:"cliente"}},
  {$unwind:"$cliente"},
  {$project:{_id:1,fecha_pedido:1,total:1,estado_codigo:1,
    nombre_cliente:"$cliente.nombre",correo:"$cliente.correo",
    distrito_entrega:"$direccion_entrega.distrito"}},
  {$sort:{fecha_pedido:-1}},{$limit:8}
]).forEach(printjson);

// 6) Actualización atómica del estado + push al historial.
print("\n[6] Actualización de pedido PED00001");
const nuevoEstado="EN_CAMINO";
const actualizacion=mdb.pedidos.updateOne(
  {_id:"PED00001",estado_codigo:{$ne:nuevoEstado}},
  {$set:{estado_codigo:nuevoEstado},
   $push:{historial_estados:{estado:nuevoEstado,fecha:new Date()}}}
);
printjson({matched:actualizacion.matchedCount,modified:actualizacion.modifiedCount});
printjson(mdb.pedidos.findOne({_id:"PED00001"},{_id:1,estado_codigo:1,historial_estados:1}));

// 7) Auditoría de integridad: pedidos que apuntan a clientes inexistentes.
print("\n[7] Control de referencias a clientes inexistentes");
mdb.pedidos.aggregate([
  {$lookup:{from:"clientes",localField:"cliente_id",foreignField:"_id",as:"cliente"}},
  {$match:{cliente:{$size:0}}},
  {$project:{_id:1,cliente_id:1}}
]).forEach(printjson);

// 8) DELETE seguro: crea un documento temporal, lo elimina y verifica.
// No borra ninguno de los 100 pedidos de demostración.
print("\n[8] Eliminación controlada de documento temporal");
mdb.pedidos.deleteOne({_id:"PED_DEMO_DELETE"});
mdb.pedidos.insertOne({
  _id:"PED_DEMO_DELETE",cliente_id:"CLI0001",fecha_pedido:new Date(),
  estado_codigo:"PENDIENTE",items:[{producto:"Registro temporal",cantidad:1,precio_unitario:1.0}],
  subtotal:1.0,costo_envio:0.0,total:1.0,metodo_pago:"EFECTIVO"
});
printjson(mdb.pedidos.deleteOne({_id:"PED_DEMO_DELETE"}));
printjson({documentoEliminado:mdb.pedidos.findOne({_id:"PED_DEMO_DELETE"})===null});

// 9) Explica el plan de ejecución. Comparar IXSCAN frente a COLLSCAN.
print("\n[9] Plan de ejecución para búsqueda por cliente");
printjson(mdb.pedidos.find({cliente_id:"CLI0018"})
  .sort({fecha_pedido:-1}).limit(5).explain("executionStats").executionStats);

// 10) Revisión de índices disponibles.
print("\n[10] Índices de pedidos");
printjson(mdb.pedidos.getIndexes());