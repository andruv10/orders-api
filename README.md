# Plataforma de Gestión de Pedidos - Taller DevOps AWS

API REST para crear, consultar y actualizar pedidos, con pipeline CI/CD automatizado en AWS.

## Requisitos cumplidos

| Requisito | Implementación |
|-----------|----------------|
| Crear pedidos | `POST /api/orders` |
| Visualizar pedidos (filtro/orden) | `GET /api/orders?status=&customerName=&sortBy=&sortOrder=` |
| Actualizar estado | `PATCH /api/orders/:orderId/status` |
| Control de versiones | AWS CodeCommit (o GitHub externo) |
| CI | CodePipeline + CodeBuild + `buildspec.yml` |
| CD | Despliegue a ECS Fargate vía imagen ECR |
| IaC | Plantillas CloudFormation |
| Monitoreo | CloudWatch Logs en ECS |

## Estados del pedido

`Pendiente` → `En Proceso` → `Enviado` → `Entregado`

También se permite saltar de `Pendiente` a `Entregado` para casos especiales.

## Ejecución local

```bash
npm install
npm test
npm start
```

Con almacenamiento en memoria (desarrollo):

```bash
set USE_MEMORY_STORE=true
npm start
```

O con Docker:

```bash
docker compose up --build
```

## Endpoints

### Health check
```http
GET /api/orders/health
```

### Crear pedido
```http
POST /api/orders
Content-Type: application/json

{
  "customerName": "Ana García",
  "products": [
    { "name": "Laptop", "quantity": 1 },
    { "name": "Mouse", "quantity": 2 }
  ],
  "shippingAddress": {
    "street": "Calle 123 #45",
    "city": "Bogotá",
    "country": "Colombia",
    "zipCode": "110111"
  }
}
```

### Listar pedidos
```http
GET /api/orders
GET /api/orders?status=Pendiente
GET /api/orders?customerName=Ana
GET /api/orders?sortBy=createdAt&sortOrder=desc
GET /api/orders?sortBy=status&sortOrder=asc
```

### Obtener un pedido
```http
GET /api/orders/{orderId}
```

### Actualizar estado
```http
PATCH /api/orders/{orderId}/status
Content-Type: application/json

{ "status": "En Proceso" }
```

## Despliegue en AWS (paso a paso)

### 1. Crear tabla DynamoDB

```bash
aws cloudformation deploy \
  --template-file infrastructure/cloudformation/dynamodb.yaml \
  --stack-name orders-api-dynamodb \
  --capabilities CAPABILITY_NAMED_IAM
```

### 2. Crear pipeline CI/CD

```bash
aws cloudformation deploy \
  --template-file infrastructure/cloudformation/pipeline.yaml \
  --stack-name orders-api-pipeline \
  --capabilities CAPABILITY_NAMED_IAM
```

Obtén la URL de clonación:

```bash
aws cloudformation describe-stacks \
  --stack-name orders-api-pipeline \
  --query "Stacks[0].Outputs[?OutputKey=='CodeCommitCloneUrl'].OutputValue" \
  --output text
```

### 3. Subir código al repositorio

```bash
git init
git add .
git commit -m "Initial commit: Orders API con CI/CD"
git remote add origin <URL_CODECOMMIT>
git push -u origin main
```

> Si prefieres **GitHub**: conecta el repo con CodePipeline usando CodeStar Connections en la consola AWS.

### 4. Primera imagen y servicio ECS

Tras el primer build exitoso, despliega ECS:

```bash
ECR_URI=$(aws cloudformation describe-stacks \
  --stack-name orders-api-pipeline \
  --query "Stacks[0].Outputs[?OutputKey=='EcrRepositoryUri'].OutputValue" \
  --output text)

aws cloudformation deploy \
  --template-file infrastructure/cloudformation/ecs-service.yaml \
  --stack-name orders-api-ecs \
  --parameter-overrides ImageUri=$ECR_URI:latest \
  --capabilities CAPABILITY_NAMED_IAM
```

Obtén la URL pública:

```bash
aws cloudformation describe-stacks \
  --stack-name orders-api-ecs \
  --query "Stacks[0].Outputs[?OutputKey=='LoadBalancerDNS'].OutputValue" \
  --output text
```

### 5. Verificar despliegue automático

1. Haz un cambio en el código (ej. mensaje del health check).
2. `git commit` y `git push`.
3. Observa CodePipeline: Source → Build.
4. Actualiza el servicio ECS con la nueva imagen (o añade etapa Deploy al pipeline).

## Estructura del proyecto

```
orders-api/
├── src/                    # Código de la API
├── tests/                  # Pruebas unitarias
├── infrastructure/
│   └── cloudformation/     # IaC (DynamoDB, ECS, Pipeline)
├── buildspec.yml           # Configuración CodeBuild
├── Dockerfile
├── appspec.yaml            # CodeDeploy/ECS
└── docs/
    └── GUIA-INFORME.md     # Guía para el PDF y video
```

## Diagrama de arquitectura

```mermaid
flowchart LR
    Dev[Desarrollador] -->|git push| CC[CodeCommit]
    CC --> CP[CodePipeline]
    CP --> CB[CodeBuild]
    CB -->|tests + docker build| ECR[Amazon ECR]
    ECR --> ECS[ECS Fargate]
    ECS --> ALB[Application Load Balancer]
    ECS --> DDB[(DynamoDB)]
    ECS --> CW[CloudWatch Logs]
    ALB --> User[Usuario / Cliente API]
```

## Entregables del taller

- **PDF**: Usa `docs/GUIA-INFORME.md` como plantilla con capturas de cada paso.
- **Video (≤10 min)**: Demuestra push → pipeline → API funcionando en AWS.

## Referencias

- Mustafa (2023). *A Complete Guide to DevOps with AWS* — Cap. 3, 5 y 6.
- Dahibhate (2023). *Building a CI/CD Pipeline on AWS*.
