# Operations and Monitoring Guide

## 1. Overview

This document describes the operational procedures for managing the GraphQL Serverless AWS application.

The infrastructure uses:

- AWS AppSync
- AWS Lambda
- Amazon ECS Fargate
- Amazon RDS PostgreSQL
- Application Load Balancer
- Amazon CloudWatch
- Amazon SNS
- Amazon S3
- Amazon CloudFront

**AWS Region:** `ap-south-1`

## 2. Production Application

Frontend URL:

https://d6zny25vqaelf.cloudfront.net

GraphQL API:

AWS AppSync endpoint configured in the frontend environment.

ECS service:

`gqlassess-graphql-server`

ECS cluster:

`gqlassess-cluster`

RDS instance:

`gqlassess-db`

## 3. Monitoring Architecture

Amazon CloudWatch monitors infrastructure and application performance.

```mermaid
flowchart TD
    L[AWS Lambda]
    ECS[Amazon ECS Fargate]
    RDS[Amazon RDS]
    API[AWS AppSync]
    ALB[Application Load Balancer]

    L --> CW[Amazon CloudWatch]
    ECS --> CW
    RDS --> CW
    API --> CW
    ALB --> CW

    CW --> A[CloudWatch Alarms]
    A --> SNS[Amazon SNS]
    SNS --> EMAIL[Email Notifications]
```

## 4. CloudWatch Dashboards

The project includes monitoring dashboards for major AWS components.

### Lambda Monitoring

Metrics:

- Invocations
- Errors
- Duration

Purpose:

Monitor serverless function execution and identify failures or latency increases.

### ECS Monitoring

Metrics:

- CPU utilization
- Memory utilization
- Live task count

Purpose:

Monitor container resource consumption and service availability.

### RDS Monitoring

Metrics:

- CPU utilization
- Database connections
- Free storage space
- Freeable memory

Purpose:

Monitor database performance, resource usage, and storage capacity.

### AppSync Monitoring

Metrics include:

- 4XX errors
- 5XX errors
- Latency
- Inbound message success
- Inbound message failure

Purpose:

Monitor GraphQL API health and request performance.

## 5. CloudWatch Alarms

The following custom alarms have been configured.

| Alarm | Condition |
|---|---|
| `gqlassess-rds-high-cpu` | CPU utilization above 80% |
| `gqlassess-lambda-errors` | One or more Lambda errors |
| `gqlassess-ecs-high-cpu` | CPU utilization above 80% |
| `gqlassess-ecs-high-memory` | Memory utilization above 80% |
| `gqlassess-appsync-5xx-errors` | Five or more 5XX errors |
| `gqlassess-rds-low-storage` | Free storage at or below 5 GiB |
| `gqlassess-alb-unhealthy-targets` | Unhealthy targets detected |

Alarm states:

- `OK`: Metric is within the configured threshold.
- `ALARM`: Metric breached the configured threshold.
- `INSUFFICIENT_DATA`: Not enough recent metric data is available.

An alarm in `INSUFFICIENT_DATA` does not automatically mean the application is failing.

Some ECS alarms use AWS-managed target-tracking policies. Their scale-in alarms can enter ALARM state during normal operation at minimum capacity. Do not delete or modify AWS-managed scaling alarms without reviewing the scaling policy.

## 6. ECS Service Operations

ECS cluster:

`gqlassess-cluster`

ECS service:

`gqlassess-graphql-server`

The service uses:

- AWS Fargate.
- Private subnets.
- Internal Application Load Balancer.
- Container port `4000`.
- Health endpoint `/health`.
- CPU and memory target tracking.
- Deployment circuit breaker with rollback enabled.

### Check ECS service status

```bash
aws ecs describe-services \
  --cluster gqlassess-cluster \
  --services gqlassess-graphql-server \
  --region ap-south-1
```

### List running tasks

```bash
aws ecs list-tasks \
  --cluster gqlassess-cluster \
  --service-name gqlassess-graphql-server \
  --region ap-south-1
```

### View recent ECS service events

```bash
aws ecs describe-services \
  --cluster gqlassess-cluster \
  --services gqlassess-graphql-server \
  --region ap-south-1 \
  --query 'services[0].events[:10]'
```

## 7. Lambda Operations

Lambda functions implement AppSync resolver operations.

The deployed functions use published versions and the `live` alias.

### List Lambda functions

```bash
aws lambda list-functions \
  --region ap-south-1
```

### Check a Lambda alias

