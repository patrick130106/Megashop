# MEGASHOP — Solución NoSQL sobresaliente
**MongoDB 7 + Redis 7 | Evaluación parcial: Bases de Datos no Relacionales**

## 1. Objetivo del sistema
Resolver los problemas de duplicidad, inconsistencia y lentitud del caso Megashop mediante MongoDB como almacenamiento documental principal y Redis como almacén clave-valor en memoria para sesiones y datos de consulta frecuente.

## 2. Contenido
- `docker-compose.yml`: servicios MongoDB y Redis con persistencia y healthchecks.
- `datos/`: dataset JSON legible para inspección/importación.
- `scripts/seed.js`: crea 3 colecciones, 225 documentos, validadores JSON Schema e índices.
- `scripts/consultas.js`: diez demostraciones MongoDB, incluida agregación, `$lookup`, `$facet`, CRUD y `explain`.
- `scripts/redis_comandos.txt`: SET/GET, expiración, HASH, contador atómico, SCAN e invalidación.
- `documentacion/Informe_Tecnico_Megashop.pdf`: informe técnico (máximo 5 páginas).
- `documentacion/Presentacion_Megashop.pptx`: sustentación (10 diapositivas).
- `documentacion/Guion_Video_5_minutos.md`: guía de grabación y evidencias.
- `LINK DE VIDEO DE EXPOSICION`: https://drive.google.com/file/d/1zfTPYQCzvxv97X3QeDIffGWyqeQV52Rf/view?usp=sharing

## 3. Requisitos
Docker Desktop con Docker Compose v2. Los clientes `mongosh` y `redis-cli` pueden ejecutarse dentro de los contenedores, por lo que no es obligatorio instalarlos localmente.

## 4. Puesta en marcha
Desde la carpeta `Megashop_Sobresaliente`:

```bash
docker compose up -d
docker compose ps
```

Cargar el dataset:

```bash
docker exec -i megashop-mongodb mongosh megashop < scripts/seed.js
```

Ejecutar consultas:

```bash
docker exec -i megashop-mongodb mongosh megashop < scripts/consultas.js
```

Abrir Redis CLI:

```bash
docker exec -it megashop-redis redis-cli
```

Copiar los bloques de `scripts/redis_comandos.txt`.

Detener servicios sin borrar datos:

```bash
docker compose down
```

Borrar también volúmenes persistentes (acción destructiva):

```bash
docker compose down -v
```

## 5. Dataset y evidencia
El seed carga 120 clientes + 100 pedidos + 5 estados = **225 documentos**, superior al mínimo de 200 solicitado. Los pedidos incluyen artículos embebidos e historial de estados. Al terminar, el script imprime conteos y comprueba referencias a clientes.

Los archivos JSON de `datos/` representan el dataset en formato legible. Para una carga BSON correcta (fechas como Date y no como texto), ejecutar `seed.js`.

## 6. Decisiones de arquitectura
- **MongoDB:** documentos de pedido con `items` e `historial_estados` embebidos porque suelen recuperarse junto con el pedido y mantienen una lectura coherente del agregado. `cliente_id` referencia a clientes para evitar repetir datos personales y permitir `$lookup`.
- **Redis:** sesiones, resúmenes de pedido/cliente y métricas efímeras. TTL limita memoria y antigüedad; hashes permiten leer o cambiar campos sin serializar todo el objeto.
- **Índices:** únicos en correo y código de estado; compuestos para cliente+fecha y estado+fecha; índices adicionales para fecha y producto. Deben validarse con `explain("executionStats")` y métricas reales.
- **Consistencia:** MongoDB es fuente de verdad. Después de una escritura confirmada se invalida/actualiza la clave Redis (cache-aside). TTL reduce el impacto de fallos de invalidación.

## 7. Comparación NoSQL y relacional
Ver el informe técnico. La selección de tecnología responde al patrón de acceso, no a que NoSQL sea universalmente superior. Una solución relacional como PostgreSQL sería preferible si predominan transacciones complejas con muchas relaciones, integridad referencial estricta y consultas SQL ad hoc.

## 8. Advertencias
`seed.js` elimina y recrea las tres colecciones de demostración. No ejecutarlo sobre datos reales. El entorno es académico: no habilita autenticación/TLS ni debe exponerse directamente a Internet. Importes numéricos usan double por simplicidad didáctica; para dinero en producción, usar Decimal128 o enteros en unidad mínima (céntimos). Las claves Redis contienen datos ficticios.