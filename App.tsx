import React, { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Printer, Layout, Sparkles, Plus, Trash2, Settings2, Download, X, Wand2, Circle, RectangleVertical, Disc, Upload } from 'lucide-react';
import { PrintSheet } from './components/PrintSheet';
import { CardData, PrintSettings, PageSize, AIState, TemplateType } from './types';
import { generateCardImage } from './services/geminiService';

const INITIAL_SETTINGS: PrintSettings = {
  pageSize: PageSize.Letter,
  showCutLines: true,
  gap: 0,
  orientation: 'portrait'
};

const App: React.FC = () => {
  const [templateType, setTemplateType] = useState<TemplateType>('trading-card');
  const [cards, setCards] = useState<CardData[]>(
    Array.from({ length: 9 }).map(() => ({ id: uuidv4(), imageUrl: null }))
  );
  const [settings, setSettings] = useState<PrintSettings>(INITIAL_SETTINGS);
  
  // AI Modal State
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiState, setAiState] = useState<AIState>({ isGenerating: false, error: null });
  const bulkUploadRef = React.useRef<HTMLInputElement>(null);

  const handleUpdateCard = useCallback((id: string, updates: Partial<CardData>) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  }, []);

  const handleRemoveCard = useCallback((id: string) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, imageUrl: null } : c));
  }, []);

  const addNewCard = () => {
    setCards(prev => [...prev, { id: uuidv4(), imageUrl: null }]);
  };

  const clearAll = () => {
    if (confirm('Are you sure you want to clear all images?')) {
      setCards(Array.from({ length: 9 }).map(() => ({ id: uuidv4(), imageUrl: null })));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleGenerateClick = (id: string) => {
    setActiveCardId(id);
    setAiPrompt('');
    setAiState({ isGenerating: false, error: null });
  };

  const executeGeneration = async () => {
    if (!activeCardId || !aiPrompt.trim()) return;

    setAiState({ isGenerating: true, error: null });
    try {
      const base64Image = await generateCardImage(aiPrompt);
      handleUpdateCard(activeCardId, { imageUrl: base64Image });
      setActiveCardId(null); // Close modal on success
    } catch (err: any) {
      setAiState({ isGenerating: false, error: err.message || "Failed to generate image" });
    }
  };

  const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    const readers = files.map(file => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve(event.target?.result as string);
        };
        reader.readAsDataURL(file);
      });
    });

    Promise.all(readers).then(imageUrls => {
      setCards(prev => {
        const newCards = [...prev];
        let imageIdx = 0;

        // First fill empty slots
        for (let i = 0; i < newCards.length && imageIdx < imageUrls.length; i++) {
          if (!newCards[i].imageUrl) {
            newCards[i] = { ...newCards[i], imageUrl: imageUrls[imageIdx] };
            imageIdx++;
          }
        }

        // Then add new slots for remaining images
        while (imageIdx < imageUrls.length) {
          newCards.push({ id: uuidv4(), imageUrl: imageUrls[imageIdx] });
          imageIdx++;
        }

        return newCards;
      });
      
      // Reset input
      if (bulkUploadRef.current) bulkUploadRef.current.value = '';
    });
  };

  return (
    <div className="min-h-screen flex flex-col h-screen overflow-hidden">
      {/* Top Header (No Print) */}
      <header className="bg-white border-b border-gray-200 z-20 no-print flex-shrink-0 flex flex-col">
        {/* Main Toolbar */}
        <div className="h-16 flex items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
              TC
            </div>
            <h1 className="text-xl font-bold text-gray-800">TCG Print Master</h1>
          </div>
          
          <div className="flex items-center gap-4">
             {templateType === 'trading-card' && (
                <div className="flex bg-gray-100 p-1 rounded-lg">
                    <button 
                      onClick={() => setSettings(s => ({ ...s, orientation: 'portrait' }))}
                      className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${settings.orientation === 'portrait' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      Portrait
                    </button>
                    <button 
                      onClick={() => setSettings(s => ({ ...s, orientation: 'landscape' }))}
                      className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${settings.orientation === 'landscape' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      Landscape
                    </button>
                </div>
             )}

            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 font-medium transition-colors shadow-sm"
            >
              <Printer size={18} /> Print Sheet
            </button>
          </div>
        </div>

        {/* Template Tabs */}
        <div className="px-6 flex gap-6 border-t border-gray-100 bg-gray-50/50">
          <button 
            onClick={() => setTemplateType('trading-card')}
            className={`flex items-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors ${templateType === 'trading-card' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <RectangleVertical size={16} /> Trading Cards (2.5" x 3.5")
          </button>
          <button 
             onClick={() => setTemplateType('pinback-button')}
             className={`flex items-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors ${templateType === 'pinback-button' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <Circle size={16} /> Buttons (2.5")
          </button>
           <button 
             onClick={() => setTemplateType('large-button')}
             className={`flex items-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors ${templateType === 'large-button' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <Disc size={16} /> Large Buttons (3.5")
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar (No Print) */}
        <aside className="w-80 bg-white border-r border-gray-200 flex flex-col no-print z-10 overflow-y-auto">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Settings</h2>
            
            <div className="space-y-6">
              {/* Paper Size */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Paper Size</label>
                <select 
                  value={settings.pageSize}
                  onChange={(e) => setSettings(s => ({ ...s, pageSize: e.target.value as PageSize }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                >
                  <option value={PageSize.Letter}>US Letter (8.5" x 11")</option>
                  <option value={PageSize.A4}>A4 (210mm x 297mm)</option>
                  <option value={PageSize.Photo4x6}>Photo (4" x 6")</option>
                </select>
              </div>

              {/* Cut Lines */}
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Show Cut Lines</label>
                <button 
                  onClick={() => setSettings(s => ({ ...s, showCutLines: !s.showCutLines }))}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${settings.showCutLines ? 'bg-indigo-600' : 'bg-gray-200'}`}
                >
                  <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${settings.showCutLines ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>

              {/* Gap */}
              <div>
                <div className="flex justify-between mb-1">
                   <label className="text-sm font-medium text-gray-700">Item Spacing</label>
                   <span className="text-xs text-gray-500">{settings.gap}"</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="0.5" 
                  step="0.05"
                  value={settings.gap}
                  onChange={(e) => setSettings(s => ({ ...s, gap: parseFloat(e.target.value) }))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>
          </div>

          <div className="p-6 flex-1">
             <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Actions</h2>
             <div className="space-y-3">
                <button 
                  onClick={addNewCard}
                  className="w-full flex items-center justify-center gap-2 border border-gray-300 bg-white text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  <Plus size={16} /> Add Empty Slot
                </button>
                <button 
                  onClick={() => bulkUploadRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 border border-indigo-200 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg hover:bg-indigo-100 transition-colors text-sm font-medium"
                >
                  <Upload size={16} /> Bulk Upload Images
                </button>
                 <button 
                  onClick={clearAll}
                  className="w-full flex items-center justify-center gap-2 border border-red-200 bg-red-50 text-red-600 px-4 py-2 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
                >
                  <Trash2 size={16} /> Clear All Images
                </button>
             </div>

             <div className="mt-8 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-indigo-600 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-indigo-900">AI Art Studio</h3>
                    <p className="text-xs text-indigo-700 mt-1 leading-relaxed">
                      Need custom art? Click the "AI Generate" button on any empty card slot to create unique images.
                    </p>
                  </div>
                </div>
             </div>
          </div>
        </aside>

        {/* Main Content (Scrollable) */}
        <main className="flex-1 bg-gray-100/50 relative overflow-y-auto">
          <PrintSheet 
            cards={cards} 
            settings={settings}
            templateType={templateType}
            onUpdateCard={handleUpdateCard}
            onRemoveCard={handleRemoveCard}
            onGenerateClick={handleGenerateClick}
          />
        </main>
      </div>

      {/* AI Generation Modal */}
      {activeCardId && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 no-print backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-2 text-indigo-600">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-bold text-lg text-gray-900">Generate Art</h3>
              </div>
              <button 
                onClick={() => setActiveCardId(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Describe your image
              </label>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={templateType === 'trading-card' ? "E.g., A cybernetic dragon breathing blue fire in a neon city..." : "E.g., A cute cat face, circle frame..."}
                className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-h-[120px] resize-none text-sm"
                autoFocus
              />
              
              {aiState.error && (
                <div className="mt-3 p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full flex-shrink-0" />
                  {aiState.error}
                </div>
              )}
            </div>

            <div className="p-6 bg-gray-50 flex justify-end gap-3 border-t border-gray-100">
              <button 
                onClick={() => setActiveCardId(null)}
                className="px-4 py-2 text-gray-600 font-medium text-sm hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executeGeneration}
                disabled={!aiPrompt.trim() || aiState.isGenerating}
                className={`flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-medium text-sm transition-all shadow-md hover:shadow-lg ${aiState.isGenerating ? 'opacity-70 cursor-wait' : 'hover:scale-[1.02]'}`}
              >
                {aiState.isGenerating ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Dreaming...
                  </>
                ) : (
                  <>
                    <Wand2 size={16} /> Generate
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <input 
        type="file"
        ref={bulkUploadRef}
        onChange={handleBulkUpload}
        multiple
        accept="image/*"
        className="hidden"
      />
    </div>
  );
};

export default App;
