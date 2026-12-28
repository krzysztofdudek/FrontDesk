FROM node:24.24.0-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

# The image names the day its own packages are of. Everything else of the system comes from that day too.
RUN sed -i -e '/^URIs:/d' -e 's|^# \(.*snapshot.*\)|URIs: \1\nCheck-Valid-Until: no|' /etc/apt/sources.list.d/debian.sources

ENV PLAYWRIGHT_BROWSERS_PATH=/opt/browsers
WORKDIR /opt/lock
COPY package.json package-lock.json ./
RUN npm ci \
  && apt-get update \
  && apt-get install --yes --no-install-recommends ca-certificates git \
  && npx --no playwright install --with-deps --only-shell chromium webkit \
  && npm install --global lawcheck@0.2.0 \
  && rm -rf /opt/lock /root/.npm /var/lib/apt/lists/*

USER node
