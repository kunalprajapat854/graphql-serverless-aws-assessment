# Database Documentation

## 1. Overview

The project uses Amazon RDS PostgreSQL as its relational database.

The database is accessed by two application components:

- AWS Lambda resolver functions.
- Apollo GraphQL server running on Amazon ECS Fargate.

Both components connect to the database through private VPC networking.

## 2. Database Configuration

| Property | Configuration |
|---|---|
| Database engine | PostgreSQL |
| Instance class | db.t4g.micro |
| Storage type | gp3 |
| Allocated storage | 20 GB |
| Maximum storage | 100 GB |
| Database name | appdb |
| Master username | dbadmin |
| Public accessibility | Disabled |
| Deployment | Single-AZ |
| Encryption | Enabled |
| Backup retention | 1 day |

**AWS Region:** `ap-south-1`

**Database endpoint:**

```text
gqlassess-db.cxy6m88yye3r.ap-south-1.rds.amazonaws.com
```

The database is deployed in private subnets.

## 3. Database Architecture

```mermaid
flowchart TD
    API[AWS AppSync]
    L[AWS Lambda Resolvers]
    ECS[Amazon ECS Fargate]
    ALB[Internal Application Load Balancer]
    DB[(Amazon RDS PostgreSQL)]
    SM[AWS Secrets Manager]

    API --> L
    L --> DB
    L --> ALB
    ALB --> ECS
    ECS --> DB

    SM -. Database credentials .-> L
    SM -. Database credentials .-> ECS
```

## 4. Database Connectivity

The application uses PostgreSQL connections over TCP port `5432`.

Authorized application components:

- Lambda security group.
- ECS security group.

The RDS security group restricts inbound database access to these authorized security groups.

The database does not accept direct public internet connections.

## 5. Credential Management

The RDS master password is managed through AWS Secrets Manager.

The RDS configuration uses:

`ManageMasterUserPassword: true`

Application components retrieve the credentials through their configured AWS permissions and environment settings.

Never commit database passwords or Secrets Manager values to Git.

## 6. TLS Configuration

The application uses the AWS RDS CA certificate bundle to validate PostgreSQL server certificates.

TLS verification is enabled with:

```typescript
ssl: {
  ca: rdsCa,
  rejectUnauthorized: true
}
```

The certificate bundle is maintained in the GraphQL server project:

```text
graphql-server/certs/global-bundle.pem
```

The Lambda backend uses its corresponding embedded CA bundle.

This configuration helps protect database connections against untrusted certificates.

## 7. Database Migrations

The backend contains a migration Lambda function.

The migration process is invoked through the deployed Lambda function and has been tested successfully.

The migration function is responsible for preparing the database schema required by the application.

Before production schema changes:

1. Review the migration SQL.
2. Verify database connectivity.
3. Ensure a recent backup is available.
4. Apply the migration.
5. Validate the resulting schema.
6. Test application database operations.

Avoid running destructive migrations without a recovery plan.

## 8. Application Database Access

### Lambda

Lambda resolver functions perform database operations required by GraphQL requests.

Examples include:

- Retrieving users.
- Retrieving a specific user.
- Creating users.
- Updating users.
- Deleting users.

### Apollo GraphQL Server

The ECS-hosted Apollo server uses the PostgreSQL `pg` package.

It provides database-backed server statistics, including:

- User count.
- Server hostname.
- Server time.

## 9. Backup and Recovery

RDS automated backups are configured with a one-day retention period.

For production workloads, consider:

- Increasing backup retention.
- Enabling point-in-time recovery within the retention window.
- Testing database restoration.
- Documenting recovery time and recovery point objectives.
- Considering Multi-AZ deployment for availability requirements.

## 10. Troubleshooting

| Problem | Checks |
|---|---|
| Connection timeout | Check VPC routing, subnets, and security groups |
| Authentication failure | Verify Secrets Manager credentials and database username |
| TLS certificate error | Verify CA bundle and certificate configuration |
| Too many connections | Inspect database connections and application pool settings |
| Migration failure | Review migration Lambda logs and database permissions |
| Database unavailable | Check RDS status and CloudWatch metrics |

### Useful AWS CLI Commands

Check RDS status:

```bash
aws rds describe-db-instances \
  --db-instance-identifier gqlassess-db \
  --region ap-south-1
```

Check database security-group configuration:

```bash
aws ec2 describe-security-groups \
  --group-ids sg-052a68e04bd9e79c8 \
  --region ap-south-1
```

View database-related CloudWatch metrics in the AWS Console under:

**RDS → Databases → gqlassess-db → Monitoring**

## 11. Database Security Checklist

| Control | Status |
|---|---|
| Private database deployment | Configured |
| Public accessibility disabled | Configured |
| Storage encryption | Enabled |
| Managed master credentials | Configured |
| Security-group restrictions | Configured |
| TLS certificate verification | Configured |
| Automated backups | Configured |
| Migration execution | Tested |
| Database restoration test | Pending |

---

**Note:** This document describes the deployed configuration. Database restoration and disaster-recovery procedures should be tested separately before production use.