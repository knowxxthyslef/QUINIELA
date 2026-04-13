FROM registry.access.redhat.com/ubi9/nodejs-20:latest AS builder

USER 0
WORKDIR /opt/app-root/src

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN npm install

COPY . .

RUN npx prisma generate
RUN npm run build

FROM registry.access.redhat.com/ubi9/nodejs-20:latest

USER 0
WORKDIR /opt/app-root/src

COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN npm install --omit=dev && npm cache clean --force

COPY --from=builder /opt/app-root/src/dist ./dist
COPY --from=builder /opt/app-root/src/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /opt/app-root/src/node_modules/@prisma ./node_modules/@prisma

RUN chown -R 1001:0 /opt/app-root/src && chmod -R g=u /opt/app-root/src

USER 1001

EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main.js"]