import React, { useMemo } from 'react';
import { CardSlot } from './CardSlot';
import { CardData, PrintSettings, PageSize, TemplateType } from '../types';

interface PrintSheetProps {
  cards: CardData[];
  settings: PrintSettings;
  templateType: TemplateType;
  onUpdateCard: (id: string, updates: Partial<CardData>) => void;
  onRemoveCard: (id: string) => void;
  onGenerateClick: (id: string) => void;
}

export const PrintSheet: React.FC<PrintSheetProps> = ({ 
  cards, 
  settings, 
  templateType,
  onUpdateCard, 
  onRemoveCard,
  onGenerateClick
}) => {
  // 1. Determine Page Dimensions (in inches)
  const pageDims = useMemo(() => {
    if (settings.pageSize === PageSize.Letter) return { width: 8.5, height: 11, label: 'Letter' };
    if (settings.pageSize === PageSize.A4) return { width: 8.27, height: 11.69, label: 'A4' };
    return { width: 4, height: 6, label: '4x6' };
  }, [settings.pageSize]);

  // 2. Determine Card Dimensions (in inches)
  const cardDims = useMemo(() => {
    let dims: { width: number; height: number; rotated?: boolean };
    if (templateType === 'large-button') {
      dims = { width: 3.5, height: 3.5 };
    } else if (templateType === 'pinback-button') {
      dims = { width: 2.5, height: 2.5 };
    } else {
      // Trading Card
      // Special case for 4x6: "Two up rotated to the left"
      if (settings.pageSize === PageSize.Photo4x6) {
        dims = { width: 3.5, height: 2.5, rotated: true };
      } else {
        dims = settings.orientation === 'portrait'
          ? { width: 2.5, height: 3.5 }
          : { width: 3.5, height: 2.5 };
      }
    }
    return dims;
  }, [settings.orientation, templateType, settings.pageSize]);

  // 3. Calculate Grid Capacity
  // We define safety margins. 
  // SAFE_MARGIN_Y is increased to 1.5" (0.75" top/bottom) to prevent bottom-edge clipping 
  // and effectively removes the third row for standard trading cards, centering the rest.
  // SAFE_MARGIN_X is kept tight (0.5") to ensure 3 columns fit on A4 widths.
  const SAFE_MARGIN_X = settings.pageSize === PageSize.Photo4x6 ? 0.1 : 0.5;
  const SAFE_MARGIN_Y = settings.pageSize === PageSize.Photo4x6 ? 0.1 : 1.5;

  const columns = Math.floor((pageDims.width - SAFE_MARGIN_X) / cardDims.width); 
  const rows = Math.floor((pageDims.height - SAFE_MARGIN_Y) / cardDims.height);
  
  const slotsPerPage = columns * rows;

  // 4. Group Cards into Pages
  const pages = useMemo(() => {
    const totalNeeded = Math.ceil(Math.max(cards.length, slotsPerPage) / slotsPerPage) * slotsPerPage;
    // Create a master list including placeholders
    const masterList = Array.from({ length: totalNeeded }).map((_, index) => {
      return cards[index] || { id: `empty-${index}`, imageUrl: null };
    });

    const chunks = [];
    for (let i = 0; i < masterList.length; i += slotsPerPage) {
      chunks.push(masterList.slice(i, i + slotsPerPage));
    }
    return chunks;
  }, [cards, slotsPerPage]);

  // 5. Calculate Centering Margins
  // We want the grid to be perfectly centered on the page.
  // Grid Width = (Cols * CardW) + ((Cols - 1) * Gap)
  const gridWidth = (columns * cardDims.width) + ((columns - 1) * settings.gap);
  const gridHeight = (rows * cardDims.height) + ((rows - 1) * settings.gap);

  // Padding = (Page - Grid) / 2
  const paddingX = Math.max(0, (pageDims.width - gridWidth) / 2);
  const paddingY = Math.max(0, (pageDims.height - gridHeight) / 2);

  return (
    <div className="flex flex-col items-center gap-12 pb-20 pt-8">
      {pages.map((pageCards, pageIndex) => (
        <div key={pageIndex} className="flex flex-col gap-2">
           {/* Page Label (Screen Only) */}
           <div className="flex justify-between text-xs font-semibold text-gray-400 uppercase tracking-wider px-1 no-print">
              <span>Page {pageIndex + 1}</span>
              <span>{slotsPerPage} slots ({columns} x {rows})</span>
           </div>

           {/* The Physical Sheet */}
           <div 
            className="bg-white shadow-xl print:shadow-none relative print:break-after-page mx-auto transition-all duration-300 print:block print:m-0"
            style={{
              width: `${pageDims.width}in`,
              height: `${pageDims.height}in`,
              paddingTop: `${paddingY}in`,
              paddingBottom: `${paddingY}in`,
              paddingLeft: `${paddingX}in`,
              paddingRight: `${paddingX}in`,
              boxSizing: 'border-box',
            }}
          >
            {/* The Grid */}
            <div 
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${columns}, ${cardDims.width}in)`,
                gridAutoRows: `${cardDims.height}in`,
                gap: `${settings.gap}in`,
                width: 'fit-content',
                margin: '0 auto', // Ensure grid itself centers if container uses flex, but padding handles it primarily
              }}
            >
              {pageCards.map((card) => (
                <CardSlot 
                  key={card.id}
                  card={card}
                  width={`${cardDims.width}in`}
                  height={`${cardDims.height}in`}
                  showCutLines={settings.showCutLines}
                  variant={templateType}
                  onUpdate={onUpdateCard}
                  onRemove={onRemoveCard}
                  onGenerateClick={onGenerateClick}
                  rotate={cardDims.rotated ? -90 : 0}
                />
              ))}
            </div>

            {/* Cut Line Guides (Corner Marks for the whole block) - Optional Visual Aid */}
            {settings.showCutLines && (
               <div className="absolute inset-0 pointer-events-none no-print border-[0.5px] border-gray-100 mix-blend-multiply" />
            )}
          </div>
        </div>
      ))}
      
      <div className="no-print text-center space-y-2">
         <p className="text-sm text-gray-500">
          Showing {pages.length} page{pages.length !== 1 ? 's' : ''}. Total {cards.length} items.
        </p>
        <p className="text-xs text-gray-400">
          Layout is automatically centered. Margins: X: {paddingX.toFixed(2)}", Y: {paddingY.toFixed(2)}"
        </p>
      </div>
    </div>
  );
};
