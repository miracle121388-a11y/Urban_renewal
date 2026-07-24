#!/bin/sh
set -eu

mkdir -p /data/database /data/uploads /data/generated

envsubst '${PORT}' \
  < /etc/nginx/templates/urbantwin.conf.template \
  > /etc/nginx/conf.d/default.conf

exec /usr/bin/supervisord -c /etc/supervisor/supervisord.conf
