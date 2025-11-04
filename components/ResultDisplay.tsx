import React, { useState, useEffect } from 'react';
import Loader from './Loader';
import type { ImageState } from '../types';
import { DownloadIcon, SparklesIcon, ZoomInIcon, CloseIcon, PlusIcon, MinusIcon, RefreshIcon } from './icons';

interface ResultDisplayProps {
  originalImages: ImageState[] | null;
  generatedImages: string[] | null;
  isLoading: boolean;
}

const filterOptions = [
  { name: 'Nenhum', value: 'none' },
  { name: 'Preto e Branco', value: 'grayscale(100%)' },
  { name: 'Sépia', value: 'sepia(100%)' },
  { name: 'Vintage', value: 'saturate(1.2) contrast(0.85) brightness(1.1) sepia(0.3)' },
];

const ZoomModal: React.FC<{ imageSrc: string | null; onClose: () => void }> = ({ imageSrc, onClose }) => {
    const [scale, setScale] = useState(1);

    // Reset zoom when a new image is opened
    useEffect(() => {
        setScale(1);
    }, [imageSrc]);

    if (!imageSrc) return null;

    const handleZoomIn = () => setScale(prev => Math.min(prev * 1.2, 3)); // Max zoom 3x
    const handleZoomOut = () => setScale(prev => Math.max(prev / 1.2, 0.5)); // Min zoom 0.5x
    const handleResetZoom = () => setScale(1);

    return (
        <div 
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 overflow-hidden"
            onClick={onClose} // Close on backdrop click
        >
            <button 
                onClick={onClose}
                className="absolute top-4 right-4 text-white hover:text-gray-300 z-50 p-1 bg-black/50 rounded-full transition-opacity"
                aria-label="Fechar zoom"
            >
                <CloseIcon className="w-8 h-8" />
            </button>
            
            {/* Image container */}
            <div 
                className="relative max-w-full max-h-full flex items-center justify-center" 
                onClick={(e) => e.stopPropagation()}
            >
                <img 
                    src={imageSrc} 
                    alt="Imagem ampliada" 
                    className="object-contain max-w-[90vw] max-h-[90vh] rounded-lg shadow-2xl transition-transform duration-200"
                    style={{ transform: `scale(${scale})` }}
                />
            </div>
            
            {/* Zoom Controls */}
            <div 
                className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 p-2 rounded-full z-50"
                onClick={(e) => e.stopPropagation()}
            >
                 <button onClick={handleZoomOut} className="p-2 text-white rounded-full hover:bg-white/20 transition-colors" aria-label="Diminuir zoom" title="Diminuir zoom">
                    <MinusIcon className="w-6 h-6" />
                </button>
                <button onClick={handleResetZoom} className="p-2 text-white rounded-full hover:bg-white/20 transition-colors" aria-label="Resetar zoom" title="Resetar zoom">
                    <RefreshIcon className="w-6 h-6" />
                </button>
                <button onClick={handleZoomIn} className="p-2 text-white rounded-full hover:bg-white/20 transition-colors" aria-label="Aumentar zoom" title="Aumentar zoom">
                    <PlusIcon className="w-6 h-6" />
                </button>
            </div>
        </div>
    );
};

