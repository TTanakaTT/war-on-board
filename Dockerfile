# Builds the site and serves it with `vite preview` on port 4173, to check a
# production build locally. The deployed site is built by
# .github/workflows/pages.yml, not from this image.
#
# Keep the Node major in sync with .node-version.
# Dependabot updates the digest only; bump the major by hand.
FROM node:26-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e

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
