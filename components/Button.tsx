import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'whatsapp' | 'danger' | 'ghost';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '',
  ...props 
}) => {
  const baseStyle = "px-6 py-3 rounded-lg font-bold transition-all transform hover:-translate-y-0.5 active:translate-y-0 shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-brand-red text-white hover:bg-red-600 shadow-red-200",
    secondary: "bg-white text-brand-dark border-2 border-gray-200 hover:border-brand-red hover:text-brand-red",
    whatsapp: "bg-[#25D366] text-white hover:bg-[#128C7E] shadow-green-200",
    danger: "bg-gray-100 text-gray-500 hover:bg-red-100 hover:text-red-500",
    ghost: "bg-transparent shadow-none hover:bg-gray-100 text-gray-600"
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};