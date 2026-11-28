#!/usr/bin/env sh
# The site to a server that runs Sluurp (the NUC, as sluurp.org is): the site as committed (git archive of HEAD),
# unpacked as its own system user (ooidget-website), served by the server's Sluurp on 127.0.0.1:8097 with Caddy in
# front for ooidget.org. The first run sets the server up; later runs replace the site and restart it.
#
#   ./deploy.sh user@host.example
set -eu
host=${1:?usage: ./deploy.sh user@host}
cd "$(dirname "$0")"

git diff --quiet HEAD || echo "note: uncommitted changes are not deployed"
# The committed files, and the packages the server renders the .tsx pages with (React, Twist), installed here.
[ -d node_modules ] || bun install --frozen-lockfile
rm -rf /tmp/ooidget-website && mkdir -p /tmp/ooidget-website
git archive --format=tar HEAD | tar x -C /tmp/ooidget-website
cp -r node_modules /tmp/ooidget-website/
tar czf /tmp/ooidget-website.tar.gz -C /tmp/ooidget-website .
echo "deploying $(git log -1 --format="%h %s")"
scp -q /tmp/ooidget-website.tar.gz "$host:/tmp/ooidget-website.tar.gz"
scp -q deploy/ooidget-website.service "$host:/tmp/ooidget-website.service"

ssh "$host" 'set -e
  user=ooidget-website
  id "$user" >/dev/null 2>&1 || sudo useradd --system --home-dir /srv/sluurp/home/$user --create-home --shell /usr/sbin/nologin --user-group "$user"
  [ -d /srv/sluurp/data-ooidget ] || sudo install -d -o "$user" -g "$user" -m 750 /srv/sluurp/data-ooidget
  cd /srv/sluurp/apps
  sudo rm -rf ooidget.next && sudo install -d -o "$user" -g "$user" -m 750 ooidget.next ooidget.next/website
  sudo -u "$user" tar xzf /tmp/ooidget-website.tar.gz -C ooidget.next/website
  sudo rm -rf ooidget && sudo mv ooidget.next ooidget

  if ! cmp -s /tmp/ooidget-website.service /etc/systemd/system/ooidget-website.service; then
    sudo cp /tmp/ooidget-website.service /etc/systemd/system/ooidget-website.service
    sudo systemctl daemon-reload
    sudo systemctl enable ooidget-website
  fi
  if ! sudo grep -q "^ooidget.org" /etc/caddy/Caddyfile; then
    printf "\nooidget.org, www.ooidget.org {\n\tencode zstd gzip\n\treverse_proxy 127.0.0.1:8097 {\n\t\tlb_try_duration 10s\n\t\tlb_try_interval 250ms\n\t}\n}\n" | sudo tee -a /etc/caddy/Caddyfile >/dev/null
    sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
    sudo systemctl reload caddy
  fi

  sudo systemctl restart ooidget-website
  for i in $(seq 1 30); do curl -fsS -o /dev/null http://127.0.0.1:8097/ 2>/dev/null && break; sleep 2; done
  systemctl is-active ooidget-website
  journalctl -u ooidget-website --since "-1 min" --no-pager | grep -E "ERROR" || true
  curl -fsS -o /dev/null -w "ooidget.org (local) %{http_code}\n" http://127.0.0.1:8097/'
