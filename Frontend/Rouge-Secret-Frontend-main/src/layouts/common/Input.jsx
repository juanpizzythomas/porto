import React, { forwardRef } from 'react';
import './Input.css';

const Input = forwardRef(({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  onBlur,
  onFocus,
  error,
  disabled = false,
  required = false,
  fullWidth = false,
  size = 'medium',
  variant = 'default',
  icon,
  iconPosition = 'left',
  className = '',
  ...props
}, ref) => {
  const baseClass = 'input';
  const sizeClass = `input--${size}`;
  const variantClass = `input--${variant}`;
  const widthClass = fullWidth ? 'input--full-width' : '';
  const errorClass = error ? 'input--error' : '';
  const disabledClass = disabled ? 'input--disabled' : '';
  const hasIconClass = icon ? `input--has-icon input--icon-${iconPosition}` : '';

  const inputClasses = [
    baseClass,
    sizeClass,
    variantClass,
    widthClass,
    errorClass,
    disabledClass,
    hasIconClass,
    className
  ].filter(Boolean).join(' ');

  const handleChange = (e) => {
    if (!disabled && onChange) {
      onChange(e);
    }
  };

  const handleBlur = (e) => {
    if (!disabled && onBlur) {
      onBlur(e);
    }
  };

  const handleFocus = (e) => {
    if (!disabled && onFocus) {
      onFocus(e);
    }
  };

  return (
    <div className="input-wrapper">
      {label && (
        <label className="input__label">
          {label}
          {required && <span className="input__required">*</span>}
        </label>
      )}
      
      <div className="input__container">
        {icon && iconPosition === 'left' && (
          <span className="input__icon input__icon--left">
            {icon}
          </span>
        )}
        
        <input
          ref={ref}
          type={type}
          className={inputClasses}
          placeholder={placeholder}
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          onFocus={handleFocus}
          disabled={disabled}
          required={required}
          {...props}
        />
        
        {icon && iconPosition === 'right' && (
          <span className="input__icon input__icon--right">
            {icon}
          </span>
        )}
      </div>
      
      {error && (
        <div className="input__error">
          {error}
        </div>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input; 