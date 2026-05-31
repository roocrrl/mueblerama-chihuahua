/**
 * Mueblerama de Chihuahua — Backend
 * Stack: Express + Socket.io + JSON (sin dependencias nativas)
 */

"use strict";

const express    = require("express");
const http       = require("http");
const { Server } = require("socket.io");
const cors       = require("cors");
const path       = require("path");
const fs         = require("fs");
const crypto     = require("crypto");

/* ── Config ── */
const PORT       = process.env.PORT || 3000;
const ADMIN_PASS = process.env.ADMIN_PASS || "mueblerama2025";
const DB_FILE    = path.join(__dirname, "db.json");

/* ── Base de datos JSON ── */
function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const empty = { contactos: [], sesiones: [], mensajes: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2));
    return empty;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return { contactos: [], sesiones: [], mensajes: [] };
  }
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function now() {
  return new Date().toLocaleString("es-MX");
}

/* ── App ── */
const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

/* ════════════════════════════════════════════
   REST API
════════════════════════════════════════════ */

/* POST /api/contacto */
app.post("/api/contacto", (req, res) => {
  const { nombre, email, mensaje } = req.body;
  if (!nombre?.trim() || !email?.trim() || !mensaje?.trim())
    return res.status(400).json({ ok: false, error: "Todos los campos son requeridos." });
  if (!/\S+@\S+\.\S+/.test(email))
    return res.status(400).json({ ok: false, error: "Correo inválido." });

  const db = loadDB();
  const contacto = {
    id:        db.contactos.length + 1,
    nombre:    nombre.trim(),
    email:     email.trim(),
    mensaje:   mensaje.trim(),
    leido:     false,
    creado_en: now(),
  };
  db.contactos.unshift(contacto);
  saveDB(db);

  io.to("admin-room").emit("nuevo:contacto", contacto);
  res.json({ ok: true, id: contacto.id });
});

/* GET /api/contacto */
app.get("/api/contacto", requireAdmin, (req, res) => {
  const db = loadDB();
  res.json({ ok: true, data: db.contactos });
});

/* PATCH /api/contacto/:id */
app.patch("/api/contacto/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const c = db.contactos.find(x => String(x.id) === req.params.id);
  if (c) c.leido = true;
  saveDB(db);
  res.json({ ok: true });
});

/* GET /api/sesiones */
app.get("/api/sesiones", requireAdmin, (req, res) => {
  const db = loadDB();
  const sesiones = db.sesiones.map(s => ({
    ...s,
    total_msgs: db.mensajes.filter(m => m.sesion_id === s.id).length,
  }));
  res.json({ ok: true, data: sesiones });
});

/* GET /api/sesiones/:id */
app.get("/api/sesiones/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const msgs = db.mensajes.filter(m => m.sesion_id === req.params.id);
  res.json({ ok: true, data: msgs });
});

function requireAdmin(req, res, next) {
  if (req.headers["x-admin-pass"] === ADMIN_PASS) return next();
  res.status(401).json({ ok: false, error: "No autorizado." });
}

/* ════════════════════════════════════════════
   SOCKET.IO — Chat en tiempo real
════════════════════════════════════════════ */

io.on("connection", (socket) => {

  /* Admin se conecta */
  socket.on("admin:join", ({ pass }) => {
    if (pass !== ADMIN_PASS) { socket.emit("admin:error", "Contraseña incorrecta."); return; }
    socket.join("admin-room");
    socket.emit("admin:ok");
    console.log("[admin] conectado");
  });

  /* Cliente abre chat */
  socket.on("chat:join", ({ sesionId, nombre }) => {
    const db  = loadDB();
    const sid = sesionId || crypto.randomUUID();

    if (!db.sesiones.find(s => s.id === sid)) {
      db.sesiones.unshift({ id: sid, nombre: nombre || "Visitante", creado_en: now() });
      saveDB(db);
    }

    socket.join(`sesion-${sid}`);
    socket.sesionId = sid;

    const historial = db.mensajes.filter(m => m.sesion_id === sid);
    socket.emit("chat:historial", { sesionId: sid, mensajes: historial });
    io.to("admin-room").emit("chat:nueva-sesion", { sesionId: sid, nombre: nombre || "Visitante" });
  });

  /* Cliente envía mensaje */
  socket.on("chat:msg", ({ sesionId, texto }) => {
    if (!texto?.trim() || !sesionId) return;
    const db  = loadDB();
    const msg = {
      id:        db.mensajes.length + 1,
      sesion_id: sesionId,
      de:        "cliente",
      texto:     texto.trim(),
      creado_en: now(),
    };
    db.mensajes.push(msg);
    saveDB(db);
    io.to(`sesion-${sesionId}`).emit("chat:msg", msg);
    io.to("admin-room").emit("chat:msg", msg);
  });

  /* Admin responde */
  socket.on("admin:msg", ({ sesionId, texto }) => {
    if (!texto?.trim() || !sesionId) return;
    const db  = loadDB();
    const msg = {
      id:        db.mensajes.length + 1,
      sesion_id: sesionId,
      de:        "admin",
      texto:     texto.trim(),
      creado_en: now(),
    };
    db.mensajes.push(msg);
    saveDB(db);
    io.to(`sesion-${sesionId}`).emit("chat:msg", msg);
    io.to("admin-room").emit("chat:msg", msg);
  });
});

/* ── Start ── */
server.listen(PORT, () => {
  console.log(`\n✦ Mueblerama corriendo en http://localhost:${PORT}`);
  console.log(`  Panel admin → http://localhost:${PORT}/admin.html`);
  console.log(`  Contraseña admin: ${ADMIN_PASS}\n`);
});
