#!/bin/sh
# Entrypoint of the Certo image: prepares the environment, then runs CMD as the
# unprivileged nextjs user (uid 1001).
set -e

# The template artwork ships with the image in /app/media-bundled. /app/media is
# normally a volume that also holds uploads, and Docker only fills a volume from
# the image when the volume is first created. Copy the bundled files in on every
# start so that artwork added or changed in a release reaches existing volumes.
if [ "$(id -u)" = "0" ]; then
  mkdir -p /app/media
  cp -R /app/media-bundled/. /app/media/
  # Volumes written by an earlier container that ran as root (for example a
  # previous Nixpacks deployment) are root-owned; the app must be able to write.
  chown -R nextjs:nodejs /app/media
  set -- su-exec nextjs "$@"
elif ! cp -R /app/media-bundled/. /app/media/ 2>/dev/null; then
  echo "warning: could not copy the bundled artwork into /app/media; it must be writable by uid $(id -u)" >&2
fi

# PUBLIC_URL is written into every credential that gets issued, so drop a
# trailing slash instead of issuing credentials with "//" in their URLs.
if [ -n "$PUBLIC_URL" ]; then
  PUBLIC_URL="${PUBLIC_URL%/}"
  export PUBLIC_URL
fi

exec "$@"
