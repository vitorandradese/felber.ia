import React from 'react';

const Loader: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#cad231]"></div>
      <p className="text-[#cad231] font-semibold">A IA está criando mágica...</p>
    </div>
  );
};

export default Loader;