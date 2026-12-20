# ✈️ AeroGest

> **Plataforma Integral de Gestión y Comercialización de Operaciones Aéreas**
> **Universidad Tecnológica Nacional (UTN) · Facultad Regional Mar del Plata (FRMDP)**
> **Tecnicatura Universitaria en Programación**
> *Articulación de cátedras: Programación IV & Gestión de Desarrollo de Software* (Ciclo 2026)

---

[![Java](https://img.shields.io/badge/Java-21-orange.svg?style=flat&logo=openjdk)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.6-brightgreen.svg?style=flat&logo=springboot)](https://spring.io/projects/spring-boot)
[![Angular](https://img.shields.io/badge/Angular-22-red.svg?style=flat&logo=angular)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue.svg?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-informational.svg?style=flat&logo=mysql)](https://www.mysql.com/)
[![Redis](https://img.shields.io/badge/Redis-Cache-critical.svg?style=flat&logo=redis)](https://redis.io/)
[![Mercado Pago](https://img.shields.io/badge/Payments-Mercado%20Pago-blue.svg?style=flat&logo=mercadopago)](https://www.mercadopago.com.ar/developers)
[![Cloudinary](https://img.shields.io/badge/Images-Cloudinary-3448C5.svg?style=flat&logo=cloudinary)](https://cloudinary.com/)
[![OpenRouter](https://img.shields.io/badge/AI-OpenRouter-black.svg?style=flat)](https://openrouter.ai/)
[![JWT](https://img.shields.io/badge/Security-JWT%20%2B%202FA-black.svg?style=flat&logo=jsonwebtokens)](https://jwt.io/)

---

## 🌐 Acceso a la Plataforma y Repositorios

El sistema se encuentra desplegado y operativo en ambiente de producción:

* 🌍 **Sitio Web en Producción:** **[https://aereogest.duckdns.org](https://aereogest.duckdns.org)**
* ⚙️ **Repositorio Backend:** **[GitHub - TrabajoProgra3-Backend](https://github.com/AereoGest/TrabajoProgra3-Backend)**
* 🎨 **Repositorio Frontend:** **[GitHub - Front-End-AeroGest](https://github.com/AereoGest/Front-End-AeroGest)**
* 📘 **Manuales de usuario (pasajero, empleado y administrador):** **[Ver manuales](https://docs.google.com/document/d/1_gq6USz9wMPYnOp-To2tdq1jr0MLfwnFDnrjSy87AbQ/edit?usp=sharing)**

> **Acceso Inmediato:** No requiere instalación de software local. Es accesible desde cualquier navegador moderno de escritorio o dispositivo móvil (diseño responsive).

---

## 👥 Equipo de Desarrollo y Docencia

| Integrante | Rol en el Proyecto |
|---|---|
| **Juan Manuel Fernandez** | Desarrollador Full-Stack |
| **Valentina Navarro** | Desarrolladora Full-Stack |
| **Franco Rodriguez** | Desarrollador Full-Stack |
| **Celeste Souto** | Desarrolladora Full-Stack |

* **Docente titular:** Prof. Lucrecia Bazán (Programación IV)
* **Cátedra de articulación:** Gestión de Desarrollo de Software
* **Entrega final:** 22 de diciembre de 2026

---

## 🔑 Cuentas de Acceso de Prueba

El sistema cuenta con usuarios precargados para verificar cada uno de los roles y niveles de autorización:

| Rol | Correo Electrónico | Contraseña | Permisos y Alcance |
|---|---|---|---|
| 🛡️ **Administrador** | `aerogest.oficial@gmail.com` | `Aero123*` | Control total del sistema: vuelos, aviones, aeropuertos, reservas, pasajes, asignaciones, usuarios, descuentos, soporte y métricas de ventas. |
| 🧑‍✈️ **Empleado** | `valentinanavarro966@gmail.com` | `Valen123*` | Vuelos asignados (tripulación / personal de tierra), check-in de mostrador y atención de consultas de soporte. |
| 🧳 **Cliente (Pasajero)** | `navarrovlt06@gmail.com` | `Pepino123*` | Búsqueda, reserva, selección de asientos, equipaje y asistencia, pago online, check-in, millas, alertas de precio, reseñas y soporte. |

---

## 📖 Descripción General y Propuesta de Valor

### El Problema
Las aerolíneas medianas y pequeñas que comercializan pasajes mediante canales propios se enfrentan frecuentemente a plataformas fragmentadas: flujos de compra lentos y engorrosos, pérdida de reservas en el checkout, carga manual y errónea de datos de pasajeros y vulnerabilidades en la validación transaccional de pagos. Asimismo, el personal de tierra y tripulación suele carecer de herramientas integradas para consultar sus cronogramas de vuelos y realizar check-in operativo.

### La Solución: AeroGest
**AeroGest** centraliza el ciclo de vida completo de la comercialización y administración de vuelos comerciales:
1. **Canal de venta ágil y guiado:** Reserva de vuelos, mapa interactivo de asientos por clase (Primera Clase, Clase Ejecutiva, Clase Económica), selección de equipaje y asistencia al viajero. El carrito admite varios vuelos.
2. **Pasarela de pago segura:** Integración con **Mercado Pago**; el servidor recalcula y verifica los montos para evitar inconsistencias o fraudes.
3. **Seguridad y Confianza:** Autenticación basada en **JWT**, verificación de correo previa a la compra y **Autenticación en Dos Factores (2FA)** por código enviado por correo o por aplicación autenticadora (TOTP).
4. **Fidelización:** **Programa de millas** (acumulación, canje como descuento al pagar y devolución al cancelar), **descuentos sobre vuelos** y **alertas de precio**.
5. **Comunidad y soporte:** **Reseñas de destinos con fotos** (almacenadas en Cloudinary) y un **centro de soporte** con preguntas frecuentes, chat con atención humana y **asistente virtual con IA** (OpenRouter).
6. **Experiencia de Usuario Personalizada:** Soporte bilingüe completo (**Español / Inglés**), modo **oscuro / claro** y panel de configuración.
7. **Panel de Gestión Operativa Integral:** Herramientas administrativas con baja lógica, asignación de personal a vuelos, control de reservas y reportes de ventas.

---

## 🎯 Módulos del Sistema por Perfil

```
                               ┌─────────────────────────────────┐
                               │       AeroGest Web Portal       │
                               │   https://aereogest.duckdns.org │
                               └────────────────┬────────────────┘
                                                │
                 ┌──────────────────────────────┼──────────────────────────────┐
                 │                              │                              │
                 ▼                              ▼                              ▼
     ┌───────────────────────┐      ┌───────────────────────┐      ┌───────────────────────┐
     │  🧳 Módulo Pasajeros  │      │  🧑‍✈️ Módulo Empleados │      │ 🛡️ Módulo Administrador│
     ├───────────────────────┤      ├───────────────────────┤      ├───────────────────────┤
     │ • Búsqueda & Filtros  │      │ • Vuelos asignados    │      │ • ABM Vuelos & Aviones│
     │ • Mapa de Asientos    │      │ • Check-in mostrador  │      │ • ABM Aeropuertos     │
     │ • Carrito & Checkout  │      │ • Bandeja de soporte  │      │ • Reservas y Pasajes  │
     │ • Mercado Pago        │      │ • Mi Perfil           │      │ • Asignación Personal │
     │ • Mis Reservas        │      │ • Configuración       │      │ • Usuarios y Roles    │
     │ • Check-in Online     │      └───────────────────────┘      │ • Descuentos          │
     │ • Favoritos y Alertas │                                     │ • Soporte y FAQ       │
     │ • Millas y Reseñas    │                                     │ • Reportes de Ventas  │
     │ • Soporte con IA      │                                     └───────────────────────┘
     │ • Settings (2FA/i18n) │
     └───────────────────────┘
```

### 1. 🧳 Módulo Pasajeros (Clientes)
* **Búsqueda y filtrado de vuelos:** Por origen, destino, rango de fechas, ciudades y códigos IATA; orden por precio.
* **Selección interactiva de asientos:** Mapa del fuselaje por clases con bloqueo de asientos ocupados.
* **Servicios adicionales:** Equipaje (mano, cabina, bodega) y planes de asistencia al viajero.
* **Carrito y Checkout guiado:** Varios vuelos en un mismo carrito, carga de datos de pasajeros y facturación, descuentos vigentes y canje de millas, con pago por Mercado Pago.
* **Autogestión de Reservas:** Historial, filtros, cancelación con reembolso según la anticipación al vuelo (30 días o más: 100 %; 20 a 29 días: 50 %; 11 a 19 días: 15 %; 10 días o menos: sin reembolso).
* **Check-in Online:** Disponible para reservas confirmadas (pagas) de vuelos que todavía no partieron; genera la tarjeta de embarque digital.
* **Favoritos y alertas de precio:** Seguimiento de vuelos de interés y aviso por correo cuando el precio baja hasta el valor objetivo.
* **Programa de millas:** Consulta de saldo, acumulación al pagar, canje como descuento al pagar y devolución al cancelar.
* **Reseñas con fotos:** Opiniones sobre destinos viajados, con filtros y fotos.
* **Soporte:** Preguntas frecuentes, asistente virtual con IA y chat con atención humana.
* **Panel de Configuración:** Perfil, idioma (Español / English), modo visual (Oscuro / Claro) y 2FA (correo o TOTP).

### 2. 🧑‍✈️ Módulo Empleados (Tripulación y Personal de Tierra)
* **Cronograma de asignaciones:** Vuelos asignados con aeronave, horarios y aeropuertos involucrados.
* **Check-in de mostrador:** Check-in de pasajeros, incluso de terceros, validando código de reserva y documento.
* **Bandeja de soporte:** Toma y respuesta de las conversaciones de soporte de los clientes.

### 3. 🛡️ Módulo Administradores
* **Gestión de Vuelos:** Alta, edición, reprogramación, cancelación y baja lógica. La duración y la llegada se estiman automáticamente, y se valida la capacidad de carga del avión.
* **Gestión de Flota:** ABM de aeronaves, filas y capacidades por clase.
* **Gestión de Aeropuertos:** Catálogo con códigos IATA y coordenadas autocompletadas.
* **Reservas y Pasajes:** Supervisión de todas las reservas (con calendario de fechas), modificación y reasignación de pasajes.
* **Asignación Operativa:** Asignación de personal a cada vuelo programado.
* **Usuarios:** Gestión de roles (Cliente, Empleado, Administrador).
* **Descuentos:** Descuentos porcentuales sobre vuelos específicos y descuento de personal.
* **Soporte:** ABM de preguntas frecuentes y de la base de conocimiento del asistente con IA; moderación de reseñas.
* **Ventas y Finanzas:** Historial de transacciones y ventas diarias.

---

## 🏗️ Arquitectura y Tecnologías

El sistema sigue una arquitectura desacoplada basada en el **Modelo C4**:

### Nivel C2: Diagrama de Contenedores

```
┌────────────────────────────────────────────────────────────────────────┐
│                              CLIENTE                                   │
│            Navegador Web (Desktop / Mobile Responsive)                 │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │ HTTPS
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (SPA Container)                        │
│   • Framework: Angular 22 (Standalone Components + Signals)            │
│   • Internacionalización: Servicio custom i18n (ES / EN)               │
│   • Estilos: CSS3 modular + Dark/Light theme                           │
│   • Seguridad: Guards funcionales + Interceptor HTTP JWT               │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │ JSON / HTTPS (REST API)
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         BACKEND (API Container)                        │
│   • Framework: Java 21 + Spring Boot 4                                 │
│   • Seguridad: Spring Security + Stateless JWT + 2FA (correo / TOTP)   │
│   • Lógica de Negocio: 40+ servicios especializados                    │
│   • Persistencia: Spring Data JPA + Hibernate                          │
└───────┬───────────────┬──────────────────┬──────────────────┬──────────┘
        │               │                  │                  │
        ▼               ▼                  ▼                  ▼
┌──────────────┐ ┌──────────────┐ ┌────────────────┐ ┌──────────────────────┐
│ BASE DE DATOS│ │ CACHE MEMORY │ │  ALMACÉN DE    │ │ SERVICIOS EXTERNOS   │
│ MySQL 8.0    │ │ Redis        │ │  IMÁGENES      │ │ • Mercado Pago API   │
│ Relacional   │ │ Consultas    │ │  Cloudinary    │ │ • Gmail SMTP         │
│              │ │ rápidas      │ │  (reseñas)     │ │ • OpenRouter (IA)    │
└──────────────┘ └──────────────┘ └────────────────┘ └──────────────────────┘
```

Las decisiones de arquitectura están registradas en los ADR del dossier: **ADR 001** (Redis), **ADR 002** (Cloudinary) y **ADR 003** (asistente con IA mediante OpenRouter).

### Tecnologías Principales
* **Frontend:** Angular 22, TypeScript 6, RxJS, Signals, HTML5, CSS3.
* **Backend:** Java 21, Spring Boot 4.0.6, Spring Data JPA, Spring Security, Lombok.
* **Seguridad y Criptografía:** JWT, BCrypt, 2FA por código de correo y por autenticador móvil (TOTP).
* **Almacenamiento:** MySQL 8 (datos transaccionales), Redis (caché), Cloudinary (imágenes).
* **Integraciones:** Mercado Pago (Checkout Pro y API REST), JavaMailSender con el SMTP de Gmail (TLS 587), OpenRouter (modelo de lenguaje del asistente).
* **Infraestructura:** DuckDNS, Nginx Reverse Proxy, Docker, Linux VM.

---

## 📁 Estructura del Código Fuente

### 🎨 Frontend (`Front-End-AeroGest`)
```
src/
├── app/
│   ├── components/                # Componentes comunes (Navbar, Footer, Modales)
│   ├── guards/                    # authGuard, empleadoGuard, adminGuard, checkoutPagoGuard
│   ├── interceptors/              # authInterceptor (adjunta JWT, traduce errores)
│   ├── models/                    # Interfaces TypeScript
│   ├── pages/                     # Vistas principales (rutas)
│   │   ├── Admin/                 # Paneles de administración (vuelos, aviones, aeropuertos,
│   │   │                          #   reservas, pasajes, asignaciones, usuarios, ventas,
│   │   │                          #   descuentos, soporte)
│   │   ├── alertas-precio/        # Alertas de precio del usuario
│   │   ├── asientos/              # Selección interactiva de asientos
│   │   ├── ayuda/                 # Centro de ayuda y contacto
│   │   ├── carrito/               # Carrito de compras
│   │   ├── check-in-online/       # Check-in del pasajero
│   │   ├── check-in-mostrador/    # Check-in de empleados
│   │   ├── favoritos/             # Vuelos favoritos
│   │   ├── historialReservas/     # Mis reservas, filtros y cancelación
│   │   ├── home/ vuelos/          # Inicio y buscador de vuelos
│   │   ├── login-form/ registration-form/ forgot-password/ reset-password/ verify/
│   │   ├── mis-asignaciones/      # Vuelos asignados al empleado
│   │   ├── mis-millas/            # Saldo y movimientos de millas
│   │   ├── pago/ reserva/         # Checkout: pasajeros, facturación y pago
│   │   ├── reviews/               # Reseñas de destinos con fotos
│   │   ├── settings/              # Idioma, tema visual y 2FA
│   │   ├── soporte/ soporte-staff/ # Soporte del usuario y bandeja del personal
│   │   └── verPerfil/             # Datos personales
│   ├── pipes/                     # translate.pipe.ts (i18n dinámico)
│   └── services/                  # Comunicación con la API REST, i18n y tema
└── environments/                  # Variables de entorno (local / producción)
```

### ⚙️ Backend (`TrabajoProgra3-Backend`)
```
src/main/java/
└── com/example/aereopuerto/
    ├── auth/                      # AuthService, AuthController, UserService, JwtService, TotpService
    ├── config/                    # SecurityConfig, JwtAuthenticationFilter, RedisConfig, CloudinaryCongfig
    ├── controller/                # Controladores REST (@RestController)
    ├── dto/                       # Data Transfer Objects de request y response
    ├── Exceptions/                # GlobalExceptions (@ControllerAdvice) y ApiError
    ├── model/                     # Entidades JPA (@Entity)
    ├── repository/                # Interfaces Spring Data JPA
    ├── Specifications/            # Filtros dinámicos
    ├── service/                   # Lógica de negocio, notificadores, imágenes, soporte e IA
    └── AerolineaApplication.java  # Clase principal Spring Boot
```

---

## 🧭 Rutas y Protección de Acceso del Frontend

El frontend consume la API REST del backend (`/api`, ver el catálogo completo y Swagger en el repositorio del backend). Las rutas están protegidas por *guards* funcionales:

| Guard | Quién accede | Rutas principales |
|---|---|---|
| Público | Cualquier visitante | `/`, `/vuelos`, `/reviews`, `/ayuda`, `/soporte`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify` |
| `authGuard` | Usuario con sesión iniciada | `/perfil`, `/settings`, `/carrito`, `/favoritos`, `/alertas`, `/millas`, `/reservas`, `/asientos`, `/checkoutReserva` |
| `checkoutPagoGuard` | Usuario con una reserva en curso | `/checkoutReserva/pago` |
| `empleadoGuard` | Empleado o administrador | `/mis-asignaciones`, `/check-in-mostrador`, `/soporte-staff` |
| `adminGuard` | Solo administrador | `/adminPanel`, `/vuelosAdmin`, `/avionesAdmin`, `/aeropuertosAdmin`, `/reservasAdmin`, `/pasajesAdmin`, `/asignacionesAdmin`, `/listaUsuariosAdmin`, `/descuentosAdmin`, `/ventasAdmin`, `/soporteAdmin` |

El `authInterceptor` adjunta el token JWT a cada llamada a `/api` y traduce los errores del backend al idioma activo. La URL base de la API se define en `src/environments` (`apiUrl: '/api'`); en desarrollo, `proxy.conf.json` redirige `/api` a `http://localhost:8080`.

---

## 📊 Matriz de Requisitos Funcionales y Estado de Implementación

El proyecto se estructuró con la metodología de priorización **MoSCoW**. De los **72 requisitos funcionales** definidos, **70 están implementados e integrados** y 2 quedaron parciales (RF64 y RF66):

| Categoría MoSCoW | Total Requisitos | Implementados | Parciales | Sin Implementar |
|---|:---:|:---:|:---:|:---:|
| 🔴 **Must Have** (Críticos) | 19 | 19 | 0 | 0 |
| 🟡 **Should Have** (Importantes) | 31 | 30 | 1 | 0 |
| 🟢 **Could Have** (Deseables) | 10 | 10 | 0 | 0 |
| ⚪ **Won't Have** (postergados al TFI y desarrollados en los sprints 4 y 5) | 12 | 11 | 1 | 0 |
| **TOTAL** | **72** | **70** | **2** | **0** |

* Los 19 requerimientos **Must Have** (catálogo de vuelos, reservas, carrito, checkout, pagos con Mercado Pago, datos de pasajeros, facturación, ABM de vuelos, etc.) están operativos.
* Se agregaron durante el desarrollo: **RF69** (idioma Español / Inglés), **RF70** (modo oscuro / claro), **RF71** (filtro de reservas) y **RF72** (check-in para terceros).
* Los 12 requisitos postergados al TFI se desarrollaron en los sprints 4 y 5: programa de millas, alertas de precio, descuentos, reseñas con fotos y soporte con asistente virtual.
* **Parciales:** RF64 (correo por SMTP de Gmail, sin reintentos ante fallas) y RF66 (las fotos pertenecen a una reseña; el usuario no puede editarlas ni eliminarlas y el administrador las modera).
* Funciones adicionales: descuento de personal, validación de capacidad de carga del avión, carrito con varios vuelos, calendario en las reservas del administrador, centro de ayuda y estimación automática de la duración del vuelo.

---

## 🔒 Mecanismos de Seguridad y Resiliencia

1. **Tokens JWT:** Tokens firmados con expiración controlada, validados en cada petición mediante `JwtAuthenticationFilter`.
2. **Control de Acceso Basado en Roles (RBAC):** Reglas por rol en `SecurityConfig` y anotaciones `@PreAuthorize` en el backend, y guards (`authGuard`, `empleadoGuard`, `adminGuard`) en el frontend.
3. **Autenticación en Dos Factores (2FA):** Activación voluntaria desde la configuración, con código enviado por correo o con aplicación autenticadora (TOTP).
4. **Verificación de Email:** Confirmación de la cuenta mediante el enlace enviado al registrarse.
5. **Validación en el servidor:** Los montos de la compra se recalculan y verifican en el backend; el cobro usa clave de idempotencia.
6. **Manejo Centralizado de Excepciones:** `@ControllerAdvice` que unifica los errores (`ApiError`) y se traducen en el frontend (`backend-messages.ts`).
7. **Servicios externos solo desde el backend:** Cloudinary, OpenRouter y Mercado Pago se consumen únicamente desde el servidor; las credenciales viven en la configuración del entorno y no en el repositorio.

---

## 💻 Guía de Instalación y Ejecución Local

### Prerrequisitos de Entorno
* **Java Development Kit (JDK):** Versión 21 o superior
* **Node.js:** Versión 20.x o superior y **npm** 10.x o superior
* **Angular CLI:** Se instala con las dependencias del proyecto (`npm install`)
* **Motor de Base de Datos:** MySQL 8.0 o superior
* **Servicio de Caché:** Redis 7.0 o superior
* **Gestor de paquetes:** Maven 3.9 o superior (o el wrapper `./mvnw` incluido)
* **Cuentas de servicios externos (para todas las funciones):** Mercado Pago (credenciales de prueba), Gmail con contraseña de aplicación, Cloudinary y OpenRouter

---

### 1. Puesta en Marcha del Backend (Spring Boot)

1. Clonar el repositorio del backend:
   ```bash
   git clone https://github.com/AereoGest/TrabajoProgra3-Backend.git
   cd TrabajoProgra3-Backend
   ```

2. Crear la base de datos y cargar los datos de prueba con los scripts de la raíz del repositorio:
   ```bash
   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS s1_pf_prog3_gestorAerolinea"
   mysql -u root -p s1_pf_prog3_gestorAerolinea < "tablas gestor_vuelos.sql"
   mysql -u root -p s1_pf_prog3_gestorAerolinea < datos_prueba.sql
   ```

3. Crear el archivo `src/main/resources/application.yml` (está en `.gitignore`: **no se sube al repositorio**) con los valores de tu entorno. Nunca escribas credenciales reales en un archivo versionado:
   ```yaml
   spring:
     datasource:
       url: jdbc:mysql://localhost:3306/s1_pf_prog3_gestorAerolinea
       username: root
       password: TU_PASSWORD_DE_MYSQL
     mail:
       host: smtp.gmail.com
       port: 587
       username: TU_CORREO@gmail.com
       password: TU_CONTRASENIA_DE_APLICACION
       properties:
         mail.smtp.auth: true
         mail.smtp.starttls.enable: true

   jwt:
     secret: UNA_CLAVE_LARGA_Y_ALEATORIA
     expiration: 86400000

   mercadopago:
     access-token: TU_ACCESS_TOKEN_DE_PRUEBA
     public-key: TU_PUBLIC_KEY_DE_PRUEBA

   cloudinary:
     cloud-name: TU_CLOUD_NAME
     api-key: TU_API_KEY
     api-secret: TU_API_SECRET

   openrouter:
     api:
       key: TU_API_KEY_DE_OPENROUTER

   app:
     frontend:
       url: http://localhost:4200
   ```
   *Redis se conecta por defecto en `localhost:6379`.*

4. Compilar y ejecutar la aplicación:
   ```bash
   # En Windows
   mvnw.cmd spring-boot:run

   # En Linux / macOS
   ./mvnw spring-boot:run
   ```
   *La API iniciará por defecto en `http://localhost:8080`.*

5. Ejecutar las pruebas unitarias del backend:
   ```bash
   ./mvnw test
   ```

---

### 2. Puesta en Marcha del Frontend (Angular)

1. Clonar el repositorio del frontend:
   ```bash
   git clone https://github.com/AereoGest/Front-End-AeroGest.git
   cd Front-End-AeroGest
   ```

2. Instalar las dependencias del proyecto:
   ```bash
   npm install
   ```

3. Iniciar el servidor de desarrollo con proxy a la API:
   ```bash
   npm start
   ```
   *El frontend quedará disponible en `http://localhost:4200` y redirigirá las llamadas `/api/*` al backend en el puerto 8080 gracias a `proxy.conf.json`.*

4. Ejecutar la suite de pruebas unitarias:
   ```bash
   npm test -- --watch=false
   ```

5. Compilar para producción:
   ```bash
   npm run build
   ```

---

## 🧪 Pruebas

* **Frontend (este repositorio):** 56 archivos `.spec.ts` para servicios, guards y componentes, ejecutados con Vitest (`npm test`).
* **Backend:** 36 clases de prueba en el repositorio del backend.
* **Prueba de punta a punta:** realizada sobre el flujo principal (búsqueda, carrito, asientos, pasajeros, reserva y pago) con las cuentas de prueba de cada rol.

---

## 🚀 Hoja de Ruta Futura

Quedan como líneas de evolución, fuera del alcance de la cursada:
- [ ] **Reintentos en el envío de correos** y uso de la Gmail API (RF64).
- [ ] **Edición y baja de las fotos propias** de las reseñas por parte del usuario (RF66).
- [ ] **Control de sobreventa y colas de reserva** para picos de venta.
- [ ] **Pruebas de rendimiento** para verificar los tiempos de respuesta objetivo.
- [ ] **Operación en producción:** monitoreo, copias de seguridad y soporte.
- [ ] **Otros medios de pago** y venta para varias aerolíneas.

---
<div align="center">

✈️ **AeroGest** · *Universidad Tecnológica Nacional (UTN FRMDP)* · 2026  
*Desarrollado con dedicación por el equipo de Programación IV y Gestión de Desarrollo de Software*

</div>
