# CI/CD Documentation

## 1. Overview

The project uses GitHub Actions to automate testing, validation, and deployment to AWS.

The pipeline separates testing from deployment to ensure that application changes pass validation before reaching AWS.

**Repository:**  
https://github.com/kunalprajapat854/graphql-serverless-aws-assessment

**Deployment branch:** `main`

**AWS Region:** `ap-south-1`

## 2. CI/CD Architecture

```mermaid
flowchart TD
    A[Developer Pushes Code] --> B[GitHub Repository]
    B --> C[GitHub Actions]
    C --> D[Backend Tests and Lint]
    D --> E[ECS GraphQL Server Tests]
    E --> F[Frontend Tests and Build]
    F --> G{All Checks Passed?}
    G -->|No| H[Stop Pipeline]
    G -->|Yes| I[Authenticate Using OIDC]
    I --> J[Deploy Backend Using SAM]
    J --> K[Build Docker Image]
    K --> L[Push Image to Amazon ECR]
    L --> M[Deploy ECS Using CloudFormation]
    M --> N[Build Frontend]
    N --> O[Upload to Amazon S3]
    O --> P[Invalidate CloudFront Cache]
```

## 3. Workflow Location

The GitHub Actions workflow is maintained at:

```text
.github/workflows/deploy.yml
```

Workflow name:

`CI/CD - GraphQL Serverless AWS`

The workflow runs on pushes and pull requests targeting `main`.

Deployment is restricted to pushes to `main`, after the test job succeeds.

## 4. Testing Stage

The test job validates three application components.

### Backend

```bash
npm ci
npm test
npm run lint
```

Validation includes automated tests and TypeScript type checking.

### ECS GraphQL Server

```bash
npm ci
npm test
npm run typecheck
```

The tests validate the Apollo GraphQL server and its database-backed statistics functionality.

### Frontend

```bash
npm ci
npm test
npm run lint
npm run build
```

The frontend pipeline validates application tests, linting, and production compilation.

## 5. AWS Authentication Using GitHub OIDC

GitHub Actions authenticates to AWS using OpenID Connect.

AWS IAM role:

`gqlassess-github-actions-deploy`

Role ARN:

```text
arn:aws:iam::065148797582:role/gqlassess-github-actions-deploy
```

The workflow uses:

```yaml
- name: Configure AWS credentials using OIDC
  uses: aws-actions/configure-aws-credentials@v6
  with:
    role-to-assume: arn:aws:iam::065148797582:role/gqlassess-github-actions-deploy
    aws-region: ap-south-1
```

Benefits:

- No permanent AWS access keys required in GitHub Actions.
- Temporary credentials are issued through role assumption.
- IAM trust policy restricts the authorized repository and branch.
- Deployment permissions are controlled through IAM.

## 6. Backend Deployment

The backend is deployed using AWS SAM.

The pipeline:

1. Installs the AWS SAM CLI.
2. Builds the SAM application.
3. Deploys Lambda functions and AppSync resources.
4. Uses CloudFormation outputs for required deployment configuration.

The Apollo GraphQL server's internal ALB hostname is supplied to the backend deployment.

## 7. ECS Deployment

The pipeline builds a Docker image for the Apollo GraphQL server.

The image is built for:

`linux/amd64`

The workflow:

1. Authenticates to Amazon ECR.
2. Builds the Docker image.
3. Tags the image using the GitHub commit SHA.
4. Pushes the image to ECR.
5. Deploys the ECS CloudFormation stack.
6. Waits for the ECS service to become stable.

ECS deployment configuration includes a deployment circuit breaker with rollback enabled.

## 8. Frontend Deployment

The frontend is built using Vite.

The pipeline retrieves the required configuration from CloudFormation outputs.

It then:

1. Builds the React application.
2. Synchronizes static assets to the S3 bucket.
3. Applies long-lived immutable caching to versioned assets.
4. Uploads `index.html` with no-cache headers.
5. Creates a CloudFront invalidation.

Production frontend:

https://d6zny25vqaelf.cloudfront.net

## 9. GitHub Actions Runtime

The workflow uses Node.js 22 for application builds.

The GitHub Actions references were upgraded to Node.js 24-compatible releases:

| Action | Version |
|---|---|
| actions/checkout | v7 |
| actions/setup-node | v7 |
| aws-actions/configure-aws-credentials | v6 |

These action versions run using the newer GitHub Actions Node.js runtime while the application continues to use Node.js 22.

## 10. Deployment Verification

The latest verified deployment completed successfully after the temporary OIDC debugging step was removed and the action versions were upgraded.

Verified results:

- Backend test job passed.
- ECS GraphQL server test job passed.
- Frontend test and build job passed.
- AWS OIDC authentication succeeded.
- Backend deployment completed.
- Docker image build and ECR push completed.
- ECS service deployment completed.
- Frontend S3 synchronization completed.
- CloudFront invalidation completed.

## 11. Troubleshooting

| Issue | Recommended checks |
|---|---|
| OIDC authentication failure | Review IAM trust policy, repository identity, branch, and audience |
| SAM deployment failure | Review SAM logs, CloudFormation events, and IAM permissions |
| ECR push failure | Check repository permissions and image authentication |
| ECS deployment failure | Inspect ECS service events and task logs |
| ECS service does not stabilize | Check container health endpoint and target-group health |
| Frontend build failure | Check npm dependencies, TypeScript errors, and environment configuration |
| CloudFront stale content | Verify invalidation status and cache-control headers |

## 12. Operational Recommendations

- Protect the `main` branch.
- Require successful tests before merging.
- Review IAM deployment permissions regularly.
- Keep GitHub Actions versions updated.
- Monitor failed workflow runs.
- Avoid committing secrets or local environment files.
- Review CloudFormation changes before production deployment.
- Retain previous working container image tags for recovery.

## 13. CI/CD Status

| Capability | Status |
|---|---|
| GitHub Actions workflow | Deployed |
| Automated backend tests | Passing |
| ECS server tests | Passing |
| Frontend tests and build | Passing |
| AWS OIDC authentication | Verified |
| SAM backend deployment | Successful |
| ECR image deployment | Successful |
| ECS service deployment | Successful |
| S3 frontend deployment | Successful |
| CloudFront invalidation | Successful |
| Node.js 24-compatible action upgrade | Successful |

---

**Deployment status:** The CI/CD pipeline has completed successfully with the upgraded GitHub Actions versions.