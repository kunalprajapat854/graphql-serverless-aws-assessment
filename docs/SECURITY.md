# Security Documentation

## 1. Overview

The GraphQL Serverless AWS Assessment implements multiple security controls across application, infrastructure, networking, and deployment layers.

Security is based on:

- Least-privilege IAM permissions.
- Private network architecture.
- Managed database credentials.
- Encrypted database storage.
- TLS-secured database connections.
- GitHub OIDC authentication.
- Restricted security-group access.
- Private S3 origin access through CloudFront.

## 2. Identity and Access Management (IAM)

AWS IAM controls access to AWS services and resources.

The project uses separate IAM roles for different workloads.

### GitHub Actions Deployment Role

GitHub Actions assumes an AWS IAM role using OpenID Connect (OIDC).

Role:

`gqlassess-github-actions-deploy`

ARN:

`arn:aws:iam::065148797582:role/gqlassess-github-actions-deploy`

Benefits:

- No long-lived AWS access keys stored in GitHub.
- Temporary AWS credentials.
- Trust policy restricts the authorized GitHub repository and branch.
- Deployment permissions are defined through an IAM policy.

### Lambda Execution Role

Lambda execution roles provide permissions required by resolver functions.

These permissions support:

- CloudWatch logging.
- Access to required AWS resources.
- Database secret retrieval where configured.
- VPC networking operations.

### ECS Task Roles

ECS uses separate execution and task roles.

The execution role supports container startup and retrieving required secrets.

The task role provides permissions required by the running application.

## 3. GitHub OIDC Security

GitHub Actions authenticates to AWS through the GitHub OIDC identity provider.

The workflow uses:

`aws-actions/configure-aws-credentials`

The deployment role trust policy restricts access using the repository and branch identity.

The workflow requests temporary credentials rather than using permanent AWS access keys.

This reduces the risk of credential exposure through repository secrets.

## 4. Network Security

The application uses an Amazon VPC with CIDR:

`10.0.0.0/16`

Application workloads are deployed in private subnets.

### Security Group Rules

| Resource | Allowed inbound traffic |
|---|---|
| Internal ALB | HTTP port 80 from Lambda security group |
| ECS Fargate | TCP port 4000 from ALB security group |
| RDS PostgreSQL | TCP port 5432 from authorized Lambda and ECS security groups |
| VPC endpoints | HTTPS port 443 from authorized application security groups |

Security groups restrict access based on resource relationships rather than allowing unrestricted public access.

### Private Network Design

- RDS is not publicly accessible.
- ECS tasks do not receive public IP addresses.
- The ALB is internal.
- Private subnet resources use configured VPC endpoints for supported AWS service connectivity.
- No NAT Gateway or Internet Gateway is deployed in the current network stack.

## 5. Database Security

Amazon RDS PostgreSQL is configured with:

- Public accessibility disabled.
- Storage encryption enabled.
- Managed master credentials through AWS Secrets Manager.
- Security-group-based connection restrictions.
- Private subnet deployment.
- Automated backups with one-day retention.

### Database TLS

The application verifies PostgreSQL TLS certificates.

The AWS RDS CA bundle is used for certificate verification.

The PostgreSQL client configuration uses:

`rejectUnauthorized: true`

This ensures that untrusted database certificates are rejected.

## 6. Secrets Management

AWS Secrets Manager manages the RDS master credentials.

ECS retrieves the required database secret through its execution role.

Sensitive configuration should not be committed to Git.

The frontend's local `.env.local` file is ignored by Git.

The production frontend uses the AppSync API configuration supplied during the CI/CD build.

**Important:** AppSync API key authentication is currently enabled. API keys are not equivalent to user identity authentication and should be treated as credentials that require controlled exposure, rotation, and expiration.

## 7. S3 and CloudFront Security

The frontend is hosted in a private S3 bucket.

CloudFront uses Origin Access Control (OAC) to access the S3 origin.

Security controls include:

- Private S3 bucket.
- CloudFront OAC.
- HTTPS delivery.
- Restricted origin access.
- No direct public S3 website access.

## 8. Container Security

The Apollo GraphQL server uses a multi-stage Docker build.

The container:

- Runs as a non-root user.
- Uses a dedicated application directory.
- Uses a defined application port.
- Includes the required RDS CA bundle.
- Is stored in Amazon ECR.

The ECS service runs in private subnets.

## 9. CI/CD Security

The deployment pipeline uses:

- GitHub repository access controls.
- GitHub Actions OIDC.
- IAM role assumption.
- Separate test and deployment jobs.
- Restricted deployment permissions.
- No long-lived AWS access keys in the workflow.

The deployment process runs automated tests before deploying changes.

## 10. Security Recommendations

The following improvements should be considered for a production environment:

1. Replace public AppSync API key authentication with Amazon Cognito or another appropriate identity provider when authenticated users are required.
2. Review IAM policies regularly and remove unused permissions.
3. Enable and verify CloudTrail audit logging.
4. Enable appropriate ECR image scanning and vulnerability remediation.
5. Consider Multi-AZ RDS deployment for higher availability.
6. Review RDS backup retention and recovery requirements.
7. Rotate database credentials according to an operational policy.
8. Review CloudFront security headers and WAF requirements.
9. Restrict API key exposure and configure appropriate expiration and rotation.
10. Review dependency vulnerabilities regularly.

## 11. Security Validation Status

| Security control | Status |
|---|---|
| Private RDS | Configured |
| RDS encryption | Configured |
| Secrets Manager credentials | Configured |
| Database TLS verification | Configured |
| GitHub OIDC authentication | Tested successfully |
| Private ECS service | Configured |
| Internal ALB | Configured |
| S3 CloudFront OAC | Configured |
| IAM least-privilege review | Final review pending |
| Actual ECS rollback simulation | Not performed |

---

**Security note:** Configuration does not automatically prove every security control has been independently tested. Production readiness requires periodic validation, monitoring, and security reviews.