const ImageCard: React.FC<{
  title: string;
  imageSrc: string | null;
  onZoom?: () => void;
  isGenerated: boolean;
  filter: string;
  onFilterChange: (filterValue: string) => void;
}> = ({ title, imageSrc, onZoom, isGenerated, filter, onFilterChange }) => {

  const handleDownload = () => {
    if (!imageSrc) return;

    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        alert("Não foi possível processar a imagem para download.");
        return;
      }

      ctx.filter = filter;
      ctx.drawImage(image, 0, 0);

      const link = document.createElement('a');
      const fileExtension = imageSrc.startsWith('data:image/jpeg') ? 'jpeg' : 'png';
      link.href = canvas.toDataURL(`image/${fileExtension}`);
      link.download = `ai_post_${title.toLowerCase().replace(/\s/g, '_')}.${fileExtension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    image.onerror = () => {
      alert("Erro ao carregar a imagem para aplicar o filtro.");
    };
    image.src = imageSrc;
  };

  return (
    <div className="w-full flex flex-col items-center space-y-3">
      <div className="relative w-full group">
        <div className="w-full aspect-auto bg-gray-800 rounded-lg overflow-hidden border border-gray-700 flex items-center justify-center min-h-[200px]">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={title}
              className="object-contain h-full w-full"
              style={{ filter }}
            />
          ) : (
            <span className="text-gray-500">A imagem aparecerá aqui</span>
          )}
        </div>
        {imageSrc && (isGenerated || onZoom) && (
          <div className="absolute top-3 right-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {onZoom && (
              <button
                onClick={onZoom}
                className="bg-black/50 text-white p-2 rounded-full hover:bg-black/75 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#cad231]"
                aria-label="Ampliar imagem"
                title="Ampliar imagem"
              >
                <ZoomInIcon className="w-5 h-5" />
              </button>
            )}
            {isGenerated && (
              <button
                onClick={handleDownload}
                className="bg-black/50 text-white p-2 rounded-full hover:bg-black/75 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#cad231]"
                aria-label="Fazer download da imagem"
                title="Fazer download da imagem"
              >
                <DownloadIcon className="w-5 h-5" />
              </button>
            )}
          </div>
        )}
      </div>
      <h3 className="text-lg font-semibold text-gray-400">{title}</h3>
      {isGenerated && imageSrc && (
        <div className="w-full mt-2">
          <label htmlFor={`filter-select-${title}`} className="text-sm text-gray-400 mb-1 block">Filtro de Efeitos</label>
          <select
            id={`filter-select-${title}`}
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
            className="w-full p-2 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8"
            style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}
          >
            {filterOptions.map(opt => (
              <option key={opt.name} value={opt.value}>{opt.name}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};


const ResultDisplay: React.FC<ResultDisplayProps> = ({ originalImages, generatedImages, isLoading }) => {
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);
    const [filters, setFilters] = useState<string[]>([]);

    useEffect(() => {
      if (generatedImages && generatedImages.length > 0) {
        setFilters(Array(generatedImages.length).fill('none'));
      } else {
        setFilters([]);
      }
    }, [generatedImages]);

    const handleFilterChange = (index: number, newFilter: string) => {
      setFilters(currentFilters => {
        const updatedFilters = [...currentFilters];
        if (updatedFilters[index] !== undefined) {
          updatedFilters[index] = newFilter;
        }
        return updatedFilters;
      });
    };
    
    if (isLoading) {
        return (
            <div className="w-full flex justify-center items-center h-full">
                <Loader />
            </div>
        );
    }

    if (!generatedImages || generatedImages.length === 0) {
        if (originalImages && originalImages.length > 0) {
            return (
                 <div className="w-full flex flex-col items-center">
                    <h3 className="text-xl font-semibold text-gray-400 mb-4">Suas Imagens Originais</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 w-full max-w-lg">
                        {originalImages.map((img, index) => (
                           <div key={index} className="bg-gray-800 rounded-lg overflow-hidden border border-gray-700">
                             <img 
                                src={URL.createObjectURL(img.file)} 
                                alt={`Original ${index + 1}`}
                                className="object-cover h-full w-full"
                             />
                           </div>
                        ))}
                    </div>
                </div>
            );
        }
        return (
            <div className="text-center text-gray-500 p-8 flex flex-col items-center justify-center h-full">
                <SparklesIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
                <h3 className="text-xl font-semibold text-gray-400">Pronto para Criar?</h3>
                <p className="mt-2">Descreva sua ideia, adicione uma imagem (ou não!) e gere seu post profissional.</p>
            </div>
        );
    }
    
    return (
        <>
            <ZoomModal imageSrc={zoomedImage} onClose={() => setZoomedImage(null)} />
            <div className="w-full flex flex-col items-center gap-10">
                {originalImages && originalImages.length > 0 && (
                     <div className="w-full flex flex-col items-center">
                        <h3 className="text-xl font-semibold text-gray-400 mb-4">Originais</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                            {originalImages.map((img, index) => (
                               <div key={index} className="bg-gray-800 rounded-lg overflow-hidden border border-gray-700">
                                 <img 
                                    src={URL.createObjectURL(img.file)} 
                                    alt={`Original ${index + 1}`}
                                    className="object-cover h-full w-full"
                                 />
                               </div>
                            ))}
                        </div>
                    </div>
                )}
                
                <div className={`w-full ${originalImages && originalImages.length > 0 ? 'border-t border-gray-700 pt-8' : ''}`}>
                     <h3 className="text-2xl font-bold text-center mb-6 text-[#cad231]">Resultados Gerados por IA</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {generatedImages.map((imgSrc, index) => (
                             <ImageCard 
                                key={imgSrc}
                                title={`Opção ${index + 1}`} 
                                imageSrc={imgSrc}
                                isGenerated={true}
                                onZoom={() => setZoomedImage(imgSrc)}
                                filter={filters[index] || 'none'}
                                onFilterChange={(newFilter) => handleFilterChange(index, newFilter)}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
};

export default ResultDisplay;