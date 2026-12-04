# GraphQL Serverless Architecture on AWS with RDS

A production-oriented GraphQL application built using AWS serverless services, AWS AppSync, AWS Lambda, Amazon RDS PostgreSQL, ECS Fargate, and a React frontend.

The project demonstrates secure cloud architecture, private networking, automated CI/CD, database integration, monitoring, and scalable application deployment.

## Live Application

**Frontend:** https://d6zny25vqaelf.cloudfront.net

**AWS Region:** `ap-south-1` (Mumbai)

## Architecture

```mermaid
flowchart TD
    U[User / Browser] --> CF[Amazon CloudFront]
    CF --> S3[Private Amazon S3]
    U --> API[AWS AppSync GraphQL API]
    API --> L[AWS Lambda Resolvers]
    L --> ALB[Internal Application Load Balancer]
    ALB --> ECS[ECS Fargate Apollo GraphQL]
    L --> RDS[(Amazon RDS PostgreSQL)]
    ECS --> RDS
    CW[Amazon CloudWatch] -. Monitoring .-> L
    CW -. Monitoring .-> ECS
    CW -. Monitoring .-> RDS
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| GraphQL API | AWS AppSync |
| Serverless backend | AWS Lambda, TypeScript, AWS SAM |
| GraphQL server | Apollo Server, Express |
| Database | Amazon RDS PostgreSQL |
| Containers | Docker, Amazon ECS Fargate |
| Load balancing | Application Load Balancer |
| Storage and CDN | Amazon S3, CloudFront |
| CI/CD | GitHub Actions |
| Authentication for deployment | GitHub OIDC, AWS IAM |
| Monitoring | Amazon CloudWatch, SNS |
| Infrastructure | AWS CloudFormation |

## Key Features

- GraphQL API using AWS AppSync.
- Lambda-based GraphQL resolvers.
- User CRUD operations.
- Real-time user creation subscriptions.
- Private PostgreSQL database connectivity.
- Apollo GraphQL server running on ECS Fargate.
- Internal Application Load Balancer.
- React frontend hosted on private S3 with CloudFront.
- Automated CI/CD using GitHub Actions.
- AWS authentication through OIDC without long-lived AWS access keys in GitHub.
- CloudWatch dashboards, metrics, and alarms.
- ECS service autoscaling and deployment circuit breaker configuration.

## Project Structure

```text
graphql-serverless-aws-assessment/
│
├── .github/
│   └── workflows/
│       └── deploy.yml
│
├── backend/
│   ├── schema.graphql
│   ├── template.yaml
│   ├── package.json
│   └── src/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── graphql-server/
│   ├── src/
│   ├── certs/
│   ├── Dockerfile
│   └── package.json
│
├── infrastructure/
│   ├── network.yaml
│   ├── ecs.yaml
│   ├── frontend.yaml
│   └── cicd.yaml
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── SECURITY.md
│   ├── DATABASE.md
│   ├── CICD.md
│   └── OPERATIONS.md
│
├── .gitignore
└── README.md
```

## Application Capabilities

### GraphQL API

The AppSync API provides:

- `getUsers`
- `getUser`
- `createUser`
- `updateUser`
- `deleteUser`
- `getServerStats`
- `onUserCreated` subscription

### Private GraphQL Server

The Apollo GraphQL server runs on ECS Fargate behind an internal Application Load Balancer.

It provides server statistics and database-backed functionality.

### Database

Amazon RDS PostgreSQL stores application data.

The database is deployed in private subnets and is not publicly accessible.

## CI/CD Pipeline

GitHub Actions automates testing and deployment.

```mermaid
flowchart TD
    A[Push to GitHub] --> B[GitHub Actions]
    B --> C[Run Backend Tests]
    C --> D[Run ECS Server Tests]
    D --> E[Run Frontend Tests]
    E --> F[Authenticate using AWS OIDC]
    F --> G[Deploy Lambda and AppSync]
    G --> H[Build and Push Docker Image]
    H --> I[Deploy ECS Service]
    I --> J[Build React Frontend]
    J --> K[Upload to S3]
    K --> L[Invalidate CloudFront]
```

The workflow uses GitHub OIDC to assume an AWS IAM deployment role instead of storing long-lived AWS access keys in GitHub secrets.

## Deployment

### Prerequisites

- Node.js 22
- npm
- AWS CLI
- AWS SAM CLI
- Docker
- Git
- AWS account with the required deployment permissions

### Clone the repository

```bash
git clone https://github.com/kunalprajapat854/graphql-serverless-aws-assessment.git

cd graphql-serverless-aws-assessment
```

### Backend

```bash
cd backend
npm ci
npm test
npm run lint
sam build
```

Deployments are managed through the configured GitHub Actions workflow.

### GraphQL Server

```bash
cd graphql-server
npm ci
npm test
npm run typecheck
```

### Frontend

```bash
cd frontend
npm ci
npm test
npm run lint
npm run build
```

## Security

Security controls include:

- Private VPC networking.
- Private RDS deployment.
- Security-group-based access restrictions.
- AWS Secrets Manager for database credentials.
- Encrypted RDS storage.
- TLS verification for PostgreSQL connections.
- GitHub OIDC-based AWS authentication.
- IAM permissions scoped to deployment requirements.
- CloudFront Origin Access Control for private S3 content.

See [Security Documentation](docs/SECURITY.md).

## Monitoring and Operations

Amazon CloudWatch is used for application and infrastructure monitoring.

Configured monitoring covers:

- Lambda invocations, errors, and duration.
- ECS CPU and memory utilization.
- RDS CPU, storage, connections, and memory.
- AppSync API errors and latency.
- Application Load Balancer unhealthy targets.
- SNS notifications for configured alarms.

See [Operations Documentation](docs/OPERATIONS.md).

## Additional Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Database](docs/DATABASE.md)
- [CI/CD](docs/CICD.md)
- [Operations](docs/OPERATIONS.md)

## Project Status

The application infrastructure and CI/CD deployment pipeline have been deployed successfully. Automated test and deployment jobs have passed.

ECS deployment circuit-breaker rollback is configured; an actual rollback simulation has not yet been performed.

## Author

**Kunal Prajapat**

GitHub: [kunalprajapat854](https://github.com/kunalprajapat854)

Repository: [graphql-serverless-aws-assessment](https://github.com/kunalprajapat854/graphql-serverless-aws-assessment)
