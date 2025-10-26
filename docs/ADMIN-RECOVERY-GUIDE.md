# NoGira Admin Recovery Guide

This guide covers industry-standard approaches for admin user recovery when you've lost access to your NoGira instance.

## 🚨 Emergency Recovery Methods

### Method 1: Emergency Admin Script (Recommended)
**Industry Standard**: Used by Docker, Kubernetes, GitLab, and most self-hosted tools.

```bash
# Local execution
cd nogira/nogira-core
npm run build
npm run emergency-admin

# Docker execution
docker exec nogira-core node dist/emergency-admin.js

# Direct execution
node dist/emergency-admin.js
```

**What it does:**
- Creates a new SYSTEM_ADMIN user with random credentials
- Displays credentials in console
- Safe to run multiple times (won't create duplicates)

### Method 2: Environment Variable Recovery
**Industry Standard**: Used by Grafana, Prometheus, and monitoring tools.

```bash
# Set environment variables and restart
export EMERGENCY_ADMIN_EMAIL="admin@example.com"
export EMERGENCY_ADMIN_PASSWORD="SecurePass123!"

# Then restart the service
docker-compose restart nogira-core
# or
npm start
```

**What it does:**
- Creates admin user on startup if env vars are set
- Only creates if user doesn't already exist
- Credentials are from your environment variables

### Method 3: Database Direct Access
**Industry Standard**: Used by WordPress, Drupal, and many CMS platforms.

```sql
-- Connect to PostgreSQL and run:
INSERT INTO "User" (id, email, password, "emailVerified", "globalRole", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid(),
  'admin@example.com',
  '$2b$10$YourHashedPasswordHere',
  true,
  'SYSTEM_ADMIN',
  NOW(),
  NOW()
);

-- You'll need to hash the password first using bcrypt
```

## 🔐 Security Best Practices

### ✅ Recommended Approaches:
1. **Emergency Script**: Most secure, no credentials in logs
2. **Environment Variables**: Good for containerized deployments
3. **Database Access**: Last resort, requires DB access

### ⚠️ Security Considerations:
- **Emergency Script**: Secure the script file (chmod 600)
- **Environment Variables**: Don't commit to version control
- **Database Access**: Requires direct database access
- **All Methods**: Remove emergency admin after regaining access

## 🛠️ Implementation Details

### Emergency Admin Script Features:
- ✅ Generates random 8-char email + `@nogira.local`
- ✅ Generates random 12-char password with special chars
- ✅ Creates SYSTEM_ADMIN role
- ✅ Links to Local directory
- ✅ Safe to run multiple times
- ✅ No dependencies on existing users

### Environment Variable Recovery Features:
- ✅ Uses provided email/password
- ✅ Only creates if user doesn't exist
- ✅ Works on every startup
- ✅ Container-friendly

## 📋 Recovery Checklist

When you've lost admin access:

1. **Try Emergency Script** (Method 1)
   ```bash
   docker exec nogira-core node dist/emergency-admin.js
   ```

2. **Try Environment Variables** (Method 2)
   ```bash
   EMERGENCY_ADMIN_EMAIL=admin@example.com EMERGENCY_ADMIN_PASSWORD=SecurePass123! docker-compose restart nogira-core
   ```

3. **Try Database Access** (Method 3)
   - Connect to PostgreSQL
   - Run SQL to create admin user
   - Hash password with bcrypt

4. **After Recovery:**
   - ✅ Login with new admin credentials
   - ✅ Reset password for your main admin account
   - ✅ Delete emergency admin user
   - ✅ Remove environment variables
   - ✅ Secure the emergency script file

## 🔧 Troubleshooting

### Script Not Working:
- Check if database is accessible
- Verify Prisma connection
- Check container logs for errors

### Environment Variables Not Working:
- Ensure variables are set before startup
- Check if user already exists
- Verify container environment

### Database Access Issues:
- Verify PostgreSQL connection
- Check if User table exists
- Ensure proper password hashing

## 📚 Industry References

- **Docker**: Uses emergency admin scripts
- **Kubernetes**: Environment variable approach
- **GitLab**: CLI-based recovery commands
- **Grafana**: Environment variable admin creation
- **WordPress**: Database direct access method

## 🎯 Recommendation

**For NoGira, I recommend Method 1 (Emergency Script)** because:
- ✅ Most secure (no credentials in environment)
- ✅ Industry standard for self-hosted tools
- ✅ Works offline
- ✅ Easy to use and understand
- ✅ Safe to run multiple times

The environment variable method (Method 2) is a good backup for containerized deployments.