```bash
aws lambda get-alias \
  --function-name FUNCTION_NAME \
  --name live \
  --region ap-south-1
```

### View Lambda logs

```bash
aws logs describe-log-streams \
  --log-group-name /aws/lambda/FUNCTION_NAME \
  --order-by LastEventTime \
  --descending \
  --region ap-south-1
```

Use the actual deployed function name and log group when executing these commands.

## 8. Database Operations

RDS instance:

`gqlassess-db`

### Check database status

```bash
aws rds describe-db-instances \
  --db-instance-identifier gqlassess-db \
  --region ap-south-1
```

### Inspect database configuration

```bash
aws rds describe-db-instances \
  --db-instance-identifier gqlassess-db \
  --region ap-south-1 \
  --query 'DBInstances[0].[DBInstanceStatus,PubliclyAccessible,StorageEncrypted,BackupRetentionPeriod]'
```

Monitor database CPU, storage, connections, and freeable memory through CloudWatch.

## 9. Deployment Operations

The preferred deployment method is the GitHub Actions workflow.

Repository:

https://github.com/kunalprajapat854/graphql-serverless-aws-assessment

Workflow:

`.github/workflows/deploy.yml`

Deployment process:

1. Push changes to `main`.
2. GitHub Actions runs automated tests.
3. The workflow authenticates to AWS using OIDC.
4. AWS SAM deploys backend resources.
5. Docker image is built and pushed to ECR.
6. CloudFormation updates the ECS service.
7. Frontend is built and uploaded to S3.
8. CloudFront cache is invalidated.

Verify the workflow before considering a deployment complete.

## 10. Rollback and Recovery

### ECS deployment rollback

The ECS service has a deployment circuit breaker configured with rollback enabled.

When an ECS deployment fails to reach a stable state, ECS can initiate rollback to the last successfully completed deployment.

The circuit breaker is configured, but an actual rollback simulation has not been performed.

### Lambda version rollback

Lambda functions use published versions and the `live` alias.

A rollback can be performed by moving the alias to a previous known-good version.

Illustrative command:

```bash
aws lambda update-alias \
  --function-name FUNCTION_NAME \
  --name live \
  --function-version PREVIOUS_VERSION \
  --region ap-south-1
```

Replace the placeholders with verified function names and published version numbers. Do not execute the command with the placeholders unchanged.

### Database recovery

Database recovery should use available RDS backups and point-in-time recovery where applicable.

Before performing recovery:

1. Identify the recovery point.
2. Confirm the required backup is available.
3. Review the impact on application connectivity.
4. Restore into an appropriate database instance.
5. Validate data and application connectivity.
6. Update application configuration if required.

## 11. Troubleshooting Guide

| Issue | Recommended action |
|---|---|
| AppSync 5XX errors | Inspect resolver configuration and Lambda logs |
| Lambda timeout | Check database connectivity and internal ALB connectivity |
| ECS task unhealthy | Inspect task logs, health endpoint, and target-group health |
| RDS connection failure | Verify security groups, credentials, and database status |
| High database connections | Review application connection pool configuration |
| High ECS CPU or memory | Inspect task metrics and application logs |
| Frontend changes not visible | Check S3 upload and CloudFront invalidation |
| CI/CD deployment failure | Inspect GitHub Actions logs and CloudFormation events |
| OIDC authentication failure | Review IAM trust policy and GitHub repository identity |

## 12. Operational Best Practices

- Review CloudWatch alarms regularly.
- Monitor ECS task health.
- Review RDS storage and connection usage.
- Keep database backups and recovery procedures current.
- Maintain previous working container image versions.
- Review failed GitHub Actions runs.
- Regularly update application dependencies.
- Review IAM permissions periodically.
- Test recovery procedures in a controlled environment.
- Avoid manual production changes that conflict with CloudFormation-managed resources.

## 13. Operational Validation Status

| Capability | Status |
|---|---|
| Application deployment | Successful |
| GitHub Actions CI/CD | Successful |
| ECS health checks | Configured and target health verified |
| ECS autoscaling | Configured |
| ECS deployment circuit breaker | Configured |
| Lambda published versions and aliases | Verified |
| CloudWatch dashboards | Created |
| CloudWatch alarms | Configured |
| SNS notification setup | Configured for selected alarms |
| ECS rollback simulation | Not performed |
| RDS restore simulation | Not performed |

---

**Operations note:** Monitoring and recovery configurations are in place. Actual disaster-recovery and rollback exercises should be performed before relying on them for production recovery.