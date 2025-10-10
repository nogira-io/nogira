#!/bin/sh
set -e

echo "Injecting runtime env vars for NoGira UI..."

cat > /app/dist/env-config.js << 'ENVEOF'
window._env_ = {
  REACT_APP_API_BASE_URL: "${REACT_APP_API_BASE_URL}",
  REACT_APP_APP_NAME: "${REACT_APP_APP_NAME}",
  REACT_APP_VERSION: "${REACT_APP_VERSION}",
  REACT_APP_ENVIRONMENT: "${REACT_APP_ENVIRONMENT}"
};
ENVEOF

envsubst < /app/dist/env-config.js > /tmp/env-config.js
mv /tmp/env-config.js /app/dist/env-config.js

echo "Env injection complete."

