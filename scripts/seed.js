// MEGASHOP | Seed reproducible para MongoDB 7
// Ejecutar desde la carpeta del proyecto:
// mongosh "mongodb://localhost:27017/megashop" scripts/seed.js
// ADVERTENCIA: elimina y recrea SOLO las colecciones de demostración.

const mdb = db.getSiblingDB("megashop");
const nombresColecciones = ["clientes", "pedidos", "estados_pedido"];
nombresColecciones.forEach(n => mdb[n].drop());

const distritos = ["Chosica","Ate","Santa Anita","La Molina","San Juan de Lurigancho","Miraflores","Surco","San Borja"];
const nombres = ["Ana","Luis","Carla","Diego","Maria","Jose","Lucia","Andres","Valeria","Pedro"];
const apellidos = ["Quispe","Garcia","Perez","Huaman","Diaz","Vargas"];
const productos = ["Audifonos inalambricos","Cargador USB-C","Botella termica","Mochila urbana","Mouse inalambrico","Teclado compacto","Lampara LED","Soporte para laptop"];
const metodos = ["YAPE","TARJETA","EFECTIVO"];
const estados = ["PENDIENTE","CONFIRMADO","EN_PREPARACION","EN_CAMINO","ENTREGADO"];

const clientes = [];
for (let i=1; i<=120; i++) {
  clientes.push({
    _id: `CLI${String(i).padStart(4,"0")}`,
    nombre: `${nombres[(i-1)%nombres.length]} ${apellidos[(i-1)%apellidos.length]}`,
    correo: `cliente${String(i).padStart(3,"0")}@megashop.test`,
    telefono: `9${String(10000000+i).slice(-8)}`,
    direccion: {distrito:distritos[(i-1)%distritos.length], referencia:`Referencia ${i}`},
    fecha_registro: new Date(Date.UTC(2026,i%12,(i%27)+1,10)),
    activo: true
  });
}
mdb.clientes.insertMany(clientes);

const catalogoEstados = [
  {_id:"EST01",codigo:"PENDIENTE",descripcion:"Pedido recibido y pendiente de confirmacion",orden:1,terminal:false},
  {_id:"EST02",codigo:"CONFIRMADO",descripcion:"Pedido confirmado por la tienda",orden:2,terminal:false},
  {_id:"EST03",codigo:"EN_PREPARACION",descripcion:"Productos en preparacion",orden:3,terminal:false},
  {_id:"EST04",codigo:"EN_CAMINO",descripcion:"Pedido despachado al cliente",orden:4,terminal:false},
  {_id:"EST05",codigo:"ENTREGADO",descripcion:"Pedido entregado correctamente",orden:5,terminal:true}
];
mdb.estados_pedido.insertMany(catalogoEstados);

const pedidos = [];
for (let i=1; i<=100; i++) {
  const clienteNum=((i*17)%120)+1;
  const mes=Math.floor((i-1)/9)%12;
  const dia=(i%27)+1;
  const estado=estados[(i-1)%estados.length];
  const fecha=new Date(Date.UTC(2026,mes,dia,10+(i%10),30));
  const items=[];
  let subtotal=0;
  for (let j=0; j<(i%3)+1; j++) {
    const cantidad=((i+j)%3)+1;
    const precio=[19.90,24.50,35.00,49.90,69.00,89.90,119.00][(i+j)%7];
    items.push({producto:productos[(i+j)%productos.length],cantidad,precio_unitario:precio});
    subtotal += cantidad*precio;
  }
  const costoEnvio=[0,4.90,6.90][i%3];
  pedidos.push({
    _id:`PED${String(i).padStart(5,"0")}`,
    cliente_id:`CLI${String(clienteNum).padStart(4,"0")}`,
    fecha_pedido:fecha,
    estado_codigo:estado,
    items,
    subtotal:Number(subtotal.toFixed(2)),
    costo_envio,
    total:Number((subtotal+costoEnvio).toFixed(2)),
    direccion_entrega:{distrito:distritos[i%distritos.length],referencia:`Puerta principal ${i}`},
    metodo_pago:metodos[i%metodos.length],
    historial_estados:[
      {estado:"PENDIENTE",fecha},
      ...(estado==="PENDIENTE"?[]:[{estado,fecha:new Date(fecha.getTime()+90*60000)}])
    ]
  });
}
mdb.pedidos.insertMany(pedidos);

