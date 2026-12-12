import { MAX_QTY } from '../../domain/cart';
import { useI18n } from '../../i18n/context';

interface Props {
  value: number;
  onChange: (qty: number) => void;
  label: string;
  min?: number;
}

export function QtyStepper({ value, onChange, label, min = 1 }: Props) {
  const { t } = useI18n();
  return (
    <div className="qty" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={t.product.decrease}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button
        type="button"
        aria-label={t.product.increase}
        disabled={value >= MAX_QTY}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
