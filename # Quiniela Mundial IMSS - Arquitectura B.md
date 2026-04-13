# Quiniela Mundial IMSS - Arquitectura Base v1

## 1. Objetivo

Construir una aplicación interna de quiniela para el mundial, orientada a usuarios con correo institucional, con captura por fases, puntajes acumulados y tablero de resultados.

La aplicación debe ser simple de operar, fácil de desplegar y suficientemente robusta para soportar picos de concurrencia en momentos clave del torneo.

---

## 2. Alcance de v1

### Incluye
- Login con correo institucional y contraseña local
- Un solo usuario administrador
- Captura de predicciones por fases
- Fase 1:
  - selección de campeón
  - selección de subcampeón
  - selección de tercer lugar
  - selección de 2 clasificados por grupo
- Tablero principal con:
  - estado actual del torneo
  - puntaje del usuario
  - top 10
  - resultados acumulados
- Cálculo de puntajes por fase
- Consulta de predicciones ya enviadas
- Swagger desde el inicio para documentación del backend

### No incluye en v1
- SSR/SSG
- Redis
- Microservicios separados
- Múltiples administradores
- Guardados parciales por fase
- Edición posterior al envío de una fase
- Integración con SSO institucional
- Gestión de imágenes en base de datos

---

## 3. Stack tecnológico final

### Frontend
- Angular
- SCSS
- SPA tradicional
- assets locales para banderas
- selección visual por cards

### Backend
- NestJS
- Prisma
- JWT auth
- Swagger

### Base de datos
- PostgreSQL

### Infraestructura v1
- 1 GUI Angular
- 1 backend API NestJS
- 4–5 pods backend
- 2 pods frontend
- sin Redis

---

## 4. Principios de arquitectura

### 4.1 Backend monolítico modular
No se usarán microservicios en v1.

Se implementará un solo backend NestJS con módulos internos, para reducir complejidad operativa y acelerar desarrollo.

### 4.2 Backend stateless
El backend no almacenará estado de sesión en memoria local del pod.

La autenticación se manejará mediante JWT para permitir múltiples réplicas sin afinidad de sesión.

### 4.3 Base relacional central
PostgreSQL será la fuente de verdad para:
- usuarios
- fases
- predicciones
- resultados
- puntajes

### 4.4 Frontend desacoplado
Angular consumirá el backend vía API REST.

Las imágenes de equipos y banderas vivirán como assets locales del frontend.

---

## 5. Flujo funcional general

### 5.1 Primer acceso
1. El usuario entra con correo institucional y contraseña local
2. Si no existe, se registra
3. Si existe, inicia sesión
4. El sistema valida estado del usuario y fase actual
5. Se decide la pantalla inicial

### 5.2 Navegación principal
Después del login:

- Si el usuario no ha enviado la fase activa y la fase está abierta:
  - entra a la pantalla de captura de esa fase
- Si ya envió la fase activa:
  - entra al tablero
- Si no hay fase activa abierta:
  - entra al tablero

### 5.3 Reglas de envío por fase
- una fase tiene ventana de apertura y cierre
- no hay guardados parciales
- el usuario debe completar toda la captura requerida para enviar
- una vez enviada la fase, ya no puede modificarse
- si no se envía dentro del periodo, se pierden los puntos de esa fase

---

## 6. Fases del torneo

La aplicación se diseñará para soportar fases configurables.

Ejemplo inicial:

- GROUP_STAGE
- QUARTERS
- SEMIS
- FINAL

Cada fase tendrá:
- código
- nombre
- fecha de apertura
- fecha de cierre
- estatus
- reglas de captura
- reglas de puntaje

---

## 7. Experiencia de usuario

### 7.1 Selección visual
La selección de equipos se hará mediante cards visuales con bandera e identidad del equipo.

### 7.2 Top 3
El top 3 se mostrará como una selección destacada:
- campeón
- subcampeón
- tercer lugar

Visualmente debe sentirse como un bloque especial dentro de la quiniela.

### 7.3 Tablero principal
El tablero mostrará:
- fase activa
- si el usuario ya participó o no
- puntaje acumulado
- puntaje por fase
- top 10
- posición del usuario
- resumen del torneo

---

## 8. Seguridad

### 8.1 Autenticación
- correo institucional + contraseña local
- JWT auth
- password hash seguro en backend

### 8.2 Autorización
- rol `user`
- rol `admin`

### 8.3 Administración
Solo existirá un usuario administrador en v1.

---

## 9. Administración

En v1 no se construirá una consola administrativa compleja.

La operación administrativa se resolverá principalmente mediante:
- cambios controlados en base de datos
- catálogos precargados
- ajustes de fases
- carga de resultados reales
- actualización de partidos/fases futuras

Si después hace falta, se podrá exponer un módulo admin mínimo dentro de la misma GUI.

---

## 10. Modelo de despliegue

### Frontend
- Angular compilado
- servido en pods frontend

### Backend
- NestJS API
- 4–5 pods para soportar concurrencia esperada

### Base de datos
- PostgreSQL provisionado por infraestructura

### Cache
- no se utilizará Redis en v1

---

## 11. Módulos del backend

El backend se organizará en módulos internos:

- Auth
- Users
- Teams
- Groups
- Phases
- Submissions
- Scores
- Leaderboard
- Admin

---

## 12. Entidades principales de datos

Las entidades de alto nivel serán:

- users
- phases
- teams
- groups
- group_teams
- user_phase_submissions
- user_phase_top3_predictions
- user_phase_group_predictions
- user_phase_knockout_predictions
- phase_results_top3
- phase_results_groups
- phase_results_knockout
- user_phase_scores
- user_total_scores

El detalle técnico exacto se definirá en Prisma.

---

## 13. Decisiones cerradas

### Sí
- Angular
- NestJS
- Prisma
- PostgreSQL
- JWT
- Swagger
- assets locales para banderas
- selección con cards
- un solo admin
- backend monolítico modular

### No
- SSR
- SSG
- Redis
- microservicios
- imágenes en base de datos
- múltiples administradores
- guardado parcial por fase

---

## 14. Estrategia de desarrollo

### Etapa 1
- setup local
- backend NestJS
- frontend Angular
- PostgreSQL local en contenedor
- Prisma
- modelo inicial de base

### Etapa 2
- autenticación
- módulos base
- fase 1
- captura visual

### Etapa 3
- scoring
- tablero
- top 10
- endurecimiento de reglas

### Etapa 4
- pruebas
- ajustes
- despliegue a producción

---

## 15. Objetivo inmediato

El siguiente paso técnico es:
1. crear backend NestJS
2. levantar PostgreSQL local
3. integrar Prisma
4. modelar el esquema inicial de base de datos