// Validación de documentos: estructura, tipos y valores permitidos.
mdb.runCommand({collMod:"clientes",validator:{$jsonSchema:{
  bsonType:"object",required:["nombre","correo","telefono","direccion","fecha_registro","activo"],
  properties:{
    _id:{bsonType:"string"}, nombre:{bsonType:"string",minLength:2},
    correo:{bsonType:"string",pattern:"^[^@]+@[^@]+\\.[^@]+$"},
    telefono:{bsonType:"string"},
    direccion:{bsonType:"object",required:["distrito"],properties:{distrito:{bsonType:"string"},referencia:{bsonType:"string"}}},
    fecha_registro:{bsonType:"date"},activo:{bsonType:"bool"}
  }
}},validationLevel:"strict",validationAction:"error"});

mdb.runCommand({collMod:"pedidos",validator:{$jsonSchema:{
  bsonType:"object",required:["cliente_id","fecha_pedido","estado_codigo","items","subtotal","costo_envio","total","metodo_pago"],
  properties:{
    _id:{bsonType:"string"},cliente_id:{bsonType:"string"},fecha_pedido:{bsonType:"date"},
    estado_codigo:{enum:estados},
    items:{bsonType:"array",minItems:1,items:{bsonType:"object",required:["producto","cantidad","precio_unitario"],properties:{
      producto:{bsonType:"string"},cantidad:{bsonType:"int",minimum:1},precio_unitario:{bsonType:["double","int","long"],minimum:0}
    }}},
    subtotal:{bsonType:["double","int","long"],minimum:0},
    costo_envio:{bsonType:["double","int","long"],minimum:0},
    total:{bsonType:["double","int","long"],minimum:0},
    metodo_pago:{enum:metodos}
  }
}},validationLevel:"strict",validationAction:"error"});

mdb.runCommand({collMod:"estados_pedido",validator:{$jsonSchema:{
  bsonType:"object",required:["codigo","descripcion","orden","terminal"],
  properties:{_id:{bsonType:"string"},codigo:{enum:estados},descripcion:{bsonType:"string"},orden:{bsonType:"int"},terminal:{bsonType:"bool"}}
}},validationLevel:"strict",validationAction:"error"});

// Índices elegidos a partir de filtros y ordenamientos recurrentes.
mdb.clientes.createIndex({correo:1},{unique:true,name:"uq_clientes_correo"});
mdb.clientes.createIndex({activo:1,"direccion.distrito":1},{name:"ix_clientes_activo_distrito"});
mdb.pedidos.createIndex({cliente_id:1,fecha_pedido:-1},{name:"ix_pedidos_cliente_fecha"});
mdb.pedidos.createIndex({estado_codigo:1,fecha_pedido:-1},{name:"ix_pedidos_estado_fecha"});
mdb.pedidos.createIndex({fecha_pedido:-1},{name:"ix_pedidos_fecha"});
mdb.pedidos.createIndex({"items.producto":1},{name:"ix_pedidos_producto"});
mdb.estados_pedido.createIndex({codigo:1},{unique:true,name:"uq_estados_codigo"});

// Comprobaciones de carga y consistencia.
const resumen = {
  clientes:mdb.clientes.countDocuments(),
  pedidos:mdb.pedidos.countDocuments(),
  estados:mdb.estados_pedido.countDocuments(),
  documentosTotales:mdb.clientes.countDocuments()+mdb.pedidos.countDocuments()+mdb.estados_pedido.countDocuments(),
  pedidosSinCliente:mdb.pedidos.aggregate([
    {$lookup:{from:"clientes",localField:"cliente_id",foreignField:"_id",as:"c"}},
    {$match:{c:{$size:0}}},{$count:"total"}
  ]).toArray()
};
print("\\nMEGASHOP: carga finalizada");
printjson(resumen);