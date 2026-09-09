"use client";
import { useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Plus, Trash2, ArrowUp, ArrowDown, Ticket } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ArtSlotField } from "@/components/admin/editor/ArtSlotField";
import type { MoratConfigInput } from "@/lib/schemas";

interface Props {
  eventoId: string;
}

const ESTADOS = [
  { value: "active", label: "A la venta" },
  { value: "soon", label: "Próximamente" },
  { value: "soldout", label: "Agotada" },
  { value: "hidden", label: "Oculta" },
] as const;

const ENTRADA_NUEVA = {
  nombre: "",
  nota: "",
  precio: "",
  estado: "active" as const,
  link: "",
  destacada: false,
};

/** Ticket types of a single night. */
function EntradasDeFuncion({ funcionIndex }: { funcionIndex: number }) {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<MoratConfigInput>();

  const { fields, append, remove } = useFieldArray({
    control,
    name: `funciones.${funcionIndex}.entradas` as const,
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium opacity-60">Tipos de entrada</span>
        <Button type="button" variant="secondary" size="sm" onClick={() => append(ENTRADA_NUEVA)}>
          <Plus className="h-4 w-4" />
          Entrada
        </Button>
      </div>

      {fields.length === 0 && (
        <p className="text-sm opacity-50 py-4 text-center">
          Esta función todavía no tiene entradas.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((field, idx) => {
          const eErrors = errors.funciones?.[funcionIndex]?.entradas?.[idx];

          return (
            <div
              key={field.id}
              className="flex flex-col gap-3 rounded-card border border-line-light dark:border-line-dark p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium opacity-60">Entrada {idx + 1}</span>
                <button
                  type="button"
                  aria-label={`Eliminar entrada ${idx + 1}`}
                  onClick={() => remove(idx)}
                  className="h-7 w-7 inline-flex items-center justify-center rounded-input hover:bg-brand/10 text-brand transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <Input
                label="Nombre"
                id={`funciones.${funcionIndex}.entradas.${idx}.nombre`}
                placeholder="Ej: General"
                {...register(`funciones.${funcionIndex}.entradas.${idx}.nombre`)}
                error={eErrors?.nombre?.message}
              />

              <Input
                label="Precio"
                id={`funciones.${funcionIndex}.entradas.${idx}.precio`}
                placeholder="Ej: REF 50"
                {...register(`funciones.${funcionIndex}.entradas.${idx}.precio`)}
              />

              <Input
                label="Nota (opcional)"
                id={`funciones.${funcionIndex}.entradas.${idx}.nota`}
                placeholder="Ej: Incluye acceso temprano"
                {...register(`funciones.${funcionIndex}.entradas.${idx}.nota`)}
              />

              <Select
                label="Estado"
                id={`funciones.${funcionIndex}.entradas.${idx}.estado`}
                {...register(`funciones.${funcionIndex}.entradas.${idx}.estado`)}
              >
                {ESTADOS.map((e) => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
              </Select>

              <Input
                label="Link de compra"
                id={`funciones.${funcionIndex}.entradas.${idx}.link`}
                placeholder="https://..."
                {...register(`funciones.${funcionIndex}.entradas.${idx}.link`)}
              />

              <Switch
                id={`funciones.${funcionIndex}.entradas.${idx}.destacada`}
                label="Destacar esta entrada"
                {...register(`funciones.${funcionIndex}.entradas.${idx}.destacada`)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Benefit bullets are a string[], managed with watch + setValue rather than
 * useFieldArray, which only handles object arrays. Same pattern the song list
 * uses.
 */
function BeneficiosSuite() {
  const { register, watch, setValue } = useFormContext<MoratConfigInput>();
  const beneficios: string[] = watch("suite.beneficios") ?? [];
  const [nuevo, setNuevo] = useState("");

  function add() {
    const t = nuevo.trim();
    if (!t) return;
    setValue("suite.beneficios", [...beneficios, t], { shouldDirty: true });
    setNuevo("");
  }
  function quitar(idx: number) {
    setValue(
      "suite.beneficios",
      beneficios.filter((_, i) => i !== idx),
      { shouldDirty: true }
    );
  }
  function mover(from: number, to: number) {
    if (to < 0 || to >= beneficios.length) return;
    const next = [...beneficios];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setValue("suite.beneficios", next, { shouldDirty: true });
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium">Beneficios</label>

      <div className="flex gap-2">
        <Input
          id="nuevo-beneficio"
          placeholder="Ej: Lounge VIP con Wi-Fi; baños y barra propios."
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          className="flex-1"
          aria-label="Nuevo beneficio"
        />
        <Button type="button" variant="secondary" size="sm" onClick={add}>
          <Plus className="h-4 w-4" />
          Agregar
        </Button>
      </div>

      {beneficios.length === 0 && (
        <p className="text-sm opacity-50 py-2">Sin beneficios cargados.</p>
      )}

      {beneficios.map((b, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              aria-label="Mover arriba"
              disabled={idx === 0}
              onClick={() => mover(idx, idx - 1)}
              className="h-5 w-5 inline-flex items-center justify-center rounded hover:bg-base-light dark:hover:bg-base-dark disabled:opacity-30 transition-colors"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Mover abajo"
              disabled={idx === beneficios.length - 1}
              onClick={() => mover(idx, idx + 1)}
              className="h-5 w-5 inline-flex items-center justify-center rounded hover:bg-base-light dark:hover:bg-base-dark disabled:opacity-30 transition-colors"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
          <Input
            id={`suite.beneficios-${idx}`}
            {...register(`suite.beneficios.${idx}`)}
            defaultValue={b}
            className="flex-1"
            aria-label={`Beneficio ${idx + 1}`}
          />
          <button
            type="button"
            aria-label={`Eliminar beneficio ${idx + 1}`}
            onClick={() => quitar(idx)}
            className="h-8 w-8 inline-flex items-center justify-center rounded-input hover:bg-brand/10 text-brand transition-colors shrink-0"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function EntradasSection({ eventoId }: Props) {
  const { control, register, watch } = useFormContext<MoratConfigInput>();

  const suiteVisible = watch("suite.mostrar");
  const suiteLink = (watch("suite.linkReserva") ?? "").trim();

  const colaActiva = watch("cola.activa");
  const colaRecurso = (watch("cola.recurso") ?? "").trim();

  const { fields, append, remove, move } = useFieldArray({ control, name: "funciones" });
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  return (
    <section id="entradas" className="flex flex-col gap-4 scroll-mt-32">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Entradas</h2>
          <p className="text-sm opacity-60 mt-0.5">
            Una función por noche. Cada una lleva su encabezado y sus tipos de entrada, con link
            propio por botón.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => append({ heading: "", entradas: [] })}
        >
          <Plus className="h-4 w-4" />
          Función
        </Button>
      </div>

      <Card>
        <Input
          label="Nota sobre las entradas"
          id="entradasNota"
          placeholder="Ej: Mismo show las dos noches — elegí la fecha que prefieras."
          {...register("entradasNota")}
        />
      </Card>

      <Card className="flex flex-col gap-5">
        <div>
          <h3 className="text-sm font-semibold">Suite destacada</h3>
          <p className="text-xs opacity-60 mt-0.5">
            Va arriba de las entradas, ocupando las dos columnas. Su botón no lleva a comprar:
            abre una ventana con el detalle y ahí está el botón de reserva.
          </p>
        </div>

        <Switch id="suite.mostrar" label="Mostrar la suite" {...register("suite.mostrar")} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Antetítulo"
            id="suite.kicker"
            placeholder="Ej: Cusica"
            {...register("suite.kicker")}
          />
          <Input
            label="Nombre"
            id="suite.nombre"
            placeholder="Ej: Experience Box Suites"
            {...register("suite.nombre")}
          />
          <Input
            label="Subtítulo"
            id="suite.subtitulo"
            placeholder="Ej: (10 personas por Suite)"
            {...register("suite.subtitulo")}
          />
          <Input
            label="Precio"
            id="suite.precio"
            placeholder="Ej: 3.000$"
            {...register("suite.precio")}
          />
          <Input
            label="Texto del botón"
            id="suite.labelBoton"
            placeholder="Ej: Ver Información"
            {...register("suite.labelBoton")}
          />
        </div>

        <BeneficiosSuite />

        <Textarea
          label="Cierre"
          id="suite.cierre"
          rows={3}
          placeholder="La frase que va en el recuadro, debajo de los beneficios."
          {...register("suite.cierre")}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Texto del botón de reserva"
            id="suite.labelReserva"
            placeholder="Ej: Reservar Suite"
            {...register("suite.labelReserva")}
          />
          <Input
            label="Link del formulario"
            id="suite.linkReserva"
            placeholder="https://..."
            {...register("suite.linkReserva")}
          />
        </div>

        {suiteVisible && suiteLink === "" && (
          <p className="text-sm text-brand">
            Falta el link del formulario: el botón de reserva se ve igual pero no navega.
          </p>
        )}
      </Card>

      <Card className="flex flex-col gap-5">
        <div>
          <h3 className="text-sm font-semibold">Cola virtual</h3>
          <p className="text-xs opacity-60 mt-0.5">
            Sala de espera antes de mandar al comprador al skin de Ticketmundo. Una sola fila
            para todo el evento: las dos noches comparten cupo.
          </p>
        </div>

        <Switch
          id="cola.activa"
          label="Activar la cola"
          hint="Apagada, los botones Comprar van directo al link, como hasta ahora."
          {...register("cola.activa")}
        />

        <div className="flex flex-col gap-1">
          <Input
            label="Nombre del recurso"
            id="cola.recurso"
            placeholder="Ej: morat-en-venezuela-2026"
            {...register("cola.recurso")}
          />
          <span className="text-xs opacity-60">
            Tiene que coincidir con el recurso dado de alta en el servicio de throttle. Si no
            coincide, la cola no limita nada.
          </span>
        </div>

        {colaActiva && colaRecurso === "" && (
          <p className="text-sm text-brand">
            La cola está activada pero sin recurso, así que no se aplica. Completá el nombre.
          </p>
        )}

        <p className="text-xs opacity-60">
          Si el servicio de cola no responde, los compradores pasan igual. Es a propósito: una
          caída de la cola no debe frenar la venta.
        </p>
      </Card>

      {fields.length === 0 && (
        <Card className="flex flex-col items-center gap-2 py-10 opacity-50">
          <Ticket className="h-8 w-8" />
          <p className="text-sm">Sin funciones cargadas.</p>
        </Card>
      )}

      <div className="flex flex-col gap-4">
        {fields.map((field, idx) => (
          <Card key={field.id} className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  aria-label="Mover arriba"
                  disabled={idx === 0}
                  onClick={() => move(idx, idx - 1)}
                  className="h-5 w-5 inline-flex items-center justify-center rounded hover:bg-base-light dark:hover:bg-base-dark disabled:opacity-30 transition-colors"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Mover abajo"
                  disabled={idx === fields.length - 1}
                  onClick={() => move(idx, idx + 1)}
                  className="h-5 w-5 inline-flex items-center justify-center rounded hover:bg-base-light dark:hover:bg-base-dark disabled:opacity-30 transition-colors"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>

              <Input
                id={`funciones.${idx}.heading`}
                placeholder="Ej: Día 1 · Sábado 12 de Diciembre"
                aria-label={`Encabezado de la función ${idx + 1}`}
                {...register(`funciones.${idx}.heading`)}
                className="flex-1"
              />

              <button
                type="button"
                aria-label={`Eliminar función ${idx + 1}`}
                onClick={() => setDeleteIndex(idx)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-input hover:bg-brand/10 text-brand transition-colors shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <EntradasDeFuncion funcionIndex={idx} />
          </Card>
        ))}
      </div>

      <ArtSlotField
        name="arteTituloEntradas"
        eventoId={eventoId}
        title='Arte del título "Entradas"'
        hint="Sin imagen se usa el título tipográfico de la gira."
        showLink={false}
      />

      <ConfirmDialog
        open={deleteIndex !== null}
        title="Eliminar función"
        message="Se eliminan también todos sus tipos de entrada. ¿Seguro?"
        confirmLabel="Eliminar"
        danger
        onConfirm={() => {
          if (deleteIndex !== null) remove(deleteIndex);
          setDeleteIndex(null);
        }}
        onCancel={() => setDeleteIndex(null)}
      />
    </section>
  );
}
