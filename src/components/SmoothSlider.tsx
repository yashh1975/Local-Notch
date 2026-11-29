import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface SmoothSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  title?: string;
  onChange: (value: number) => void;
}

export const SmoothSlider: React.FC<SmoothSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  title,
  onChange,
}) => {
  const clamp = (next: number) => Math.min(max, Math.max(min, next));

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? step : -step;
    onChange(clamp(value + delta));
  };

  return (
    <div className="smooth-slider" title={title} onWheel={handleWheel}>
      <span className="slider-label">{label}</span>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(clamp(value - step))}
        aria-label={`Decrease ${label}`}
      >
        <Minus size={10} />
      </button>
      <input
        type="range"
        className="range-input"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(clamp(value + step))}
        aria-label={`Increase ${label}`}
      >
        <Plus size={10} />
      </button>
      <span className="slider-value">
        {value}
        {unit}
      </span>
    </div>
  );
};
