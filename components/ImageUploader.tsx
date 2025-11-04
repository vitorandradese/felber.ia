import React, { useCallback, useState, useId } from 'react';
import type { ImageState } from '../types';
import { UploadIcon, CloseIcon } from './icons';

interface ImageUploaderProps {
  onImageUpload: (imageState: ImageState) => void;
  onImageRemove?: () => void;
  originalImage: ImageState | null;
  containerClassName?: string;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });

const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload, onImageRemove, originalImage, containerClassName = "h-64" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const uniqueId = useId();

  const handleFileChange = async (files: FileList | null) => {
    if (files && files[0]) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        const base64 = await fileToBase64(file);
        onImageUpload({ file, base64, mimeType: file.type });
      } else {
        alert('Por favor, envie um arquivo de imagem válido.');
      }
    }
  };

  const onDragEnter = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onImageUpload]);

  const handleRemoveClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    onImageRemove?.();
  };

  return (
    <div className="w-full">
      <label
        htmlFor={uniqueId}
        className={`relative flex flex-col items-center justify-center w-full border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300
        ${containerClassName}
        ${isDragging ? 'border-[#cad231] bg-gray-700' : 'border-gray-600 bg-gray-800 hover:border-gray-500 hover:bg-gray-700'}`}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        {originalImage && onImageRemove && (
          <button
            onClick={handleRemoveClick}
            className="absolute top-2 right-2 z-10 p-1 bg-gray-900/70 rounded-full text-gray-300 hover:text-white hover:bg-gray-800/90 transition-all duration-200"
            aria-label="Remover imagem"
            title="Remover imagem"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        )}
        {originalImage ? (
          <img
            src={URL.createObjectURL(originalImage.file)}
            alt="Preview"
            className="object-contain h-full w-full rounded-lg p-2"
          />
        ) : (
          <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
            <UploadIcon className="w-10 h-10 mb-3 text-gray-400" />
            <p className="mb-2 text-sm text-gray-400">
              <span className="font-semibold">Clique para enviar</span> ou arraste e solte
            </p>
            <p className="text-xs text-gray-500">PNG, JPG, GIF, WEBP</p>
          </div>
        )}
        <input
          id={uniqueId}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={(e) => handleFileChange(e.target.files)}
        />
      </label>
    </div>
  );
};

export default ImageUploader;