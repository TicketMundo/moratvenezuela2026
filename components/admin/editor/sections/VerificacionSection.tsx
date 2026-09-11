"use client";
import { useFormContext } from "react-hook-form";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Switch } from "@/components/ui/Switch";
import type { MoratConfigInput } from "@/lib/schemas";

export function VerificacionSection() {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<MoratConfigInput>();

  const activa = watch("verificacion.mostrar");
  const eventoId = Number(watch("verificacion.eventoId") ?? 0);

  return (
    <section id="verificacion" className="flex flex-col gap-4 scroll-mt-32">
      <div>
        <h2 className="text-lg font-semibold">Verificación de compra</h2>
        <p className="text-sm opacity-60 mt-0.5">
          Va después de las entradas. Deja que el comprador pida el reenvío de su e-ticket sin
          escribirle a nadie.
        </p>
      </div>

      <Card className="flex flex-col gap-5">
        <Switch
          id="verificacion.mostrar"
          label="Mostrar la sección"
          {...register("verificacion.mostrar")}
        />

        {/* Next to the switch, not only further down: flipping it on is where
            the missing id actually surprises you. */}
        {activa && eventoId <= 0 && (
          <p className="text-sm text-brand">
            Falta el <strong>ID del evento</strong> más abajo. Sin ese número la sección no
            aparece en el landing, por más que el switch esté activo.
          </p>
        )}

        <Input
          label="Título"
          id="verificacion.titulo"
          placeholder="Ej: ¿Hiciste una compra y no te ha llegado tu correo?"
          {...register("verificacion.titulo")}
        />

        <Textarea
          label="Texto de apoyo"
          id="verificacion.texto"
          rows={2}
          placeholder="Una línea corta bajo el título. Podés dejarlo vacío."
          {...register("verificacion.texto")}
        />

        <Input
          label="Texto del botón"
          id="verificacion.labelBoton"
          placeholder="Ej: Verifica tu compra"
          {...register("verificacion.labelBoton")}
        />
      </Card>

      <Card className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <Input
            label="ID del evento en Ticketmundo"
            id="verificacion.eventoId"
            type="number"
            inputMode="numeric"
            placeholder="Ej: 3243"
            {...register("verificacion.eventoId")}
            error={errors.verificacion?.eventoId?.message}
          />
          <span className="text-xs opacity-60">
            Es el <code>evento_id</code> contra el que se busca la compra. Si está en 0, la
            sección no se muestra por más que el switch esté activo.
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <Input
            label="Correo de atención al cliente"
            id="verificacion.emailSoporte"
            placeholder="Ej: Atencionalcliente@ticketmundo.com"
            {...register("verificacion.emailSoporte")}
          />
          <span className="text-xs opacity-60">
            Se ofrece como escalamiento en todos los resultados: cuando el correo ya se había
            enviado, cuando no hay compras y cuando algo falla.
          </span>
        </div>

        {activa && eventoId <= 0 && (
          <p className="text-sm text-brand">
            Falta el ID del evento, así que la sección no va a aparecer en el landing.
          </p>
        )}
      </Card>

      <Card className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Sobre el captcha</h3>
        <p className="text-xs opacity-60">
          El formulario usa reCAPTCHA v3 y se verifica en el servidor. Necesita dos variables de
          entorno: <code>NEXT_PUBLIC_RECAPTCHA_SITE_KEY</code> y{" "}
          <code>RECAPTCHA_SECRET_KEY</code>.
        </p>
        <p className="text-xs opacity-60">
          Sin esas claves el formulario sigue funcionando, pero el captcha no se valida y queda
          registrado un aviso en los logs del servidor.
        </p>
      </Card>
    </section>
  );
}
