import React, { useCallback, useState, useId } from 'react';
import type { ImageState } from '../types';
import { UploadIcon, CloseIcon } from './icons';

interface MultiImageUploaderProps {
  onImagesUpdate: (images: ImageState[]) => void;
  originalImages: ImageState[];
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

const MultiImageUploader: React.FC<MultiImageUploaderProps> = ({ onImagesUpdate, originalImages }) => {
  const [isDragging, setIsDragging] = useState(false);
  const uniqueId = useId();

  const handleFileChange = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newImageStates: ImageState[] = [];
    for (const file of Array.from(files)) {
        if (file.type.startsWith('image/')) {
            try {
                const base64 = await fileToBase64(file);
                newImageStates.push({ file, base64, mimeType: file.type });
            } catch (error) {
                console.error("Error converting file to base64:", error);
            }
        } else {
            alert(`O arquivo '${file.name}' não é uma imagem válida e será ignorado.`);
        }
    }
    
    if (newImageStates.length > 0) {
        onImagesUpdate([...originalImages, ...newImageStates]);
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
  }, [handleFileChange]);

  const handleRemoveClick = (indexToRemove: number) => {
    onImagesUpdate(originalImages.filter((_, index) => index !== indexToRemove));
  };

  return (
    <div className="w-full space-y-4">
      {originalImages.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {originalImages.map((image, index) => (
            <div key={`${image.file.name}-${index}`} className="relative group aspect-square">
              <img
                src={URL.createObjectURL(image.file)}
                alt={`Preview ${index + 1}`}
                className="object-cover h-full w-full rounded-lg border-2 border-gray-600"
              />
              <button
                onClick={() => handleRemoveClick(index)}
                className="absolute -top-2 -right-2 z-10 p-1 bg-red-600 rounded-full text-white hover:bg-red-700 transition-all duration-200 opacity-0 group-hover:opacity-100"
                aria-label={`Remover imagem ${index + 1}`}
                title={`Remover imagem ${index + 1}`}
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <label
        htmlFor={uniqueId}
        className={`relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300
        ${isDragging ? 'border-[#cad231] bg-gray-700' : 'border-gray-600 bg-gray-800 hover:border-gray-500 hover:bg-gray-700'}`}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
            <UploadIcon className="w-8 h-8 mb-2 text-gray-400" />
            <p className="text-sm text-gray-400">
              <span className="font-semibold">Clique ou arraste</span> para adicionar
            </p>
            <p className="text-xs text-gray-500">Envie uma ou mais imagens</p>
          </div>
        <input
          id={uniqueId}
          type="file"
          multiple
          className="hidden"
          accept="image/*"
          onChange={(e) => handleFileChange(e.target.files)}
        />
      </label>
    </div>
  );
};

export default MultiImageUploader;
