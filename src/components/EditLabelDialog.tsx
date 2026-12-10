import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLabelCanEdit, useUpdateLabel } from "@/api/hooks/useLabels";
import {
  useCompositions,
  usePackageTypes,
  useViscosities,
} from "@/api/hooks/useMaintenanceItems";
import type { LabelItemInput } from "@/api/services/labelsService";
import {
  MAINTENANCE_SERVICES,
  findMaintenanceService,
} from "@/lib/maintenanceServices";
import { feedback } from "@/lib/feedback";

/** Dados mínimos de uma etiqueta para edição (LabelDTO). */
export type EditableLabel = {
  id: string;
  mileage: number;
  itemsApplied?: Array<{
    providedServiceId: number;
    brand?: string | null;
    specification?: string | null;
    composition?: string | null;
    viscosity?: string | null;
    packageType?: string | null;
    nextChangeInKm?: number | null;
  }> | null;
};

type ItemForm = {
  maintenanceType: number | null;
  type: string;
  brand: string;
  composition: string;
  viscosity: string;
  specification: string;
  nextChangeInKm: string;
};

const EMPTY_ITEM: ItemForm = {
  maintenanceType: null,
  type: "",
  brand: "",
  composition: "",
  viscosity: "",
  specification: "",
  nextChangeInKm: "",
};

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

function ItemFields({
  item,
  onChange,
}: {
  item: ItemForm;
  onChange: (patch: Partial<ItemForm>) => void;
}) {
  const isOil = !!findMaintenanceService(item.maintenanceType)?.isOil;
  const { data: packageTypes = [] } = usePackageTypes();
  const { data: compositions = [] } = useCompositions();
  const compositionId =
    compositions.find((c) => c.name === item.composition)?.id ?? null;
  const { data: viscosities = [] } = useViscosities(
    isOil ? compositionId : null,
  );

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <label className="text-xs font-medium text-gray-700">Serviço</label>
        <select
          value={item.maintenanceType ?? ""}
          onChange={(e) => {
            const id = e.target.value ? Number(e.target.value) : null;
            const oil = !!findMaintenanceService(id)?.isOil;
            onChange({
              maintenanceType: id,
              ...(oil ? {} : { composition: "", viscosity: "" }),
            });
          }}
          className={selectClass}
        >
          <option value="">Selecione</option>
          {MAINTENANCE_SERVICES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-gray-700">Marca</label>
        <Input
          maxLength={100}
          value={item.brand}
          onChange={(e) => onChange({ brand: e.target.value })}
        />
      </div>
      <div>
        <label className="text-xs font-medium text-gray-700">Embalagem</label>
        <select
          value={item.type}
          onChange={(e) => onChange({ type: e.target.value })}
          className={selectClass}
        >
          <option value="">Não informado</option>
          {packageTypes.map((t) => (
            <option key={t.id} value={t.name}>
              {t.name}
            </option>
          ))}
          {item.type && !packageTypes.some((t) => t.name === item.type) && (
            <option value={item.type}>{item.type}</option>
          )}
        </select>
      </div>
      {isOil && (
        <>
          <div>
            <label className="text-xs font-medium text-gray-700">
              Composição
            </label>
            <select
              value={item.composition}
              onChange={(e) =>
                onChange({ composition: e.target.value, viscosity: "" })
              }
              className={selectClass}
            >
              <option value="">Não informada</option>
              {compositions.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700">
              Viscosidade
            </label>
            <select
              value={item.viscosity}
              onChange={(e) => onChange({ viscosity: e.target.value })}
              disabled={!item.composition}
              className={selectClass}
            >
              <option value="">Não informada</option>
              {viscosities.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name}
                </option>
              ))}
              {item.viscosity &&
                !viscosities.some((v) => v.name === item.viscosity) && (
                  <option value={item.viscosity}>{item.viscosity}</option>
                )}
            </select>
          </div>
        </>
      )}
      <div>
        <label className="text-xs font-medium text-gray-700">
          Especificação
        </label>
        <Input
          maxLength={100}
          value={item.specification}
          onChange={(e) => onChange({ specification: e.target.value })}
        />
      </div>
      <div>
        <label className="text-xs font-medium text-gray-700">
          Próxima troca (KM do hodômetro)
        </label>
        <Input
          type="number"
          inputMode="numeric"
          value={item.nextChangeInKm}
          onChange={(e) => onChange({ nextChangeInKm: e.target.value })}
        />
      </div>
    </div>
  );
}

type EditLabelDialogProps = {
  label: EditableLabel | null;
  onOpenChange: (open: boolean) => void;
};

