# Reglas de Desarrollo y Estándares para Agentes (Facturitas)

Este documento define las directrices y estándares obligatorios para cualquier agente de IA o desarrollador que trabaje en el frontend de **Facturitas**.

## 1. Componentes de UI: Uso Exclusivo de shadcn/ui

- **Obligatorio:** Todas las interfaces de usuario deben construirse utilizando los componentes de **shadcn/ui** ubicados en `src/components/ui/` (`Button`, `Card`, `Input`, `Label`, `Avatar`, `DropdownMenu`, `Select`, `Dialog`, `Alert`, `Table`, `Badge`, `Separator`, etc.).
- **Prohibición:** No usar etiquetas HTML desnudas o sin estilos (como `<button>`, `<input>`, `<select>` nativos sin estilizar) cuando exista un equivalente en shadcn/ui o cuando deba agregarse uno nuevo desde Radix UI / shadcn.
- **Estilos:** Mantener la coherencia estética con Tailwind CSS v4, soporte completo para modo claro/oscuro con variables CSS (`--background`, `--foreground`, `--primary`, etc.), bordes redondeados consistentes (`rounded-xl` / `rounded-lg`) y feedback visual (estados hover, focus, active, disabled).

## 2. Peticiones HTTP y Estado del Backend: TanStack Query Obligatorio

- **Obligatorio:** Todas las llamadas al backend deben realizarse a través de **TanStack Query** (`@tanstack/react-query` v5).
  - Peticiones de lectura (`GET`): Implementar mediante `useQuery`.
  - Peticiones de escritura (`POST`, `PUT`, `DELETE`): Implementar mediante `useMutation`.
- **Prohibición:** Nunca invocar Axios o `fetch` directamente dentro de componentes de React ni dentro de un `useEffect`.
- **Arquitectura en Capas:**
  - `src/api/<modulo>/<modulo>.api.ts`: Definición de funciones asíncronas puras que utilizan `apiClient` o `authClient`.
  - `src/hooks/<modulo>/use<Accion>.ts`: Hooks de TanStack Query (`useQuery` o `useMutation`) que consumen las funciones API, gestionan estados (`isPending`, `isError`, `data`, `error`) y transformaciones.
  - `src/components/` o `src/pages/`: Consumen únicamente los hooks de TanStack Query.

## 3. Autenticación y Cabeceras de Sesión

- Las peticiones HTTP deben realizarse siempre a través de los clientes configurados (`apiClient` para facturas/reportes y `authClient` para auth).
- Los interceptores en `src/api/client.ts` inyectan automáticamente el encabezado `Authorization: Bearer <token>` leyendo el token de `localStorage`.
- Las rutas protegidas verifican el estado booleano de sesión (`isAuthenticated` provisto por `useAuth()`) mediante el componente `ProtectedRoute`.

## 4. Prohibición Absoluta de Mocks y Valores Hardcodeados

- **Cero Mocks o Simulaciones:**
  - Queda estrictamente prohibido implementar datos falsos (*mock data*, *dummy data*, *fixtures*), subidas simuladas, respuestas ficticias o demoras artificiales (`setTimeout`) en servicios, hooks o componentes.
  - Toda consulta y mutación debe operar contra la API real del backend mediante TanStack Query.
- **Cero URLs, IPs o Puertos en Duro:**
  - Ninguna dirección IP (`127.0.0.1`), host local (`localhost`), puerto (`8080`, etc.), protocolo o dominio (`sanigama.com`, etc.) debe estar escrito directamente en el código fuente.
  - Todos los clientes HTTP deben consumir la URL base centralizada provista por `src/config/env.ts`, la cual se alimenta exclusivamente de la variable de entorno única `VITE_API_URL` según el entorno (`.env.development` para desarrollo y `.env.production` para producción).
- **Cero Datos Sensibles o Identificadores Personales:**
  - Los campos de texto, placeholders y estados iniciales deben usar formatos genéricos (ej. `usuario@ejemplo.com`). No incluir correos, nombres o credenciales reales quemadas en el código.

## 5. Paleta de Colores Oficial (Identidad Monocromática y Logo)

- **Identidad Cromática:**
  - Los botones principales, contenedores de iconos y controles primarios deben seguir la identidad sobria y monocromática de la aplicación y el logo (`public/logo.png`), utilizando las variables nativas de shadcn/ui (`--primary`, `--primary-foreground`, `--card`, `--foreground`, `--muted`).
  - Los acentos semánticos se reservan para indicadores fiscales y de estado acordes al logo (esmeralda / teal `emerald-600` / `dark:emerald-400` para IVA/éxito, `amber` para advertencias/exentas y `destructive` para eliminaciones).
- **Modo Claro (Light Mode):**
  - **Botones e Iconos Principales:** `bg-primary text-primary-foreground` (`oklch(0.205 0 0)` con texto blanco), consistente con `Button variant="default"`.
  - **Fondos:** `#ffffff` para tarjetas y fondo general neutro.
- **Modo Oscuro (Dark Mode):**
  - **Botones e Iconos Principales:** `bg-primary text-primary-foreground` (`oklch(0.922 0 0)` con texto carbón oscuro), consistente con `Button variant="default"`.
  - **Fondos:** Carbón profundo (`--background`) con tarjetas en `oklch(0.205 0 0)`.
- **Prohibición de Colores Desalineados:**
  - No aplicar degradados morados/violetas estridentes ni colores ajenos a la identidad de la aplicación y el logo en botones de acción principales ni en iconos de cabecera de diálogos.

## 6. Notificaciones y Feedback con Sonner

- **Obligatorio:** Todas las notificaciones de feedback al usuario (alta exitosa, edición exitosa, eliminación exitosa, errores de validación/usuario y errores del servidor) deben mostrarse mediante **Sonner** (`src/components/ui/sonner.tsx` a través del helper `src/lib/notifications.ts`).
- **Prohibición:** No usar banners o alertas en línea que el usuario deba cerrar manualmente para notificar resultados de operaciones exitosas.
- **Reglas de Duración y Cierre:**
  - **Éxitos** (`notifySuccess`): desaparecen automáticamente (`duration: 4000`, sin botón de cierre).
  - **Errores del usuario** (errores de validación/tipado o respuestas HTTP `4xx` como `400`, `404`, `422` vía `notifyUserError` / `notifyApiError`): desaparecen automáticamente con la misma duración que los éxitos (`duration: 4000`, sin botón de cierre).
  - **Errores del servidor** (respuestas HTTP `5xx` o fallos de red/conexión vía `notifyServerError` / `notifyApiError`): permanecen visibles hasta que el usuario los cierre con el botón explícito (`duration: Infinity`, `closeButton: true`).

## 7. Calidad y Verificación

- Antes de dar por finalizada cualquier tarea, verificar:
  - `npm run lint` sin errores ni advertencias.
  - `npm run build` sin errores de compilación TypeScript.
