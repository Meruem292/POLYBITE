import React, { useState, useRef } from 'react';
import { generateVeoVideo } from '../services/geminiService';
import { Button } from './Button';
import { VideoGenerationState } from '../types';

export const VeoStudio: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [genState, setGenState] = useState<VideoGenerationState>({
    isLoading: false,
    videoUri: null,
    error: null,
    statusMessage: ''
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setGenState(prev => ({ ...prev, videoUri: null, error: null }));
    }
  };

  const handleGenerate = async () => {
    if (!file) return;

    // Check for API Key
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await window.aistudio.openSelectKey();
        // Assume success after opening dialog as per instructions
      }
    }

    setGenState({
      isLoading: true,
      videoUri: null,
      error: null,
      statusMessage: "Initializing Veo..."
    });

    try {
      setGenState(prev => ({ ...prev, statusMessage: "Uploading & Dreaming..." }));
      const uri = await generateVeoVideo(file, prompt || "Cinematic transformation of a plastic bottle being recycled, magical particles, 4k");
      
      setGenState({
        isLoading: false,
        videoUri: uri,
        error: null,
        statusMessage: "Complete!"
      });
    } catch (err: any) {
      if (err.message && err.message.includes("Requested entity was not found")) {
         // Handle possible API key session expiry
         await window.aistudio?.openSelectKey();
         setGenState({
            isLoading: false,
            videoUri: null,
            error: "API Key session expired. Please try again.",
            statusMessage: "Failed"
         });
         return;
      }
      setGenState({
        isLoading: false,
        videoUri: null,
        error: err.message || "Something went wrong",
        statusMessage: "Failed"
      });
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-white">Veo Recycling Studio</h2>
        <p className="text-slate-400 text-sm">Upload a photo to animate its recycling journey.</p>
      </div>

      <div className="flex-1 bg-slate-800/50 rounded-2xl border-2 border-slate-700/50 p-4 flex flex-col items-center justify-center relative overflow-hidden group">
        
        {genState.videoUri ? (
          <video 
            src={genState.videoUri} 
            controls 
            autoPlay 
            loop 
            className="w-full h-full object-contain rounded-lg"
          />
        ) : preview ? (
          <div className="relative w-full h-full">
            <img 
              src={preview} 
              alt="Preview" 
              className="w-full h-full object-contain rounded-lg opacity-80"
            />
            {genState.isLoading && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center backdrop-blur-sm">
                <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-teal-400 font-medium animate-pulse">{genState.statusMessage}</p>
              </div>
            )}
          </div>
        ) : (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="text-center cursor-pointer hover:scale-105 transition-transform"
          >
            <div className="w-20 h-20 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4 text-teal-400">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
            </div>
            <p className="text-slate-300 font-medium">Upload Image</p>
            <p className="text-slate-500 text-xs mt-1">Supports JPG, PNG</p>
          </div>
        )}
        
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*"
          onChange={handleFileChange}
        />
      </div>

      <div className="space-y-4">
         <div>
          <label className="block text-xs font-medium text-slate-400 mb-1 ml-1">Magic Prompt (Optional)</label>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Turn into a flower garden..."
            className="w-full bg-slate-800 border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50 placeholder:text-slate-600"
          />
        </div>

        {genState.error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm text-center">
            {genState.error}
          </div>
        )}

        <div className="flex gap-3">
            {preview && !genState.isLoading && (
                 <Button variant="secondary" onClick={() => {
                     setFile(null);
                     setPreview(null);
                     setGenState(prev => ({...prev, videoUri: null}));
                 }}>
                    Reset
                 </Button>
            )}
            <Button 
                className="flex-1"
                onClick={handleGenerate}
                disabled={!file}
                isLoading={genState.isLoading}
            >
                {genState.videoUri ? 'Regenerate' : 'Generate Video'}
            </Button>
        </div>
      </div>
    </div>
  );
};