# Mueblerama de Chihuahua 🪑

Sitio web con backend en tiempo real para Mueblerama de Chihuahua.

## Stack

- **Frontend** — HTML + Tailwind CSS + GSAP (vanilla JS)
- **Backend** — Node.js + Express
- **Base de datos** — SQLite (better-sqlite3)
- **Tiempo real** — Socket.io (chat en vivo)

## Estructura

```
mueblerama/
├── index.html      ← Sitio público
├── admin.html      ← Panel de administración
├── server.js       ← Servidor Express + Socket.io
├── package.json
├── .gitignore
└── mueblerama.db   ← Base de datos (se crea automáticamente)
```

## Instalación

```bash
npm install
npm start
```

El servidor corre en `http://localhost:3000`

## Panel Admin

Accede en `http://localhost:3000/admin.html`

Contraseña por defecto: `mueblerama2025`

Para cambiarla, establece la variable de entorno:
```bash
ADMIN_PASS=tuPassword node server.js
```

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/contacto` | Guardar mensaje del formulario |
| GET | `/api/contacto` | Listar mensajes (requiere auth) |
| PATCH | `/api/contacto/:id` | Marcar como leído (requiere auth) |
| GET | `/api/sesiones` | Listar sesiones de chat (requiere auth) |
| GET | `/api/sesiones/:id` | Historial de una sesión (requiere auth) |

## Funciones

- ✦ Formulario de contacto conectado a base de datos
- ✦ Chat en vivo entre visitantes y el asesor (Socket.io)
- ✦ Panel admin para ver mensajes y responder chats
- ✦ Notificaciones en tiempo real al admin
- ✦ Historial de conversaciones persistido en SQLite

## Deploy (Render / Railway)

1. Push a GitHub
2. Conectar repo en Render o Railway
3. Establecer `ADMIN_PASS` como variable de entorno
4. El servidor arranca automáticamente con `npm start`
