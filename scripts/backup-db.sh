#!/bin/bash
# Database Backup Script
# Run this as a cron job or GitHub Action for automated backups
#
# Required environment variables:
# - DATABASE_URL: MySQL connection string
# - AWS_ACCESS_KEY_ID: AWS credentials
# - AWS_SECRET_ACCESS_KEY: AWS credentials
# - S3_BACKUP_BUCKET: S3 bucket name (e.g., tradehook-backups)
#
# Usage: ./backup-db.sh

set -e

# Parse DATABASE_URL
# Format: mysql://user:pass@host:port/database
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL is not set"
  exit 1
fi

# Extract components from DATABASE_URL
DB_USER=$(echo $DATABASE_URL | sed -n 's|mysql://\([^:]*\):.*|\1|p')
DB_PASS=$(echo $DATABASE_URL | sed -n 's|mysql://[^:]*:\([^@]*\)@.*|\1|p')
DB_HOST=$(echo $DATABASE_URL | sed -n 's|mysql://[^@]*@\([^:]*\):.*|\1|p')
DB_PORT=$(echo $DATABASE_URL | sed -n 's|mysql://[^:]*:[^@]*@[^:]*:\([0-9]*\)/.*|\1|p')
DB_NAME=$(echo $DATABASE_URL | sed -n 's|mysql://[^/]*/\([^?]*\).*|\1|p')

# Validate parsed values
if [ -z "$DB_USER" ] || [ -z "$DB_PASS" ] || [ -z "$DB_HOST" ] || [ -z "$DB_NAME" ]; then
  echo "ERROR: Could not parse DATABASE_URL"
  exit 1
fi

# Set defaults
DB_PORT=${DB_PORT:-3306}
S3_BACKUP_BUCKET=${S3_BACKUP_BUCKET:-tradehook-backups}

# Generate timestamp
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backup_${DATE}.sql.gz"

echo "Starting backup at $(date)"
echo "Database: $DB_NAME on $DB_HOST:$DB_PORT"

# Create backup
mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASS" \
  --single-transaction \
  --routines \
  --triggers \
  "$DB_NAME" | gzip > "/tmp/$BACKUP_FILE"

echo "Backup created: $BACKUP_FILE ($(du -h /tmp/$BACKUP_FILE | cut -f1))"

# Upload to S3 if AWS credentials are available
if [ -n "$AWS_ACCESS_KEY_ID" ] && [ -n "$AWS_SECRET_ACCESS_KEY" ]; then
  echo "Uploading to S3..."
  aws s3 cp "/tmp/$BACKUP_FILE" "s3://$S3_BACKUP_BUCKET/daily/$BACKUP_FILE"
  echo "Uploaded to s3://$S3_BACKUP_BUCKET/daily/$BACKUP_FILE"
  
  # Clean up old backups (keep last 30 days)
  echo "Cleaning up old backups..."
  CUTOFF_DATE=$(date -d "-30 days" +%Y%m%d)
  aws s3 ls "s3://$S3_BACKUP_BUCKET/daily/" | while read -r line; do
    FILE_DATE=$(echo "$line" | awk '{print $4}' | grep -oP '\d{8}' | head -1)
    if [ -n "$FILE_DATE" ] && [ "$FILE_DATE" -lt "$CUTOFF_DATE" ]; then
      FILE_NAME=$(echo "$line" | awk '{print $4}')
      echo "Deleting old backup: $FILE_NAME"
      aws s3 rm "s3://$S3_BACKUP_BUCKET/daily/$FILE_NAME"
    fi
  done
else
  echo "AWS credentials not set, skipping S3 upload"
  echo "Backup saved locally: /tmp/$BACKUP_FILE"
fi

# Clean up local file
rm -f "/tmp/$BACKUP_FILE"

echo "Backup completed at $(date)"
