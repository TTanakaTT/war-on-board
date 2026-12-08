# Builds the site and serves it with `vite preview` on port 4173, to check a
# production build locally. The deployed site is built by
# .github/workflows/pages.yml, not from this image.
#
# Keep the Node major in sync with .node-version.
# Dependabot updates the digest only; bump the major by hand.
FROM node:26-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389

# Keep the pnpm major in sync with pnpm/action-setup in .github/workflows/*.yml.
RUN npm install -g pnpm@12

USER node
WORKDIR /home/node/app

# Install dependencies before copying the sources, so this layer is reused
# until the dependencies change.
COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY --chown=node:node . .
RUN pnpm build

EXPOSE 4173
CMD ["pnpm", "preview", "--host", "0.0.0.0", "--port", "4173", "--strictPort"]
