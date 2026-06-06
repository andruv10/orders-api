# Guía para el Informe PDF y Video del Taller

Este documento sirve como plantilla para el informe PDF y la estructura del video de demostración.

---

## Portada

- Título: **Implementación Automatizada de una Plataforma de Gestión de Pedidos en AWS**
- Integrantes del grupo
- Curso / fecha
- Tecnologías: Node.js, Express, DynamoDB, ECS Fargate, CodePipeline, CodeBuild, CloudFormation

---

## 1. Introducción (1 página)

**Qué escribir:**
- Objetivo del taller: desarrollar una API REST de pedidos y automatizar su despliegue en AWS.
- Servicios AWS utilizados y por qué se eligieron.

**Captura sugerida:** Diagrama de arquitectura (incluido en README.md).

---

## 2. Requisitos de negocio (2-3 páginas)

### 2.1 Crear pedidos

**Evidencia:**
- Captura de Postman o curl ejecutando `POST /api/orders`.
- Respuesta JSON con `orderId`, `status: "Pendiente"` y `createdAt`.

**Explicación breve:**
> El endpoint valida cliente, productos y dirección antes de persistir en DynamoDB.

### 2.2 Visualizar pedidos (filtro y orden)

**Evidencia:**
- Captura de `GET /api/orders?status=Pendiente`.
- Captura de `GET /api/orders?sortBy=createdAt&sortOrder=desc`.

**Explicación breve:**
> La API soporta filtros por estado y nombre de cliente, y ordenamiento por fecha o estado.

### 2.3 Actualizar estado

**Evidencia:**
- Captura de `PATCH /api/orders/{id}/status` con body `{ "status": "En Proceso" }`.
- Captura de transición inválida (error 400).

**Explicación breve:**
> Se implementó una máquina de estados: Pendiente → En Proceso → Enviado → Entregado.

---

## 3. Control de versiones (1 página)

**Evidencia:**
- Captura del repositorio en AWS CodeCommit (o GitHub conectado).
- Captura del historial de commits.

**Explicación breve:**
> El código fuente y la infraestructura como código (`infrastructure/cloudformation/`) están versionados en el repositorio.

---

## 4. Integración Continua - CI (2-3 páginas)

### 4.1 CodePipeline

**Evidencia:**
- Captura de la consola CodePipeline con etapas Source y Build en verde.
- Captura del trigger automático tras un push.

### 4.2 CodeBuild y buildspec.yml

**Evidencia:**
- Captura de logs de CodeBuild mostrando:
  - `npm ci`
  - `npm test` (pruebas exitosas)
  - `docker build` y push a ECR
- Fragmento del archivo `buildspec.yml` en el informe.

**Explicación breve:**
> CodeBuild ejecuta pruebas unitarias, construye la imagen Docker y publica artefactos en ECR. Se configuró caché de dependencias npm.

---

## 5. Entrega Continua - CD (1-2 páginas, opcional)

**Evidencia:**
- Captura del servicio ECS Fargate corriendo.
- Captura del ALB con URL pública respondiendo `/api/orders/health`.
- Captura de CloudWatch Logs con logs del contenedor.

**Explicación breve:**
> Tras un build exitoso, la imagen en ECR se despliega en ECS. El balanceador expone la API al exterior.

---

## 6. Infraestructura como Código (1 página)

**Evidencia:**
- Captura de stacks CloudFormation: `orders-api-dynamodb`, `orders-api-pipeline`, `orders-api-ecs`.
- Listado de recursos creados (DynamoDB, ECR, CodeBuild, ECS, ALB).

**Explicación breve:**
> Toda la infraestructura se provisiona con plantillas YAML reutilizables.

---

## 7. Pruebas unitarias (1 página)

**Evidencia:**
- Captura de salida de `npm test` en local.
- Captura de la misma ejecución dentro de CodeBuild.

**Explicación breve:**
> Se incluyen pruebas de modelo, validaciones y endpoints REST con supertest.

---

## 8. Conclusiones (1 página)

**Qué escribir:**
- Qué aprendió el grupo sobre CI/CD en AWS.
- Dificultades encontradas y cómo las resolvieron.
- Mejoras futuras (etapa Deploy automática en pipeline, ambientes staging/prod, autenticación).

---

## Guion para el video (máximo 10 minutos)

| Minuto | Contenido | Captura / acción |
|--------|-----------|------------------|
| 0:00-0:45 | Presentación del equipo y objetivo | Diapositiva o README |
| 0:45-2:00 | Demo API local: crear, listar, actualizar pedido | Postman o terminal |
| 2:00-3:30 | Mostrar repositorio y estructura del proyecto | IDE + CodeCommit |
| 3:30-5:30 | Push de un cambio y pipeline en ejecución | Consola CodePipeline + CodeBuild logs |
| 5:30-7:30 | API desplegada en AWS (URL del ALB) | curl contra producción |
| 7:30-9:00 | CloudFormation stacks y CloudWatch | Consola AWS |
| 9:00-10:00 | Conclusiones y cierre | Diapositiva final |

**Consejos para el video:**
- Graba en 1080p con audio claro.
- Muestra pantalla completa de la consola AWS.
- Acelera esperas del pipeline con edición.
- Un integrante habla mientras otro opera la consola.

---

## Checklist de cumplimiento

- [ ] API REST funcional (crear, listar, filtrar, ordenar, actualizar estado)
- [ ] Repositorio CodeCommit o GitHub
- [ ] CodePipeline activado por commit
- [ ] CodeBuild con buildspec.yml, tests y artefactos Docker
- [ ] Despliegue en AWS (ECS / Beanstalk / EC2)
- [ ] CloudFormation o IaC equivalente
- [ ] PDF con capturas y explicaciones
- [ ] Video ≤ 10 minutos

---

## Comandos útiles para capturas

```bash
# Health check local
curl http://localhost:3000/api/orders/health

# Crear pedido
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d "{\"customerName\":\"Ana\",\"products\":[{\"name\":\"Laptop\",\"quantity\":1}],\"shippingAddress\":{\"street\":\"Calle 1\",\"city\":\"Bogota\",\"country\":\"Colombia\"}}"

# Listar con filtro
curl "http://localhost:3000/api/orders?status=Pendiente&sortBy=createdAt&sortOrder=desc"

# Actualizar estado
curl -X PATCH http://localhost:3000/api/orders/ORDER_ID/status \
  -H "Content-Type: application/json" \
  -d "{\"status\":\"En Proceso\"}"
```

Reemplaza `ORDER_ID` y la URL del ALB cuando pruebes en AWS.
