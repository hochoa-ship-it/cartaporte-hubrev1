# 📋 Miller Freight — Carta Porte Hub

Plataforma de gestión de cartas porte con sincronización automática de Gmail,
SLA en tiempo real, leaderboard de equipo y analytics.

---

## 🚀 Deployment en Vercel (gratis, ~10 minutos)

### Paso 1 — Instalar Git
Si no tienes Git instalado: https://git-scm.com/downloads

### Paso 2 — Crear cuenta en GitHub
Ve a https://github.com y crea una cuenta gratuita si no tienes una.

### Paso 3 — Crear repositorio en GitHub
1. Haz clic en el botón verde **"New"** en GitHub
2. Nombre del repositorio: `cartaporte-hub`
3. Déjalo en **Public** (o Private si tienes plan de pago)
4. Haz clic en **"Create repository"**

### Paso 4 — Subir el código
Abre una terminal en la carpeta del proyecto y ejecuta:

```bash
git init
git add .
git commit -m "Initial commit - Carta Porte Hub"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/cartaporte-hub.git
git push -u origin main
```

> Reemplaza `TU_USUARIO` con tu nombre de usuario de GitHub.

### Paso 5 — Conectar con Vercel
1. Ve a https://vercel.com y crea una cuenta gratuita (puedes usar tu cuenta de GitHub)
2. Haz clic en **"Add New Project"**
3. Selecciona el repositorio `cartaporte-hub`
4. Vercel detecta automáticamente que es un proyecto Vite/React
5. Haz clic en **"Deploy"**

### Paso 6 — ¡Listo!
En ~2 minutos tendrás una URL como:
```
https://cartaporte-hub-millerfreight.vercel.app
```

Cada vez que hagas cambios y los subas a GitHub, Vercel actualiza automáticamente.

---

## 💻 Correr en local (para desarrollo)

```bash
# Instalar dependencias (solo la primera vez)
npm install

# Iniciar servidor de desarrollo
npm run dev
```

Abre http://localhost:5173 en tu navegador.

---

## 📧 Configurar el correo de sync

El correo configurado es `ccp@millerfreight.com`.

Para conectarlo con Gmail real en producción, necesitas:
1. Crear un proyecto en Google Cloud Console
2. Habilitar la Gmail API
3. Crear credenciales OAuth 2.0
4. Agregar las credenciales como variables de entorno en Vercel:
   - `VITE_GMAIL_CLIENT_ID`
   - `VITE_GMAIL_CLIENT_SECRET`

Contacta a tu equipo de IT o a un desarrollador para este paso.

---

## 🔧 Estructura del proyecto

```
cartaporte-hub/
├── src/
│   ├── App.jsx        ← Toda la lógica y UI de la plataforma
│   └── main.jsx       ← Punto de entrada de React
├── index.html         ← HTML base
├── package.json       ← Dependencias
├── vite.config.js     ← Configuración de Vite
└── README.md          ← Este archivo
```

---

## ✨ Funcionalidades

- **Hub de tickets** — Vista en tiempo real de todas las solicitudes de carta porte
- **SLA en vivo** — Semáforo verde/amarillo/rojo con countdown por ticket
- **Asignación automática/manual** — Según el horario activo (laboral / after hours / fin de semana)
- **Turnos configurables** — Por persona: Laboral, After hours, Fin de semana
- **Cartas cerradas** — Historial completo con opción de reabrir
- **Analytics** — Contadores por día/semana/mes, por célula, por cliente, por gestor
- **Leaderboard** — Ranking de velocidad, volumen diario/semanal y calidad (retrabajos)
- **Sync automático** — Lee `ccp@millerfreight.com` cada X minutos (configurable)
- **Detección de replies** — Cierra tickets automáticamente cuando el gestor responde el hilo

---

## 📞 Soporte

Para dudas o modificaciones, contacta al equipo de desarrollo.
