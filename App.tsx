import React, { useState } from 'react';
import ImageUploader from './components/ImageUploader';
import MultiImageUploader from './components/MultiImageUploader';
import ResultDisplay from './components/ResultDisplay';
import { generateOrEditImage } from './services/geminiService';
import type { ImageState } from './types';
import { SparklesIcon, HistoryIcon } from './components/icons';

/**
 * Defines the structure for a single entry in the history state.
 */
interface HistoryEntry {
  id: string;
  originalImages: ImageState[];
  generatedImages: string[];
  prompt: string;
  title: string;
  subtitle: string;
  logoImage: ImageState | null;
  referenceImage: ImageState | null;
  aspectRatio: string;
  titleFontFamily: string;
  subtitleFontFamily: string;
  logoPosition: string;
  logoSize: string;
  titleSize: string;
  titleColor: string;
  subtitleSize: string;
  subtitleColor: string;
  titleAlign: string;
  subtitleAlign: string;
  isTitleBold: boolean;
  isTitleItalic: boolean;
  isTitleUnderlined: boolean;
  isTitleShadow: boolean;
  isSubtitleBold: boolean;
  isSubtitleItalic: boolean;
  isSubtitleUnderlined: boolean;
  isSubtitleShadow: boolean;
  extraInfo: string;
  isAdvancedMode: boolean;
}


/**
 * A robust function to crop a base64 encoded image to a specified aspect ratio.
 * @param dataUrl The data URL of the image (e.g., 'data:image/png;base64,...').
 * @param aspectRatioString The target aspect ratio (e.g., '4:5').
 * @returns A promise that resolves to the new data URL of the cropped image.
 */
const cropDataUrlToAspectRatio = async (
  dataUrl: string,
  aspectRatioString: string,
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const [widthRatio, heightRatio] = aspectRatioString.split(':').map(Number);
    if (!widthRatio || !heightRatio) {
      return reject(new Error(`Invalid aspect ratio string: ${aspectRatioString}`));
    }
    const targetAspectRatio = widthRatio / heightRatio;

    const image = new Image();
    image.onload = () => {
      const originalWidth = image.width;
      const originalHeight = image.height;
      const originalAspectRatio = originalWidth / originalHeight;
      const epsilon = 0.001; // A small tolerance for floating point comparisons

      if (Math.abs(originalAspectRatio - targetAspectRatio) < epsilon) {
        resolve(dataUrl); // No cropping needed
        return;
      }

      let sX = 0, sY = 0, sWidth = originalWidth, sHeight = originalHeight;

      if (originalAspectRatio > targetAspectRatio) {
        sWidth = Math.round(originalHeight * targetAspectRatio);
        sX = Math.round((originalWidth - sWidth) / 2);
      } else {
        sHeight = Math.round(originalWidth / targetAspectRatio);
        sY = Math.round((originalHeight - sHeight) / 2);
      }

      const canvas = document.createElement('canvas');
      canvas.width = sWidth;
      canvas.height = sHeight;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        return reject(new Error('Could not get canvas context for cropping.'));
      }

      ctx.drawImage(
        image,
        sX, sY, sWidth, sHeight,
        0, 0, sWidth, sHeight
      );
      
      // Use image/png for the cropped output to support transparency
      const outputMimeType = 'image/png';
      resolve(canvas.toDataURL(outputMimeType));
    };
    image.onerror = () => reject(new Error('Failed to load image for cropping. The image data might be invalid.'));
    image.src = dataUrl;
  });
};

