# System Architecture

## 1. Overview

The GraphQL Serverless AWS Assessment uses a hybrid serverless and container-based architecture.

The system combines AWS AppSync and Lambda for serverless GraphQL operations with an Apollo GraphQL server running on Amazon ECS Fargate.

Amazon RDS PostgreSQL provides persistent data storage. The frontend is hosted on private Amazon S3 and delivered through CloudFront.

**AWS Region:** `ap-south-1` (Mumbai)

## 2. High-Level Architecture

```mermaid
flowchart TD
    USER[User / Browser]

    USER --> CF[Amazon CloudFront]
    CF --> S3[Private Amazon S3 Bucket]

    USER --> API[AWS AppSync GraphQL API]

    subgraph VPC[Amazon VPC - 10.0.0.0/16]
        subgraph PRIVATE[Private Subnets]
            LAMBDA[AWS Lambda Resolvers]
            ALB[Internal Application Load Balancer]
            ECS[Amazon ECS Fargate]
            DB[(Amazon RDS PostgreSQL)]
        end
    end

    API --> LAMBDA
    LAMBDA --> ALB
    ALB --> ECS
    LAMBDA --> DB
    ECS --> DB

    CW[Amazon CloudWatch] -. Monitoring .-> LAMBDA
    CW -. Monitoring .-> ECS
    CW -. Monitoring .-> DB
```

## 3. Frontend Layer

**Technologies:** React, TypeScript, Vite, AWS Amplify GraphQL client.

Components:

- React application provides the user interface.
- Amazon S3 stores the production frontend build.
- CloudFront distributes frontend content over HTTPS.
- Origin Access Control restricts direct public access to the S3 origin.
- CloudFront handles SPA routing through configured error responses.

Production URL:

https://d6zny25vqaelf.cloudfront.net

## 4. GraphQL API Layer

**Service:** AWS AppSync

AppSync exposes the public GraphQL endpoint and connects GraphQL operations to Lambda resolvers.

Supported operations:

| Operation | Purpose |
|---|---|
| `getUsers` | Retrieve users |
| `getUser` | Retrieve a user |
| `createUser` | Create a user |
| `updateUser` | Update a user |
| `deleteUser` | Delete a user |
| `getServerStats` | Retrieve server statistics |
| `onUserCreated` | Subscribe to user creation events |

The AppSync API uses API key authentication in the current deployment.

## 5. Serverless Backend

**Services:** AWS Lambda, AWS SAM, TypeScript.

Lambda functions implement the AppSync resolver operations.

Responsibilities:

- Process GraphQL requests.
- Perform database operations.
- Communicate with the private Apollo GraphQL server.
- Return GraphQL-compatible responses.

Lambda functions run inside the VPC and use private subnet connectivity.

Published Lambda versions and the `live` aliases are used by the AppSync data sources.

## 6. Containerized GraphQL Server

**Services:** Amazon ECS Fargate, Docker, Apollo Server, Express, Application Load Balancer.

The Apollo GraphQL server runs as a containerized application.

Components:

- Amazon ECR stores Docker images.
- Amazon ECS manages the Fargate service.
- An internal Application Load Balancer distributes requests.
- The service listens on port `4000`.
- The `/health` endpoint is used for health checks.

The internal ALB is accessible through the configured VPC security-group rules rather than public internet access.

ECS autoscaling is configured using CPU and memory utilization targets.

The ECS deployment circuit breaker is configured with rollback enabled.

## 7. Database Layer

**Service:** Amazon RDS PostgreSQL

Database configuration:

| Property | Configuration |
|---|---|
| Engine | PostgreSQL |
| Instance class | db.t4g.micro |
| Storage | 20 GB gp3 |
| Maximum storage | 100 GB |
| Deployment | Single-AZ |
| Public accessibility | Disabled |
| Encryption | Enabled |
| Backup retention | 1 day |
| Database name | appdb |

Database credentials are managed through AWS Secrets Manager.

The database accepts connections only through the configured security-group rules.

Both Lambda and ECS have authorized database connectivity.

## 8. Network Architecture

**Service:** Amazon VPC

VPC CIDR:

`10.0.0.0/16`

Private subnets:

- `10.0.2.0/24`
- `10.0.3.0/24`

The application resources are deployed in private subnets.

Network controls include:

- Private subnet placement.
- Security-group-based traffic restrictions.
- S3 Gateway VPC Endpoint.
- ECR API and ECR Docker interface endpoints.
- CloudWatch Logs interface endpoint.
- Secrets Manager interface endpoint.

The current network stack does not use a NAT Gateway or Internet Gateway.

## 9. Monitoring

**Service:** Amazon CloudWatch

Monitoring covers:

- Lambda invocations, errors, and duration.
- ECS CPU and memory utilization.
- RDS CPU, connections, storage, and memory.
- AppSync errors and latency.
- ALB unhealthy targets.

CloudWatch alarms are configured for selected infrastructure and application metrics.

Amazon SNS is used for configured alarm notifications.

## 10. Deployment Architecture

**Service:** GitHub Actions

The CI/CD workflow:

1. Checks out the source code.
2. Installs dependencies.
3. Runs backend tests and validation.
4. Runs ECS server tests and type checking.
5. Runs frontend tests, linting, and production build.
6. Authenticates to AWS using GitHub OIDC.
7. Deploys the backend using AWS SAM.
8. Builds and pushes the Apollo Docker image to ECR.
9. Updates the ECS service through CloudFormation.
10. Builds and uploads the frontend to S3.
11. Invalidates CloudFront cache.

## 11. Request Flow

### Frontend request

1. A user opens the CloudFront application URL.
2. CloudFront retrieves frontend assets from private S3.
3. React renders the application.

### User CRUD request

1. React sends a GraphQL request to AppSync.
2. AppSync invokes the appropriate Lambda resolver.
3. Lambda connects to RDS or the internal Apollo GraphQL server, depending on the operation.
4. The resolver returns the response to AppSync.
5. React updates the interface.

### Server statistics request

1. React requests server statistics through AppSync.
2. The Lambda resolver communicates with the internal ALB.
3. The ALB forwards the request to ECS Fargate.
4. Apollo Server retrieves database-backed statistics.
5. The response returns to the frontend through AppSync.

## 12. Infrastructure as Code

CloudFormation templates are maintained in the `infrastructure/` directory:

| Template | Responsibility |
|---|---|
| `network.yaml` | VPC, subnets, security groups, endpoints |
| `ecs.yaml` | ECS cluster, task definition, ALB, service, scaling |
| `frontend.yaml` | S3 bucket and CloudFront |
| `cicd.yaml` | CI/CD-related AWS resources |

The serverless backend is defined through `backend/template.yaml`.

---

**Architecture status:** The main application infrastructure and deployment pipeline have been deployed successfully. ECS automatic rollback is configured, but an actual rollback simulation has not been performed.