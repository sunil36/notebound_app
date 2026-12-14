import { ArrowDown, ArrowUp } from 'lucide-react';

interface ReorderControlsProps {
  label: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  disabled?: boolean;
}

export function ReorderControls({
  label,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  disabled = false,
}: ReorderControlsProps) {
  return (
    <>
      <button
        type="button"
        className="icon-btn"
        aria-label={`Move ${label} up`}
        disabled={disabled || !canMoveUp}
        onClick={onMoveUp}
      >
        <ArrowUp size={15} />
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={`Move ${label} down`}
        disabled={disabled || !canMoveDown}
        onClick={onMoveDown}
      >
        <ArrowDown size={15} />
      </button>
    </>
  );
}
