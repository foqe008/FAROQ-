
import React from 'react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}

const AmountInput: React.FC<Props> = ({ value, onChange, placeholder, className, autoFocus }) => {
  const formatValue = (val: string) => {
    if (!val) return '';
    const parts = val.replace(/[^\d.]/g, '').split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.length > 1 ? `${parts[0]}.${parts[1].slice(0, 2)}` : parts[0];
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/,/g, '');
    if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
      onChange(rawValue);
    }
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      placeholder={placeholder}
      className={`${className} text-center appearance-none`}
      value={formatValue(value)}
      onChange={handleChange}
      autoComplete="off"
      autoFocus={autoFocus}
      style={{ 
        direction: 'ltr',
        WebkitAppearance: 'none',
        MozAppearance: 'textfield'
      }}
    />
  );
};

export default AmountInput;
