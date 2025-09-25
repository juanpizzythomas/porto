import React from 'react';
import './Loading.css';

const Loading = ({
  variant = 'spinner',
  size = 'medium',
  color = 'primary',
  text,
  fullScreen = false,
  className = '',
  ...props
}) => {
  const baseClass = 'loading';
  const variantClass = `loading--${variant}`;
  const sizeClass = `loading--${size}`;
  const colorClass = `loading--${color}`;
  const fullScreenClass = fullScreen ? 'loading--full-screen' : '';

  const loadingClasses = [
    baseClass,
    variantClass,
    sizeClass,
    colorClass,
    fullScreenClass,
    className
  ].filter(Boolean).join(' ');

  const renderSpinner = () => (
    <div className="loading__spinner">
      <svg viewBox="0 0 24 24" className="loading__svg">
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          className="loading__circle"
        />
      </svg>
    </div>
  );

  const renderDots = () => (
    <div className="loading__dots">
      <div className="loading__dot"></div>
      <div className="loading__dot"></div>
      <div className="loading__dot"></div>
    </div>
  );

  const renderPulse = () => (
    <div className="loading__pulse"></div>
  );

  const renderSkeleton = () => (
    <div className="loading__skeleton">
      <div className="loading__skeleton-line"></div>
      <div className="loading__skeleton-line"></div>
      <div className="loading__skeleton-line"></div>
    </div>
  );

  const renderContent = () => {
    switch (variant) {
      case 'dots':
        return renderDots();
      case 'pulse':
        return renderPulse();
      case 'skeleton':
        return renderSkeleton();
      case 'spinner':
      default:
        return renderSpinner();
    }
  };

  if (fullScreen) {
    return (
      <div className={loadingClasses} {...props}>
        <div className="loading__overlay">
          <div className="loading__content">
            {renderContent()}
            {text && <div className="loading__text">{text}</div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={loadingClasses} {...props}>
      {renderContent()}
      {text && <div className="loading__text">{text}</div>}
    </div>
  );
};

export default Loading; 