# TOQIA Club — fidelización por sellos

Tarjeta de sellos digital por local. El cliente se une desde la página del
local con su email (código de 6 dígitos, sin contraseña), muestra un QR en
caja y el empleado le pone un sello. Al completar la tarjeta desbloquea la
recompensa que eligió el negocio.

## Puesta en marcha

1. **Dependencias nuevas** (`jsqr` para leer el QR con la cámara y
   `qrcode-generator` para dibujarlo). Ya están en `package.json`; corré una
   vez en tu máquina, para que se actualice `package-lock.json`:

   ```powershell
   npm install
   ```

2. **Base de datos**: `npm run migrate` en desarrollo, o *Admin → Mantenimiento*
   en producción. Crea las 10 tablas `club_*` y la columna `waiters.pin_hash`.

3. **Email** (variables de entorno):

   Se usa la primera opción configurada: SMTP de una casilla propia o Brevo.
   Sin ninguna, en desarrollo el email se imprime en la consola del servidor
   (para probar sin cuenta) y en producción no se envía.

   | Variable | Qué es |
   |---|---|
   | `SMTP_HOST` | Servidor SMTP de la casilla. Hostinger: `smtp.hostinger.com`. |
   | `SMTP_PORT` | `465` (SSL, por defecto) o `587` (STARTTLS). |
   | `SMTP_USER` | La dirección completa de la casilla. |
   | `SMTP_PASS` | La contraseña de esa casilla. |
   | `BREVO_API_KEY` | Alternativa: clave de API de [Brevo](https://www.brevo.com) (`xkeysib-…`). Solo se usa si no hay `SMTP_*`. |
   | `CLUB_EMAIL_FROM` | Remitente, p. ej. `Club TOQIA <club@tudominio.com>`. Con SMTP tiene que ser la dirección de la casilla o un alias suyo; vacío = `Club TOQIA <SMTP_USER>`. |

   Ojo con los límites diarios de la casilla (en Hostinger dependen del plan
   de email). Cada código de acceso y cada aviso de recompensa es un email.

4. **Activar el Club en un local**: panel del negocio → **Club** →
   Configuración → guardar → interruptor «Club activo». Un admin puede hacerlo
   también entrando al panel de la empresa desde *Admin → Cuentas*.

## Pantallas

| Ruta | Quién | Qué |
|---|---|---|
| `/r/[code]` | Cliente | Tarjeta destacada del Club debajo de la reseña (solo si el Club está activo) |
| `/r/[code]/club` | Cliente | Registro con email + código, tarjeta, QR que cambia cada 30 s, recompensa |
| `/club/cuenta` | Cliente | Sus tarjetas, nombre opcional, cambiar email, cerrar sesión, borrar cuenta |
| `/panel/club` | Negocio | Resumen, Socios, Historial (anular), Configuración, Caja y empleados (PIN, dispositivos, código de vinculación) |
| `/validar` | Empleado | Modo validación: PIN, escáner (o código de 6 caracteres), sellar, canjear, deshacer 2 min |
| `/admin/club` | Admin TOQIA | Buscar socio por email (con motivo), cambiar email, borrar datos; registro de accesos |

## Reglas (decididas con el cliente)

- Un sello por compra válida; el empleado comprueba el mínimo por su cuenta.
- 10 minutos mínimos entre sellos de la misma tarjeta (ajustable por local);
  límite diario opcional.
- Máximo 1 recompensa de sellos pendiente: la tarjeta nueva suma, pero no se
  completa hasta canjear la anterior. Los regalos de bienvenida y cumpleaños
  no cuentan para esta regla.
- Caducidad por defecto: 60 días.
- Cambiar las reglas no afecta lo ya conseguido: cada recompensa guarda una
  copia de sus condiciones.
- Deshacer desde la caja: 2 minutos y solo el mismo dispositivo. Después,
  anular desde el historial del panel, con motivo. Nada se borra.

## Privacidad

- **El email del socio nunca llega al negocio**: ninguna consulta del panel lo
  lee (`lib/club/servicio.ts`). El negocio ve alias y, si el cliente lo
  escribió, su nombre de pila.
- Solo `/admin/club` muestra emails, exige motivo y registra cada acceso en
  `club_admin_access`.
- El cumpleaños (solo día y mes, opcional) tampoco llega al negocio: el panel
  y la caja solo ven que hay un regalo disponible. Borrar la cuenta lo borra.
- No hay comunicaciones comerciales de los negocios. Los únicos correos son de
  servicio: código de acceso, cambio de email y recompensa conseguida.
- Borrar la cuenta anonimiza al socio (email inventado, sin nombre, sin
  sesiones); las cifras de los locales no cambian.

## Seguridad

- QR: `TQC1.<tarjeta>.<ventana>.<firma HMAC>`, vale 60 s como máximo.
- La caja recibe un *ticket* firmado y atado al dispositivo, válido 5 minutos.
- Cada sello/canje lleva una clave única: doble toque o reintento de red no
  duplican. Las filas se bloquean (`SELECT … FOR UPDATE`) para dos cajas a la vez.
- Códigos por email: 10 minutos, un solo uso, 5 intentos, 3 cada 15 minutos.
- PIN: 5 intentos por minuto y dispositivo.
- Las claves salen de `BETTER_AUTH_SECRET`: cambiarlo invalida sesiones del
  Club, QR, tickets y PIN (habría que volver a definir los PIN).

## Idiomas

Cliente y emails: los 7 idiomas. Panel, caja y admin: castellano e inglés; en
los demás idiomas se muestran en castellano (`i18n/request.ts` ahora completa
cualquier clave que falte con el castellano en vez de romper la pantalla).

## Notas

- La cámara del navegador solo funciona con HTTPS (en producción, sí). Probando
  desde el celular por la IP de la LAN no hay cámara: usar el código corto.
- Fase 2 (pendiente): email de caducidad, bloque en TOQIA Weekly, alertas.

## Regalos de bienvenida y de cumpleaños (opcionales)

Se activan por local en *Club → Configuración → 4. Regalos*. Cada uno tiene su
interruptor y su premio (porcentaje, importe, artículo o experiencia). Usan las
mismas condiciones de canje que el premio de sellos (mínimo, tope y texto).

**Bienvenida** — una sola vez por tarjeta.

- *Con la primera compra* (recomendado): lo desbloquea el primer sello. Evita
  que alguien cree cuentas falsas solo para llevarse el regalo. Si ese sello se
  deshace, el regalo se anula y vuelve a salir con el próximo primer sello.
- *Apenas se une*: sale al crear la tarjeta en ese local.
- Caducidad propia (por defecto 30 días).

**Cumpleaños** — una vez por año y por tarjeta.

- El socio carga día y mes desde su tarjeta o desde /club/cuenta.
- El regalo aparece durante la ventana del local (por defecto de 3 días antes
  a 7 días después) y caduca al terminar la ventana.
- Contra trampas: solo sale si la fecha se cargó **al menos 30 días antes**
  del cumpleaños, y el socio puede cambiarla **una vez por año** (borrarla no
  reinicia el plazo). Si se equivocó, un admin la borra desde /admin/club y el
  plazo vuelve a empezar.
- No hay tarea programada: el regalo se crea en el momento en que se mira la
  tarjeta (cliente, landing o caja). Un índice único (`club_rewards` por
  tarjeta y ocasión) impide que salga dos veces.
- Pendiente (fase 2): email el día del cumpleaños, solo para quien lo acepte.

Datos: columnas nuevas en `club_programs` (configuración), `club_members`
(`birth_day`, `birth_month`, `birthday_set_at`) y `club_rewards` (`kind` y
`occasion`). Se crean con *Admin → Mantenimiento → Aplicar migraciones*.

## Vincular una caja sin iniciar sesión en ella

El empleado nunca entra a la cuenta del negocio:

1. El dueño, desde **su** dispositivo: *Club → Caja y empleados* → nombre de la
   caja → **Generar código de vinculación**. Sale un código de 8 caracteres y un
   QR. Vale **una sola vez y 15 minutos**; generar otro anula el anterior.
2. En el móvil o la tablet de caja (o el móvil personal del empleado): abrir
   `/validar` y teclear el código, o escanear el QR con la cámara (abre
   `/validar?vincular=…` y se vincula solo).
3. Ese navegador queda como caja de ese local: solo puede escanear, sellar y
   canjear. `/panel` le pide iniciar sesión. Cada empleado entra con su PIN.
4. Si el aparato se pierde o el empleado se va: *Desvincular* en la lista.

El código se guarda solo como HMAC (`club_device_pairings`), y `/validar`
permite 10 intentos cada 15 minutos por IP.
