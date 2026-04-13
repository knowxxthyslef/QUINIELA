FROM registry.access.redhat.com/ubi9/nodejs-20:latest AS builder

USER 0
WORKDIR /opt/app-root/src

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

FROM registry.access.redhat.com/ubi9/nginx-122:latest

USER 0
WORKDIR /opt/app-root/src

COPY nginx.conf ${NGINX_CONF_PATH}
RUN rm -rf /opt/app-root/src/*
COPY --from=builder /opt/app-root/src/dist/quiniela-portal/browser /opt/app-root/src

RUN chown -R 1001:0 /opt/app-root/src && chmod -R g=u /opt/app-root/src

USER 1001

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]