"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  TriangleAlert,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { signIn } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import estilos from "./login.module.css";

/** La curva de entrada de todo el sitio (la misma de `animate-fade-up`). */
const SUAVE = [0.22, 1, 0.36, 1] as const;

/** Cabecera, aviso y tarjeta entran uno detrás del otro… */
const contenedor: Variants = {
  oculto: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const bloque: Variants = {
  oculto: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: SUAVE } },
};
/** …y dentro de la tarjeta, cada campo un poco después del anterior. */
const tarjetaEntrada: Variants = {
  oculto: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: SUAVE,
      staggerChildren: 0.06,
      delayChildren: 0.1,
    },
  },
};
const campoEntrada: Variants = {
  oculto: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: SUAVE } },
};

/** Cuánto se deja ver el "listo" antes de navegar al panel. */
const PAUSA_EXITO_MS = 650;
/** Si tras navegar el formulario sigue montado pasado este tiempo (p. ej. la
 *  sesión no se tomó y el servidor devolvió a /login), se vuelve a habilitar. */
const ESPERA_NAVEGACION_MS = 6000;

const ID_ERROR = "login-error";
const ID_MAYUSCULAS = "login-mayusculas";

export function LoginForm({ aviso }: { aviso?: string | null }) {
  const t = useTranslations("Login");
  const router = useRouter();
  const reducirMovimiento = useReducedMotion();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [verPassword, setVerPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  /** Solo un rechazo de credenciales marca los campos como inválidos; un
   *  fallo de red no es culpa de lo que se escribió. */
  const [credencialesMal, setCredencialesMal] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [exito, setExito] = React.useState(false);
  const [mayusculas, setMayusculas] = React.useState(false);

  /** Lo que se le dice al lector de pantalla. Se vuelve a montar con
   *  `rechazos` como key para que repita el mismo error dos veces seguidas. */
  const [anuncio, setAnuncio] = React.useState<React.ReactNode>(null);
  const [estado, setEstado] = React.useState("");

  /** Se incrementa en cada rechazo para volver a disparar la sacudida. */
  const [rechazos, setRechazos] = React.useState(0);
  const tarjeta = React.useRef<HTMLDivElement>(null);
  const campoPassword = React.useRef<HTMLInputElement>(null);
  /** Temporizador pendiente del flujo de éxito (pausa o espera de navegación). */
  const temporizadorExito = React.useRef<number | null>(null);

  // Al desmontar, nada del flujo de éxito debe seguir corriendo.
  React.useEffect(() => {
    return () => {
      if (temporizadorExito.current !== null) {
        window.clearTimeout(temporizadorExito.current);
        temporizadorExito.current = null;
      }
    };
  }, []);

  // Sacudida en cada rechazo, aunque sea el mismo error dos veces seguidas:
  // se saca la clase, se fuerza un reflow y se vuelve a poner. Sin volver a
  // montar el formulario, que haría perder el foco del campo.
  React.useEffect(() => {
    const el = tarjeta.current;
    if (!rechazos || !el) return;
    el.classList.remove(estilos.sacudida);
    void el.offsetWidth;
    el.classList.add(estilos.sacudida);
  }, [rechazos]);

  /** Momento hasta el que el servidor no va a aceptar otro intento. */
  const [bloqueadoHasta, setBloqueadoHasta] = React.useState<number | null>(null);
  const [restante, setRestante] = React.useState(0);

  // Cuenta regresiva. El reloj corre en el navegador pero la verdad la tiene el
  // servidor: esto es para que la espera se vea, no para autorizar nada. Si
  // alguien adelanta el reloj de su máquina, el 429 lo frena igual.
  React.useEffect(() => {
    if (bloqueadoHasta === null) return;

    function tic() {
      const segundos = Math.max(
        0,
        Math.ceil((bloqueadoHasta! - Date.now()) / 1000)
      );
      setRestante(segundos);
      if (segundos === 0) {
        setBloqueadoHasta(null);
        setError(null);
      }
    }

    tic();
    const id = window.setInterval(tic, 1000);
    return () => window.clearInterval(id);
  }, [bloqueadoHasta]);

  const bloqueado = restante > 0;
  const ocupado = pending || exito;

  // Tras un rechazo (o al terminar la espera) el foco vuelve a la contraseña
  // con el texto seleccionado: se corrige y se reintenta sin tocar el mouse.
  React.useEffect(() => {
    if (!rechazos || pending || exito || bloqueado) return;
    const el = campoPassword.current;
    if (!el) return;
    el.focus();
    el.select();
  }, [rechazos, pending, exito, bloqueado]);

  function limpiarError() {
    if (error && !bloqueado) {
      setError(null);
      setCredencialesMal(false);
    }
  }

  function revisarMayusculas(event: React.KeyboardEvent<HTMLInputElement>) {
    // getModifierState no existe en algunos teclados virtuales.
    if (typeof event.getModifierState === "function") {
      setMayusculas(event.getModifierState("CapsLock"));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (bloqueado || ocupado) return;

    setError(null);
    setCredencialesMal(false);
    setPending(true);
    setEstado(t("ingresando"));

    try {
      const result = await signIn.email({ email, password });

      if (result.error) {
        const espera = segundosDeBloqueo(result.error);
        setRechazos((n) => n + 1);
        setEstado("");

        if (espera !== null) {
          setBloqueadoHasta(Date.now() + espera * 1000);
          setRestante(espera);
          setPassword("");
          // Se anuncia una sola vez, con los segundos del comienzo: si el
          // contador visible fuera la región viva, se leería cada segundo.
          setAnuncio(t.rich("bloqueo", { restante: espera, n: (c) => c }));
          return;
        }

        // No distinguimos "usuario inexistente" de "contraseña incorrecta":
        // eso le diría a un atacante qué emails existen en el sistema.
        setError(t("errorCredenciales"));
        setCredencialesMal(true);
        setAnuncio(t("errorCredenciales"));
        return;
      }

      // Un instante de confirmación antes de cambiar de pantalla: sin él, el
      // salto al panel se siente como un parpadeo y no como un "entraste".
      setExito(true);
      setEstado(t("listo"));
      await new Promise<void>((resolver) => {
        temporizadorExito.current = window.setTimeout(resolver, PAUSA_EXITO_MS);
      });

      // La raíz redirige según el rol, así el formulario no necesita saber
      // a dónde va cada tipo de usuario.
      // A /empresa, no a "/": la raíz es ahora el sitio público de Toqia.
      router.push("/empresa");
      router.refresh();

      // Si la navegación termina, el formulario se desmonta y el cleanup
      // cancela esto. Si seguimos aquí (volvimos a /login sin desmontar), se
      // sale del "Listo" para que se pueda reintentar.
      temporizadorExito.current = window.setTimeout(() => {
        temporizadorExito.current = null;
        setExito(false);
        setEstado("");
      }, ESPERA_NAVEGACION_MS);
    } catch (cause) {
      // Un "Failed to fetch" no es una contraseña mal puesta: es que el pedido
      // ni siquiera llegó. Casi siempre el servidor se cayó o se está
      // reiniciando. Decirlo así ahorra buscar el problema donde no está.
      console.error("[login] fallo el intento de ingreso", cause);
      const esFalloDeRed =
        cause instanceof TypeError ||
        (cause instanceof Error && /fetch/i.test(cause.message));

      const mensajeError = esFalloDeRed ? t("errorRed") : t("errorInesperado");
      setRechazos((n) => n + 1);
      setEstado("");
      setError(mensajeError);
      setAnuncio(mensajeError);
    } finally {
      setPending(false);
    }
  }

  const mensaje = bloqueado ? "bloqueo" : error ? "error" : null;

  // Qué describe a cada campo: el error (si lo hay) y, en la contraseña, el
  // aviso de mayúsculas.
  const descripcionEmail = mensaje ? ID_ERROR : undefined;
  const descripcionPassword =
    [mensaje ? ID_ERROR : null, mayusculas ? ID_MAYUSCULAS : null]
      .filter(Boolean)
      .join(" ") || undefined;

  // Con "reducir movimiento" los avisos aparecen sin animar la altura.
  const despliegue = reducirMovimiento
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, height: 0 },
      };

  return (
    // "user": quien pidió reducir el movimiento en su sistema ve todo aparecer
    // con un fundido, sin desplazamientos ni escalas.
    <MotionConfig reducedMotion="user">
      <motion.div
        variants={contenedor}
        initial="oculto"
        animate="visible"
        className="w-full max-w-[380px]"
      >
        <motion.div variants={bloque} className="mb-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ex-text-muted">
            {t("subtitulo")}
          </p>
          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-ex-text">
            {t("titulo")}
          </h1>
          <p className="mt-1.5 text-sm text-ex-text-muted">{t("bienvenida")}</p>
        </motion.div>

        {aviso ? (
          <motion.p
            variants={bloque}
            role="status"
            className="mb-4 flex gap-2.5 rounded-control border border-ex-warning/30 bg-ex-warning/10 px-3 py-2.5 text-[13px] leading-snug text-ex-text"
          >
            <TriangleAlert className="mt-px size-4 shrink-0 text-ex-warning" aria-hidden />
            <span>{aviso}</span>
          </motion.p>
        ) : null}

        <motion.div variants={tarjetaEntrada}>
          <div
            ref={tarjeta}
            className={cn(
              "rounded-card border bg-ex-surface p-5 shadow-card transition-colors duration-300 sm:p-7",
              exito ? "border-ex-success/50" : "border-ex-border"
            )}
          >
            <form onSubmit={handleSubmit} className="space-y-5">
              <motion.div variants={campoEntrada}>
                <Campo
                  id="email"
                  label={t("email")}
                  icono={<Mail className="size-[17px]" aria-hidden />}
                  invalido={credencialesMal}
                >
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    autoFocus
                    disabled={bloqueado}
                    // readOnly y no disabled mientras se envía: un campo
                    // deshabilitado pierde el foco y se ve apagado de golpe.
                    readOnly={ocupado}
                    aria-invalid={credencialesMal || undefined}
                    aria-describedby={descripcionEmail}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      limpiarError();
                    }}
                    placeholder={t("emailPlaceholder")}
                    className={cn(
                      // 16px en celular: con menos, iOS hace zoom al enfocar.
                      "pl-10 text-base sm:text-sm",
                      credencialesMal && "border-ex-danger/60"
                    )}
                  />
                </Campo>
              </motion.div>

              <motion.div variants={campoEntrada}>
                <Campo
                  id="password"
                  label={t("password")}
                  icono={<Lock className="size-[17px]" aria-hidden />}
                  invalido={credencialesMal}
                  pie={
                    <AnimatePresence initial={false}>
                      {mayusculas ? (
                        <motion.p
                          key="mayusculas"
                          id={ID_MAYUSCULAS}
                          {...despliegue}
                          transition={{ duration: 0.2, ease: SUAVE }}
                          className="overflow-hidden"
                        >
                          <span className="flex items-center gap-1.5 pt-1.5 text-xs text-ex-text-secondary">
                            <TriangleAlert className="size-3.5 text-ex-warning" aria-hidden />
                            {t("mayusculas")}
                          </span>
                        </motion.p>
                      ) : null}
                    </AnimatePresence>
                  }
                >
                  <Input
                    ref={campoPassword}
                    id="password"
                    name="password"
                    type={verPassword ? "text" : "password"}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    required
                    disabled={bloqueado}
                    readOnly={ocupado}
                    aria-invalid={credencialesMal || undefined}
                    aria-describedby={descripcionPassword}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      limpiarError();
                    }}
                    onKeyDown={revisarMayusculas}
                    onKeyUp={revisarMayusculas}
                    onBlur={() => setMayusculas(false)}
                    className={cn(
                      "pl-10 pr-12 text-base sm:text-sm",
                      credencialesMal && "border-ex-danger/60"
                    )}
                  />
                  {/* 44×44: el mínimo cómodo para el dedo. */}
                  <button
                    type="button"
                    onClick={() => setVerPassword((v) => !v)}
                    aria-label={verPassword ? t("ocultarContrasena") : t("mostrarContrasena")}
                    aria-pressed={verPassword}
                    aria-controls="password"
                    disabled={bloqueado}
                    className="group/ojo absolute right-0 top-0 grid size-11 place-items-center rounded-control
                               text-ex-text-muted transition-colors duration-150 hover:text-ex-text
                               focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ex-blue/50
                               disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={verPassword ? "ocultar" : "mostrar"}
                        initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                        animate={{ opacity: 1, rotate: 0, scale: 1 }}
                        exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                        transition={{ duration: 0.16, ease: SUAVE }}
                        className="grid size-8 place-items-center rounded-[8px] transition-colors duration-150 group-hover/ojo:bg-ex-elevated"
                      >
                        {verPassword ? (
                          <EyeOff className="size-[17px]" aria-hidden />
                        ) : (
                          <Eye className="size-[17px]" aria-hidden />
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                </Campo>
              </motion.div>

              <AnimatePresence initial={false}>
                {mensaje ? (
                  <motion.div
                    key={mensaje}
                    {...despliegue}
                    transition={{ duration: 0.25, ease: SUAVE }}
                    className="overflow-hidden"
                  >
                    {/* Sin role="alert": lo anuncia la región viva de abajo,
                        una sola vez. El cuadro queda ligado a los campos con
                        aria-describedby. Texto en tinta y no en rojo: el rojo
                        claro de la paleta no llega a AA en 13px. */}
                    {mensaje === "bloqueo" ? (
                      <p
                        id={ID_ERROR}
                        className="flex gap-2.5 rounded-control border border-ex-warning/30 bg-ex-warning/10 px-3 py-2.5 text-[13px] leading-snug text-ex-text"
                      >
                        <TriangleAlert className="mt-px size-4 shrink-0 text-ex-warning" aria-hidden />
                        <span>
                          {t.rich("bloqueo", {
                            restante,
                            n: (chunks) => (
                              <span className="font-semibold tabular-nums">{chunks}</span>
                            ),
                          })}
                        </span>
                      </p>
                    ) : (
                      <p
                        id={ID_ERROR}
                        className="flex gap-2.5 rounded-control border border-ex-danger/25 bg-ex-danger/10 px-3 py-2.5 text-[13px] leading-snug text-ex-text"
                      >
                        <CircleAlert className="mt-px size-4 shrink-0 text-ex-danger" aria-hidden />
                        <span>{error}</span>
                      </p>
                    )}
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <motion.div variants={campoEntrada}>
                <Button
                  type="submit"
                  variant="primary"
                  // Deshabilitado de verdad solo durante el bloqueo. Mientras
                  // se envía queda aria-disabled: un botón `disabled` pierde
                  // el foco y el teclado queda en el aire. El doble envío lo
                  // frena el chequeo al comienzo de handleSubmit.
                  disabled={bloqueado}
                  aria-disabled={ocupado || undefined}
                  aria-busy={pending || undefined}
                  className={cn(
                    "group h-11 w-full transition-[background-color,transform,box-shadow] duration-300",
                    estilos.brillo,
                    ocupado && "cursor-progress active:scale-100"
                  )}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={exito ? "exito" : pending ? "pendiente" : bloqueado ? "bloqueado" : "listo"}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.18, ease: SUAVE }}
                      className="inline-flex items-center gap-2"
                    >
                      {exito ? (
                        <>
                          {/* El verde va en el círculo y no de fondo del botón:
                              blanco sobre ese verde no llega a AA. */}
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 500, damping: 22 }}
                            className="grid size-5 place-items-center rounded-full bg-ex-success"
                          >
                            <Check className="!size-3" strokeWidth={3.5} aria-hidden />
                          </motion.span>
                          {t("listo")}
                        </>
                      ) : pending ? (
                        <>
                          <Loader2 className="animate-spin" aria-hidden />
                          {t("ingresando")}
                        </>
                      ) : bloqueado ? (
                        <span className="tabular-nums">{t("espera", { n: restante })}</span>
                      ) : (
                        <>
                          {t("boton")}
                          <ArrowRight
                            className="transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                            aria-hidden
                          />
                        </>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </Button>
              </motion.div>
            </form>

            {/* Regiones vivas, siempre montadas (si nacen junto con el texto,
                algunos lectores no lo leen). */}
            <p className="sr-only" role="status" aria-live="polite">
              {estado}
            </p>
            <p className="sr-only" aria-live="assertive" aria-atomic="true">
              <span key={rechazos}>{anuncio}</span>
            </p>
          </div>
        </motion.div>
      </motion.div>
    </MotionConfig>
  );
}