function App() {
  const [originalImages, setOriginalImages] = useState<ImageState[]>([]);
  const [prompt, setPrompt] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [subtitle, setSubtitle] = useState<string>('');
  const [logoImage, setLogoImage] = useState<ImageState | null>(null);
  const [referenceImage, setReferenceImage] = useState<ImageState | null>(null);
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [titleFontFamily, setTitleFontFamily] = useState<string>('Elegante');
  const [subtitleFontFamily, setSubtitleFontFamily] = useState<string>('Moderno');
  const [logoPosition, setLogoPosition] = useState<string>('Canto superior direito');
  const [logoSize, setLogoSize] = useState<string>('Pequeno');
  const [generatedImages, setGeneratedImages] = useState<string[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  
  const [titleSize, setTitleSize] = useState<string>('Médio');
  const [titleColor, setTitleColor] = useState<string>('#FFFFFF');
  const [subtitleSize, setSubtitleSize] = useState<string>('Pequeno');
  const [subtitleColor, setSubtitleColor] = useState<string>('#FFFFFF');
  const [titleAlign, setTitleAlign] = useState<string>('Centralizado');
  const [subtitleAlign, setSubtitleAlign] = useState<string>('Centralizado');
  const [extraInfo, setExtraInfo] = useState<string>('');
  const [isAdvancedMode, setIsAdvancedMode] = useState<boolean>(false);
  
  const [isTitleBold, setIsTitleBold] = useState<boolean>(false);
  const [isTitleItalic, setIsTitleItalic] = useState<boolean>(false);
  const [isTitleUnderlined, setIsTitleUnderlined] = useState<boolean>(false);
  const [isTitleShadow, setIsTitleShadow] = useState<boolean>(false);
  const [isSubtitleBold, setIsSubtitleBold] = useState<boolean>(false);
  const [isSubtitleItalic, setIsSubtitleItalic] = useState<boolean>(false);
  const [isSubtitleUnderlined, setIsSubtitleUnderlined] = useState<boolean>(false);
  const [isSubtitleShadow, setIsSubtitleShadow] = useState<boolean>(false);

  const fontMap: { [key: string]: string } = {
    'Elegante': "'Playfair Display', serif",
    'Moderno': "'Montserrat', sans-serif",
    'Divertido': "'Pacifico', cursive",
    'Minimalista': "'Jost', sans-serif",
    'Impactante': "'Oswald', sans-serif",
    'Escrita': "'Pacifico', cursive",
    'Serifada': "'Lora', serif",
    'Sem Serifa': "'Open Sans', sans-serif",
    'Manuscrita': "'Pacifico', cursive",
  };

  const sizeMapCssTitle: { [key: string]: string } = {
    'Pequeno': '1.25rem',
    'Médio': '1.875rem',
    'Grande': '2.5rem',
  };

  const sizeMapCssSubtitle: { [key: string]: string } = {
    'Pequeno': '0.875rem',
    'Médio': '1.125rem',
    'Grande': '1.5rem',
  };
  
  const textAlignMapCss: { [key: string]: React.CSSProperties['textAlign'] } = {
      'Centralizado': 'center',
      'Alinhado à Esquerda': 'left',
      'Alinhado à Direita': 'right',
      'Justificado': 'justify',
  };


  const handleSubmit = async () => {
    if (!prompt.trim()) {
      setError('Por favor, forneça um comando descritivo.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedImages(null);

    try {
      let imageAssets: Array<{ base64: string; mimeType: string; }> | null = null;
      let processedReferenceImage: ImageState | null = null;

      if (originalImages.length > 0) {
        // Pre-crop the user's images before sending them for editing/fusion
        const croppedAssetsPromises = originalImages.map(async (img) => {
            const cropped = await cropDataUrlToAspectRatio(`data:${img.mimeType};base64,${img.base64}`, aspectRatio);
            return {
                base64: cropped.split(',')[1],
                mimeType: cropped.substring(cropped.indexOf(':') + 1, cropped.indexOf(';')),
            };
        });
        imageAssets = await Promise.all(croppedAssetsPromises);
      }
      
      // Pre-crop the reference image to ensure the AI gets the correct aspect ratio for style reference
      if (referenceImage) {
        const croppedDataUrl = await cropDataUrlToAspectRatio(
            `data:${referenceImage.mimeType};base64,${referenceImage.base64}`,
            aspectRatio
        );
        processedReferenceImage = {
            ...referenceImage, // Keep original file info if needed
            base64: croppedDataUrl.split(',')[1],
            mimeType: croppedDataUrl.substring(croppedDataUrl.indexOf(':') + 1, croppedDataUrl.indexOf(';')),
        };
      }


      const newImageBase64Array = await generateOrEditImage(
        imageAssets,
        prompt,
        isAdvancedMode ? title : '',
        isAdvancedMode ? subtitle : '',
        isAdvancedMode ? logoImage : null,
        processedReferenceImage, // Pass the pre-cropped reference image
        aspectRatio,
        isAdvancedMode ? titleFontFamily : '',
        isAdvancedMode ? subtitleFontFamily : '',
        isAdvancedMode ? logoPosition : '',
        isAdvancedMode ? logoSize : '',
        isAdvancedMode ? titleSize : '',
        isAdvancedMode ? titleColor : '',
        isAdvancedMode ? subtitleSize : '',
        isAdvancedMode ? subtitleColor : '',
        isAdvancedMode ? titleAlign : '',
        isAdvancedMode ? isTitleBold : false,
        isAdvancedMode ? isTitleItalic : false,
        isAdvancedMode ? isTitleUnderlined : false,
        isAdvancedMode ? isTitleShadow : false,
        isAdvancedMode ? subtitleAlign : '',
        isAdvancedMode ? isSubtitleBold : false,
        isAdvancedMode ? isSubtitleItalic : false,
        isAdvancedMode ? isSubtitleUnderlined : false,
        isAdvancedMode ? isSubtitleShadow : false,
        extraInfo
      );

      if (newImageBase64Array && newImageBase64Array.length > 0) {
        // CRITICAL FIX: Post-process and crop every result to GUARANTEE the aspect ratio
        const croppedImagesPromises = newImageBase64Array.map(dataUrl => 
            cropDataUrlToAspectRatio(dataUrl, aspectRatio)
        );
        const newGeneratedImages = await Promise.all(croppedImagesPromises);
        
        setGeneratedImages(newGeneratedImages);

        const newHistoryEntry: HistoryEntry = {
          id: new Date().toISOString(),
          originalImages: originalImages,
          generatedImages: newGeneratedImages,
          prompt,
          title,
          subtitle,
          logoImage,
          referenceImage,
          aspectRatio,
          titleFontFamily,
          subtitleFontFamily,
          logoPosition,
          logoSize,
          titleSize,
          titleColor,
          subtitleSize,
          subtitleColor,
          titleAlign,
          subtitleAlign,
          isTitleBold,
          isTitleItalic,
          isTitleUnderlined,
          isTitleShadow,
          isSubtitleBold,
          isSubtitleItalic,
          isSubtitleUnderlined,
          isSubtitleShadow,
          extraInfo,
          isAdvancedMode,
        };
        setHistory(prevHistory => [newHistoryEntry, ...prevHistory].slice(0, 5));

      } else {
        setError('A IA não conseguiu gerar uma imagem a partir da resposta. Por favor, tente um comando diferente.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handlePromptSuggestion = (suggestion: string) => {
    setPrompt(prompt ? `${prompt}, ${suggestion}` : suggestion);
  }

  const handleRevert = (entry: HistoryEntry) => {
    setOriginalImages(entry.originalImages);
    setGeneratedImages(entry.generatedImages);
    setPrompt(entry.prompt);
    setTitle(entry.title);
    setSubtitle(entry.subtitle);
    setLogoImage(entry.logoImage);
    setReferenceImage(entry.referenceImage);
    setAspectRatio(entry.aspectRatio);
    setTitleFontFamily(entry.titleFontFamily);
    setSubtitleFontFamily(entry.subtitleFontFamily);
    setLogoPosition(entry.logoPosition);
    setLogoSize(entry.logoSize);
    setTitleSize(entry.titleSize);
    setTitleColor(entry.titleColor);
    setSubtitleSize(entry.subtitleSize);
    setSubtitleColor(entry.subtitleColor);
    setTitleAlign(entry.titleAlign);
    setSubtitleAlign(entry.subtitleAlign);
    setIsTitleBold(entry.isTitleBold ?? false);
    setIsTitleItalic(entry.isTitleItalic ?? false);
    setIsTitleUnderlined(entry.isTitleUnderlined ?? false);
    setIsTitleShadow(entry.isTitleShadow ?? false);
    setIsSubtitleBold(entry.isSubtitleBold ?? false);
    setIsSubtitleItalic(entry.isSubtitleItalic ?? false);
    setIsSubtitleUnderlined(entry.isSubtitleUnderlined ?? false);
    setIsSubtitleShadow(entry.isSubtitleShadow ?? false);
    setExtraInfo(entry.extraInfo ?? '');
    setIsAdvancedMode(entry.isAdvancedMode ?? false);
    setError(null);
  }

  const handleLogoImageRemove = () => {
    setLogoImage(null);
  };

  const handleReferenceImageRemove = () => {
    setReferenceImage(null);
  };

  const promptSuggestions = [
    "Adicionar um filtro retrô, vintage",
    "Desfocar o fundo",
    "Mudar a estação para o inverno",
    "Adicionar um efeito de iluminação dramático",
    "Remover a pessoa no fundo",
  ];

  const aspectRatios = ['1:1', '4:5', '9:16', '16:9'];
  const fontOptions = ['Elegante', 'Moderno', 'Divertido', 'Minimalista', 'Impactante', 'Escrita', 'Serifada', 'Sem Serifa', 'Manuscrita'];
  const logoPositionOptions = ['Canto superior direito', 'Canto inferior direito', 'Canto superior esquerdo', 'Canto inferior esquerdo', 'Centralizado inferior'];
  const textSizes = ['Pequeno', 'Médio', 'Grande'];
  const textAlignOptions = ['Centralizado', 'Alinhado à Esquerda', 'Alinhado à Direita', 'Justificado'];

  const StyleButton: React.FC<{ label: string; isActive: boolean; onClick: () => void; disabled: boolean, className?: string }> = ({ label, isActive, onClick, disabled, className }) => (
      <button
          onClick={onClick}
          disabled={disabled}
          className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors font-mono text-lg
          ${isActive ? 'bg-[#cad231] text-gray-900' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}
          disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
          aria-pressed={isActive}
      >
          {label}
      </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 p-4 sm:p-6 lg:p-8">
      <main className="max-w-7xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-[#e2e878] to-[#cad231]">
            Felber.IA Post Studio ✨
          </h1>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
            Transforme suas ideias em posts criativos com o criador de posts da Felber.IA
          </p>
        </header>

        <div className="bg-gray-800/50 backdrop-blur-sm p-6 sm:p-8 rounded-2xl shadow-2xl border border-gray-700">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column: Controls */}
            <div className="flex flex-col space-y-6">
               <div>
                <h2 className="text-xl font-semibold mb-3 text-[#cad231]">1. Escolha o Formato</h2>
                <div className="flex flex-wrap gap-2">
                  {aspectRatios.map((format) => (
                    <button
                      key={format}
                      onClick={() => setAspectRatio(format)}
                      className={`px-4 py-2 rounded-lg transition-colors font-medium ${
                        aspectRatio === format
                          ? 'bg-[#cad231] text-gray-900'
                          : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                      }`}
                    >
                      {format}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="text-xl font-semibold mb-3 text-[#cad231]">2. Envie Suas Imagens (Opcional)</h2>
                 <MultiImageUploader onImagesUpdate={setOriginalImages} originalImages={originalImages} />
              </div>
              <div>
                <h2 className="text-xl font-semibold mb-3 text-[#cad231]">3. Descreva Sua Ideia</h2>
                 <div className="flex items-center justify-start gap-3 bg-gray-900 p-3 rounded-lg border border-gray-700 mb-3">
                    <label htmlFor="advanced-mode-toggle" className="font-medium text-gray-300 select-none cursor-pointer">
                        Modo de Edição Avançado
                    </label>
                    <label htmlFor="advanced-mode-toggle" className="relative inline-flex items-center cursor-pointer">
                        <input 
                            type="checkbox" 
                            id="advanced-mode-toggle"
                            checked={isAdvancedMode}
                            onChange={() => setIsAdvancedMode(!isAdvancedMode)}
                            className="sr-only peer" 
                        />
                        <div className="w-11 h-6 bg-gray-600 rounded-full peer peer-focus:ring-2 peer-focus:ring-[#cad231] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#b8c02c]"></div>
                    </label>
                </div>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="ex: 'Um gato astronauta em marte' ou 'Adicione um filtro retrô'"
                  className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 resize-none h-28"
                  aria-label="Descreva sua edição"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                    {promptSuggestions.map((suggestion) => (
                        <button key={suggestion} onClick={() => handlePromptSuggestion(suggestion)} className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded-full transition-colors">
                            {suggestion}
                        </button>
                    ))}
                </div>
                 <div className="mt-4">
                  <label htmlFor="extra-info" className="text-sm text-gray-400 mb-2 block">Instruções Adicionais (Opcional)</label>
                  <textarea
                      id="extra-info"
                      value={extraInfo}
                      onChange={(e) => setExtraInfo(e.target.value)}
                      placeholder="Descreva o estilo, cores, composição. Ex: 'arte cubista com cores vibrantes'"
                      className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 resize-none h-20"
                      aria-label="Instruções Adicionais"
                  />
                </div>
              </div>
              {isAdvancedMode && (
              <div>
                 <h2 className="text-xl font-semibold mb-3 text-[#cad231]">4. Adicione Detalhes (Opcional)</h2>
                 <div className="space-y-4">
                   <input
                     type="text"
                     value={title}
                     onChange={(e) => setTitle(e.target.value)}
                     placeholder="Título para o seu post"
                     className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200"
                     aria-label="Título do Post"
                   />
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="title-size-selector" className="text-sm text-gray-400 mb-2 block">Tamanho do Título</label>
                        <select id="title-size-selector" value={titleSize} onChange={(e) => setTitleSize(e.target.value)} disabled={!title} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8 disabled:opacity-50" style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}>
                          {textSizes.map(size => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </div>
                       <div>
                        <label htmlFor="title-color-picker" className="text-sm text-gray-400 mb-2 block">Cor do Título</label>
                        <input type="color" id="title-color-picker" value={titleColor} onChange={(e) => setTitleColor(e.target.value)} disabled={!title} className="w-full h-[50px] p-1 bg-gray-900 border border-gray-700 rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-50" aria-label="Seletor de Cor do Título" />
                      </div>
                   </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label htmlFor="title-font-selector" className="text-sm text-gray-400 mb-2 block">Fonte do Título</label>
                          <select id="title-font-selector" value={titleFontFamily} onChange={(e) => setTitleFontFamily(e.target.value)} disabled={!title} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8 disabled:opacity-50" style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }} aria-label="Seletor de Estilo de Fonte do Título">
                            {fontOptions.map(font => <option key={font} value={font} className="bg-gray-800 text-gray-200">{font}</option>)}
                          </select>
                       </div>
                        <div>
                            <label className="text-sm text-gray-400 mb-2 block">Estilo do Título</label>
                            <div className="flex gap-2">
                                <StyleButton label="B" isActive={isTitleBold} onClick={() => setIsTitleBold(!isTitleBold)} disabled={!title} className="font-bold"/>
                                <StyleButton label="I" isActive={isTitleItalic} onClick={() => setIsTitleItalic(!isTitleItalic)} disabled={!title} className="italic"/>
                                <StyleButton label="U" isActive={isTitleUnderlined} onClick={() => setIsTitleUnderlined(!isTitleUnderlined)} disabled={!title} className="underline"/>
                            </div>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="title-shadow-toggle"
                            checked={isTitleShadow}
                            onChange={() => setIsTitleShadow(!isTitleShadow)}
                            disabled={!title}
                            className="w-4 h-4 rounded text-[#cad231] bg-gray-700 border-gray-600 focus:ring-[#cad231] focus:ring-offset-gray-800 focus:ring-2 disabled:opacity-50 cursor-pointer"
                        />
                        <label htmlFor="title-shadow-toggle" className={`text-sm select-none cursor-pointer ${!title ? 'text-gray-500 cursor-not-allowed' : 'text-gray-300'}`}>
                            Adicionar Sombra
                        </label>
                    </div>
                   <div>
                        <label htmlFor="title-align-selector" className="text-sm text-gray-400 mb-2 block">Alinhamento do Título</label>
                        <select id="title-align-selector" value={titleAlign} onChange={(e) => setTitleAlign(e.target.value)} disabled={!title} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8 disabled:opacity-50" style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}>
                          {textAlignOptions.map(align => <option key={align} value={align}>{align}</option>)}
                        </select>
                   </div>
                   <div 
                        className="mt-3 p-4 rounded-lg bg-gray-900 border border-gray-700 w-full transition-all duration-300 min-h-[4rem] flex items-center"
                        style={{ 
                            justifyContent: titleAlign === 'Centralizado' ? 'center' : titleAlign === 'Alinhado à Esquerda' ? 'flex-start' : titleAlign === 'Alinhado à Direita' ? 'flex-end' : 'center',
                            textAlign: textAlignMapCss[titleAlign] 
                        }}
                        aria-live="polite"
                    >
                        <span style={{ 
                            fontFamily: fontMap[titleFontFamily], 
                            fontSize: sizeMapCssTitle[titleSize],
                            color: titleColor,
                            fontWeight: isTitleBold ? 'bold' : (['Impactante', 'Moderno'].includes(titleFontFamily) ? 700 : 400),
                            fontStyle: isTitleItalic ? 'italic' : 'normal',
                            textDecoration: isTitleUnderlined ? 'underline' : 'none',
                            textShadow: isTitleShadow ? '2px 2px 4px rgba(0,0,0,0.5)' : 'none',
                            transition: 'all 0.3s ease-in-out',
                        }}>
                            {title || "Prévia do Título"}
                        </span>
                    </div>
                   <input
                     type="text"
                     value={subtitle}
                     onChange={(e) => setSubtitle(e.target.value)}
                     placeholder="Subtítulo para o seu post"
                     className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200"
                     aria-label="Subtítulo do Post"
                   />
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="subtitle-size-selector" className="text-sm text-gray-400 mb-2 block">Tamanho do Subtítulo</label>
                        <select id="subtitle-size-selector" value={subtitleSize} onChange={(e) => setSubtitleSize(e.target.value)} disabled={!subtitle} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8 disabled:opacity-50" style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}>
                          {textSizes.map(size => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </div>
                       <div>
                        <label htmlFor="subtitle-color-picker" className="text-sm text-gray-400 mb-2 block">Cor do Subtítulo</label>
                        <input type="color" id="subtitle-color-picker" value={subtitleColor} onChange={(e) => setSubtitleColor(e.target.value)} disabled={!subtitle} className="w-full h-[50px] p-1 bg-gray-900 border border-gray-700 rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-50" aria-label="Seletor de Cor do Subtítulo" />
                      </div>
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label htmlFor="subtitle-font-selector" className="text-sm text-gray-400 mb-2 block">Fonte do Subtítulo</label>
                          <select id="subtitle-font-selector" value={subtitleFontFamily} onChange={(e) => setSubtitleFontFamily(e.target.value)} disabled={!subtitle} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8 disabled:opacity-50" style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }} aria-label="Seletor de Estilo de Fonte do Subtítulo">
                            {fontOptions.map(font => <option key={font} value={font} className="bg-gray-800 text-gray-200">{font}</option>)}
                          </select>
                       </div>
                        <div>
                            <label className="text-sm text-gray-400 mb-2 block">Estilo do Subtítulo</label>
                            <div className="flex gap-2">
                                <StyleButton label="B" isActive={isSubtitleBold} onClick={() => setIsSubtitleBold(!isSubtitleBold)} disabled={!subtitle} className="font-bold" />
                                <StyleButton label="I" isActive={isSubtitleItalic} onClick={() => setIsSubtitleItalic(!isSubtitleItalic)} disabled={!subtitle} className="italic" />
                                <StyleButton label="U" isActive={isSubtitleUnderlined} onClick={() => setIsSubtitleUnderlined(!isSubtitleUnderlined)} disabled={!subtitle} className="underline" />
                            </div>
                        </div>
                   </div>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="subtitle-shadow-toggle"
                            checked={isSubtitleShadow}
                            onChange={() => setIsSubtitleShadow(!isSubtitleShadow)}
                            disabled={!subtitle}
                            className="w-4 h-4 rounded text-[#cad231] bg-gray-700 border-gray-600 focus:ring-[#cad231] focus:ring-offset-gray-800 focus:ring-2 disabled:opacity-50 cursor-pointer"
                        />
                        <label htmlFor="subtitle-shadow-toggle" className={`text-sm select-none cursor-pointer ${!subtitle ? 'text-gray-500 cursor-not-allowed' : 'text-gray-300'}`}>
                            Adicionar Sombra
                        </label>
                    </div>
                    <div>
                        <label htmlFor="subtitle-align-selector" className="text-sm text-gray-400 mb-2 block">Alinhamento do Subtítulo</label>
                        <select id="subtitle-align-selector" value={subtitleAlign} onChange={(e) => setSubtitleAlign(e.target.value)} disabled={!subtitle} className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8 disabled:opacity-50" style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}>
                          {textAlignOptions.map(align => <option key={align} value={align}>{align}</option>)}
                        </select>
                   </div>
                    <div 
                        className="mt-3 p-4 rounded-lg bg-gray-900 border border-gray-700 w-full transition-all duration-300 min-h-[3rem] flex items-center"
                        style={{
                           justifyContent: subtitleAlign === 'Centralizado' ? 'center' : subtitleAlign === 'Alinhado à Esquerda' ? 'flex-start' : subtitleAlign === 'Alinhado à Direita' ? 'flex-end' : 'center',
                           textAlign: textAlignMapCss[subtitleAlign]
                        }}
                        aria-live="polite"
                    >
                        <span style={{ 
                            fontFamily: fontMap[subtitleFontFamily],
                            fontSize: sizeMapCssSubtitle[subtitleSize],
                            color: subtitleColor,
                            fontWeight: isSubtitleBold ? 'bold' : (['Impactante', 'Moderno'].includes(subtitleFontFamily) ? 700 : 400),
                            fontStyle: isSubtitleItalic ? 'italic' : 'normal',
                            textDecoration: isSubtitleUnderlined ? 'underline' : 'none',
                            textShadow: isSubtitleShadow ? '1px 1px 3px rgba(0,0,0,0.4)' : 'none',
                            transition: 'all 0.3s ease-in-out',
                        }}>
                            {subtitle || "Prévia do Subtítulo"}
                        </span>
                    </div>
                   <div>
                     <label className="text-sm text-gray-400 mb-2 block">Enviar Logo</label>
                     <ImageUploader onImageUpload={setLogoImage} originalImage={logoImage} containerClassName="h-32" onImageRemove={handleLogoImageRemove} />
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="logo-position-selector" className="text-sm text-gray-400 mb-2 block">Posição do Logo</label>
                        <select
                          id="logo-position-selector"
                          value={logoPosition}
                          onChange={(e) => setLogoPosition(e.target.value)}
                          className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8"
                          style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}
                          aria-label="Seletor de Posição do Logo"
                          disabled={!logoImage}
                        >
                          {logoPositionOptions.map(pos => (
                            <option key={pos} value={pos} className="bg-gray-800 text-gray-200">{pos}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="logo-size-selector" className="text-sm text-gray-400 mb-2 block">Tamanho do Logo</label>
                        <select
                          id="logo-size-selector"
                          value={logoSize}
                          onChange={(e) => setLogoSize(e.target.value)}
                          disabled={!logoImage}
                          className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg focus:ring-2 focus:ring-[#cad231] focus:border-[#cad231] transition duration-200 appearance-none bg-no-repeat bg-right pr-8 disabled:opacity-50"
                          style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: 'right 0.5rem center', backgroundSize: '1.5em 1.5em' }}
                          aria-label="Seletor de Tamanho do Logo"
                        >
                          {textSizes.map(size => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </div>
                   </div>
                   <div>
                     <label className="text-sm text-gray-400 mb-2 block">Imagem de Referência (Inspiração)</label>
                     <ImageUploader onImageUpload={setReferenceImage} originalImage={referenceImage} containerClassName="h-32" onImageRemove={handleReferenceImageRemove} />
                   </div>
                 </div>
              </div>
              )}

              {/* History Section */}
              <div className="space-y-3">
                 <h2 className="text-xl font-semibold text-[#cad231] flex items-center gap-2">
                    <HistoryIcon className="w-6 h-6" />
                    Histórico de Edições
                 </h2>
                {history.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                    {history.map((entry) => (
                      <button
                        key={entry.id}
                        onClick={() => handleRevert(entry)}
                        className="w-full flex items-center gap-3 p-2 rounded-lg bg-gray-700/50 hover:bg-gray-700 transition-colors text-left"
                      >
                        <img src={entry.generatedImages[0]} alt="Histórico" className="w-12 h-12 object-cover rounded-md flex-shrink-0" />
                        <p className="text-xs text-gray-300 truncate flex-grow">
                          {entry.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">Suas edições recentes aparecerão aqui.</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  onClick={handleSubmit}
                  disabled={isLoading || !prompt.trim()}
                  className="w-full flex items-center justify-center gap-x-3 bg-[#cad231] hover:bg-[#b8c02c] text-gray-900 font-bold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
                >
                  <SparklesIcon className="w-6 h-6" />
                  <span>{isLoading ? 'Gerando...' : 'Gerar Imagem'}</span>
                </button>
              </div>
            </div>

            {/* Right Column: Result */}
            <div className="flex flex-col">
               <h2 className="text-xl font-semibold mb-3 text-[#cad231]">{isAdvancedMode ? '5.' : '4.'} Veja o Resultado</h2>
               <div className="flex-grow flex items-center justify-center bg-gray-900 p-4 rounded-lg border border-gray-700 min-h-[30rem] lg:min-h-0">
                  {error && <p className="text-red-400 text-center">{error}</p>}
                  {!error && <ResultDisplay originalImages={originalImages} generatedImages={generatedImages} isLoading={isLoading} />}
               </div>
            </div>
          </div>
        </div>
      </main>
      <footer className="text-center mt-12 py-6">
        <a href="https://felber.ia.br/" target="_blank" rel="noopener noreferrer" aria-label="Felber.IA Homepage">
          <img 
            src="https://felber.ia.br/images/logo.png" 
            alt="Felber.IA Logo" 
            className="h-9 mx-auto hover:opacity-80 transition-opacity" 
          />
        </a>
      </footer>
    </div>
  );
}

export default App;
