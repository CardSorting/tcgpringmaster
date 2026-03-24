import React, { useRef } from 'react';
import { Upload, X, Wand2, Image as ImageIcon } from 'lucide-react';
import { CardData, TemplateType } from '../types';

interface CardSlotProps {
  card: CardData;
  width: string;  // CSS value e.g. "2.5in"
  height: string; // CSS value e.g. "3.5in"
  showCutLines: boolean;
  variant: TemplateType;
  onUpdate: (id: string, updates: Partial<CardData>) => void;
  onRemove: (id: string) => void;
  onGenerateClick: (id: string) => void;
  rotate?: number; // degrees
}

export const CardSlot: React.FC<CardSlotProps> = ({ 
  card, 
  width, 
  height, 
  showCutLines, 
  variant,
  onUpdate, 
  onRemove,
  onGenerateClick,
  rotate = 0
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onUpdate(card.id, { imageUrl: event.target.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onUpdate(card.id, { imageUrl: event.target.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const isRound = variant === 'pinback-button' || variant === 'large-button';

  return (
    <div 
      className={`relative group bg-white overflow-hidden ${showCutLines && !isRound ? 'border border-dashed border-gray-400' : ''} ${showCutLines && isRound ? 'border border-gray-100' : ''}`}
      style={{ width, height }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Round Cut Guide */}
      {isRound && showCutLines && (
        <div className="absolute inset-0 m-auto rounded-full border border-dashed border-gray-400 pointer-events-none z-10" />
      )}

      {card.imageUrl ? (
        <div className="w-full h-full flex items-center justify-center overflow-hidden">
          <img 
            src={card.imageUrl} 
            alt="Card" 
            className="object-cover transition-transform duration-300" 
            style={{ 
              transform: `rotate(${rotate}deg)`,
              width: rotate !== 0 ? height : '100%',
              height: rotate !== 0 ? width : '100%',
              minWidth: rotate !== 0 ? height : '100%',
              minHeight: rotate !== 0 ? width : '100%',
            }}
          />
          {/* Hover Actions (No Print) */}
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 no-print z-20">
            <button 
              onClick={() => onUpdate(card.id, { imageUrl: null })}
              className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
              title="Remove Image"
            >
              <X size={16} />
            </button>
             <button 
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1 bg-white text-gray-900 rounded-full text-xs font-medium hover:bg-gray-100"
            >
              Replace
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 text-gray-400 gap-2 p-2 text-center no-print">
          <ImageIcon className="w-8 h-8 opacity-20" />
          <div className="flex flex-col gap-2 w-full px-2">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 w-full py-1.5 px-3 bg-white border border-gray-300 rounded text-xs font-medium hover:bg-gray-50 text-gray-700 shadow-sm"
            >
              <Upload size={14} /> Upload
            </button>
            <button 
              onClick={() => onGenerateClick(card.id)}
              className="flex items-center justify-center gap-2 w-full py-1.5 px-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded text-xs font-medium hover:from-indigo-600 hover:to-purple-600 shadow-sm"
            >
              <Wand2 size={14} /> AI Generate
            </button>
          </div>
          <p className="text-[10px] text-gray-400 mt-1">Drag & Drop Image</p>
        </div>
      )}
      <input 
        type="file" 
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
    </div>
  );
};