/** Etiqueta + campo con un ícono a la izquierda que se enciende al enfocar. */
function Campo({
  id,
  label,
  icono,
  invalido,
  pie,
  children,
}: {
  id: string;
  label: string;
  icono: React.ReactNode;
  invalido?: boolean;
  pie?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="group space-y-1.5">
      <Label
        htmlFor={id}
        className={cn(
          "transition-colors duration-150 group-focus-within:text-ex-blue",
          invalido && "text-ex-text"
        )}
      >
        {label}
      </Label>
      <div className="relative">
        <span
          className={cn(
            "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ex-text-disabled",
            "transition-[color,transform] duration-200 ease-out",
            "group-focus-within:scale-110 group-focus-within:text-ex-blue",
            invalido && "text-ex-danger"
          )}
        >
          {icono}
        </span>
        {children}
      </div>
      {pie}
    </div>
  );
}

/**
 * Cuántos segundos hay que esperar, o null si el error no es un bloqueo.
 *
 * El cliente de Better Auth normaliza el error y no garantiza qué campos del
 * cuerpo deja pasar, así que se prueban tres fuentes en orden de preferencia:
 * el campo propio, el texto del mensaje, y por último el minuto que sabemos
 * que dura el bloqueo. Lo que no se adivina es *si* está bloqueado: eso lo
 * dice el 429 o nuestro código, nada más.
 */
function segundosDeBloqueo(error: unknown): number | null {
  if (typeof error !== "object" || error === null) return null;

  const datos = error as {
    status?: number;
    code?: string;
    message?: string;
    segundosRestantes?: unknown;
  };

  const esBloqueo = datos.status === 429 || datos.code === "DEMASIADOS_INTENTOS";
  if (!esBloqueo) return null;

  if (typeof datos.segundosRestantes === "number" && datos.segundosRestantes > 0) {
    return datos.segundosRestantes;
  }

  const delMensaje = datos.message?.match(/(\d+)\s*segundos?/i);
  if (delMensaje) {
    const segundos = Number(delMensaje[1]);
    if (Number.isFinite(segundos) && segundos > 0) return segundos;
  }

  return 60;
}
