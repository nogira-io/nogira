# Database Troubleshooting Guide

This document provides step-by-step instructions for resolving common database issues in NoGira, particularly when tables are missing or data is not properly seeded.

## Common Issues

### 1. Missing Tables Error
**Error:** `The table 'public.ActivityStatus' does not exist in the current database`

**Cause:** Database schema is out of sync with Prisma schema definition.

### 2. Empty Database Scenario
**Error:** `Invalid prisma.instanceSettings.findUnique() invocation: The table 'public.InstanceSettings' does not exist`

**Cause:** Database was recreated/cleared but migrations weren't applied properly.

## Manual Database Fix Steps

### Prerequisites
- Docker containers running (`nogira-core`, `parksphere-database`)
- Access to the nogira-handbook directory
- Valid DATABASE_URL for local environment

### Step 1: Verify Current Database State

```bash
# Check what tables exist
docker exec parksphere-database psql -U u_nogira -d db_nogira -c "\dt"

# Check specific table counts
docker exec parksphere-database psql -U u_nogira -d db_nogira -c "
SELECT 'ActivityStatus' as table_name, COUNT(*) as count FROM \"ActivityStatus\" 
UNION ALL SELECT 'ActivityType', COUNT(*) FROM \"ActivityType\" 
UNION ALL SELECT 'InstanceSettings', COUNT(*) FROM \"InstanceSettings\" 
ORDER BY table_name;
"
```

### Step 2: Check Prisma Migration Status

```bash
# Check migration status
docker run --rm --network host \
  -e DATABASE_URL="postgresql://u_nogira:nogira_pass@localhost:5432/db_nogira" \
  -w /app nogira-core:local \
  sh -c "npx prisma migrate status"
```

### Step 3: Sync Database Schema

**Important:** Use `prisma db push --accept-data-loss` to sync schema, NOT `prisma migrate reset --accept-data-loss`

```bash
# Sync schema with database (creates missing tables)
docker run --rm --network host \
  -e DATABASE_URL="postgresql://u_nogira:nogira_pass@localhost:5432/db_nogira" \
  -w /app nogira-core:local \
  sh -c "npx prisma db push --accept-data-loss"
```

**Expected Output:**
```
🚀 Your database is now in sync with your Prisma schema. Done in XXXms
```

### Step 4: Manual Data Seeding

If the bootstrap process skips seeding (shows "Instance already initialized"), run seed scripts manually:

#### 4.1 Seed ActivityStatus Data

```bash
docker exec nogira-core node -e "
(async () => {
  try {
    const { seedActivityStatuses } = await import('/app/dist/seed-activity-statuses.js');
    await seedActivityStatuses();
    console.log('ActivityStatus seeding completed successfully');
  } catch (err) {
    console.error('ActivityStatus seeding failed:', err.message);
  }
})();
"
```

**Expected Output:**
```
Seeding default Activity Statuses...
✓ Created/verified status: To Do (TODO)
✓ Created/verified status: Open (OPEN)
✓ Created/verified status: In Progress (IN_PROGRESS)
...
Activity Statuses seeding completed.
```

#### 4.2 Seed System Fields

```bash
docker exec nogira-core node -e "
(async () => {
  try {
    const { seedSystemFields } = await import('/app/dist/seed-system-fields.js');
    await seedSystemFields();
    console.log('System fields seeding completed successfully');
  } catch (err) {
    console.error('System fields seeding failed:', err.message);
  }
})();
"
```

#### 4.3 Seed Field Schemes

```bash
docker exec nogira-core node -e "
(async () => {
  try {
    const { seedFieldSchemes } = await import('/app/dist/seed-field-schemes.js');
    await seedFieldSchemes();
    console.log('Field schemes seeding completed successfully');
  } catch (err) {
    console.error('Field schemes seeding failed:', err.message);
  }
})();
"
```

### Step 5: Verify Final State

```bash
# Check all table counts
docker exec parksphere-database psql -U u_nogira -d db_nogira -c "
SELECT 'ActivityStatus' as table_name, COUNT(*) as count FROM \"ActivityStatus\" 
UNION ALL SELECT 'ActivityType', COUNT(*) FROM \"ActivityType\" 
UNION ALL SELECT 'FieldScheme', COUNT(*) FROM \"FieldScheme\" 
UNION ALL SELECT 'FieldDefinition', COUNT(*) FROM \"FieldDefinition\" 
UNION ALL SELECT 'InstanceSettings', COUNT(*) FROM \"InstanceSettings\" 
UNION ALL SELECT 'User', COUNT(*) FROM \"User\" 
ORDER BY table_name;
"
```

**Expected Final State:**
```
    table_name    | count 
------------------+-------
 ActivityStatus   |    13
 ActivityType     |    17
 FieldDefinition  |     4
 FieldScheme      |     5
 InstanceSettings |     1
 User             |     1
```

### Step 6: Verify Container Health

```bash
# Check container logs
docker logs nogira-core --tail 10

# Expected: No errors, shows "✅ NoGira core listening on 4000"
```

## CI/CD Script Issues Fixed

### Environment File Loading
- **Local environment:** Use `.env.example`
- **Dev environment:** Use `.env.development`
- **Removed:** `LOCAL_DATABASE_URL` complexity

### Prisma Command Issues
- **Fixed:** `prisma migrate reset --accept-data-loss` (invalid flag)
- **Correct:** `prisma migrate reset --force` (no data loss flag)
- **Correct:** `prisma db push --accept-data-loss` (data loss flag valid)

### SSH Heredoc Issues
- **Fixed:** Complex nested quotes in SSH commands
- **Added:** Proper heredoc syntax with `<<EOF`
- **Added:** `set -e` for error handling in remote commands

## Key Technical Notes

### Database URL Configuration
- **Local:** `postgresql://u_nogira:nogira_pass@localhost:5432/db_nogira`
- **Docker Network:** Use `--network host` for localhost access
- **Container Access:** Use `host.docker.internal:5432` from inside containers

### ES Module Handling
- **Issue:** `require()` doesn't work with ES modules
- **Solution:** Use dynamic imports `await import('/app/dist/seed-file.js')`
- **Pattern:** Wrap in async IIFE for proper execution

### Seeding Order
1. System fields (creates field definitions)
2. Field schemes (references field definitions)
3. Activity types (basic workflow types)
4. Activity statuses (workflow states)

## Troubleshooting Tips

### If Seeding Still Fails
1. Check if container has latest schema: `docker-compose restart nogira-core`
2. Verify Prisma client is regenerated: Look for "Generated Prisma Client" in logs
3. Check database connectivity: `docker exec parksphere-database pg_isready`

### If Tables Still Missing
1. Verify schema file is correct: Check `prisma/schema.prisma`
2. Force schema regeneration: `npx prisma generate`
3. Check migration files: `ls prisma/migrations/`

### If Bootstrap Skips Seeding
1. Check instance initialization flag in database
2. Manually run seed scripts as documented above
3. Consider resetting instance flag if needed

## Prevention

To prevent these issues in the future:

1. **Always use CI/CD script** for database operations
2. **Test with empty database** before deploying
3. **Verify environment files** are correctly configured
4. **Run full seeding process** after schema changes
5. **Document any manual fixes** for future reference

---

**Last Updated:** October 16, 2025  
**Tested With:** NoGira v0.1.0, Prisma v5.22.0, PostgreSQL 14