/** Edição de etiqueta (PUT /labels/{id}), liberada só nas primeiras 24h. */
export default function EditLabelDialog({
  label,
  onOpenChange,
}: EditLabelDialogProps) {
  const [mileage, setMileage] = useState("");
  const [items, setItems] = useState<ItemForm[]>([]);

  const canEditQuery = useLabelCanEdit(label?.id ?? null);
  const updateLabel = useUpdateLabel();

  useEffect(() => {
    if (!label) return;
    setMileage(String(label.mileage ?? ""));
    setItems(
      (label.itemsApplied ?? []).map((item) => ({
        maintenanceType: item.providedServiceId ?? null,
        type: item.packageType ?? "",
        brand: item.brand ?? "",
        composition: item.composition ?? "",
        viscosity: item.viscosity ?? "",
        specification: item.specification ?? "",
        nextChangeInKm:
          item.nextChangeInKm !== null && item.nextChangeInKm !== undefined
            ? String(item.nextChangeInKm)
            : "",
      })),
    );
  }, [label]);

  const updateItem = (index: number, patch: Partial<ItemForm>) =>
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );

  const handleSave = () => {
    if (!label) return;
    const km = Number(mileage);
    if (!mileage || !Number.isInteger(km) || km < 0) {
      feedback.error({
        title: "KM inválido",
        message: "Informe o KM do veículo no momento do serviço.",
      });
      return;
    }
    if (items.length === 0) {
      feedback.error({
        title: "Etiqueta sem itens",
        message: "A etiqueta precisa ter pelo menos um item.",
      });
      return;
    }

    const payload: LabelItemInput[] = [];
    for (const [index, item] of items.entries()) {
      const nextKm = Number(item.nextChangeInKm);
      if (item.maintenanceType === null || !item.brand.trim()) {
        feedback.error({
          title: `Item ${index + 1} incompleto`,
          message: "Selecione o serviço e informe a marca.",
        });
        return;
      }
      if (!Number.isInteger(nextKm) || nextKm <= km) {
        feedback.error({
          title: `Item ${index + 1}: KM da próxima troca inválido`,
          message: `Informe o KM do hodômetro da próxima troca, maior que ${km}.`,
        });
        return;
      }
      const isOil = !!findMaintenanceService(item.maintenanceType)?.isOil;
      payload.push({
        maintenanceType: item.maintenanceType,
        brand: item.brand.trim(),
        type: item.type || undefined,
        composition: isOil ? item.composition || undefined : undefined,
        viscosity: isOil ? item.viscosity || undefined : undefined,
        specification: item.specification.trim() || undefined,
        nextChangeInKm: nextKm,
      });
    }

    updateLabel.mutate(
      { labelId: label.id, mileage: km, itemsApplied: payload },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  const canEdit = canEditQuery.data === true;

  return (
    <Dialog open={!!label} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar etiqueta</DialogTitle>
          <DialogDescription>
            A edição só é permitida nas primeiras 24 horas após a emissão.
          </DialogDescription>
        </DialogHeader>

        {canEditQuery.isLoading ? (
          <p className="text-sm text-gray-500 flex items-center gap-2">
            <Loader2 className="animate-spin h-4 w-4" />
            Verificando se a etiqueta ainda pode ser editada...
          </p>
        ) : canEditQuery.isError ? (
          <p className="text-sm text-red-600">
            Não foi possível verificar se a etiqueta pode ser editada. Tente
            novamente mais tarde.
          </p>
        ) : !canEdit ? (
          <p className="text-sm text-gray-700">
            O prazo de 24 horas para editar esta etiqueta já terminou.
          </p>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-700">
                KM no momento do serviço
              </label>
              <Input
                type="number"
                inputMode="numeric"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
              />
            </div>

            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-lg border border-gray-200 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-brand-black">
                    Item {index + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setItems((prev) => prev.filter((_, i) => i !== index))
                    }
                    aria-label={`Remover item ${index + 1}`}
                  >
                    <Trash2 className="text-red-600" />
                  </Button>
                </div>
                <ItemFields
                  item={item}
                  onChange={(patch) => updateItem(index, patch)}
                />
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              onClick={() => setItems((prev) => [...prev, { ...EMPTY_ITEM }])}
            >
              <Plus />
              Adicionar item
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {canEdit && (
            <Button
              onClick={handleSave}
              disabled={updateLabel.isPending}
              className="bg-brand hover:bg-brand-hover text-white"
            >
              {updateLabel.isPending && <Loader2 className="animate-spin" />}
              Salvar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
