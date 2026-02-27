/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import { Camera, AlertTriangle, CheckCircle, Info, Activity, Shield, Settings, History } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeTrafficFrame } from './services/trafficAi';

interface Detection {
  object: string;
  action: string;
  isViolation: boolean;
  description: string;
}

interface AnalysisResult {
  status: 'safe' | 'warning' | 'violation';
  detections: Detection[];
  summary: string;
}

export default function App() {
  const webcamRef = useRef<Webcam>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [autoMode, setAutoMode] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");

  const handleCameraError = useCallback((err: string | DOMException) => {
    console.error("Camera error:", err);
    setCameraError("Unable to access camera. Please ensure you have granted permission and are using a supported browser.");
  }, []);

  const toggleCamera = () => {
    setFacingMode(prev => prev === "user" ? "environment" : "user");
    setCameraError(null);
  };

  const captureAndAnalyze = useCallback(async () => {
    if (!webcamRef.current) return;
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const imageSrc = webcamRef.current.getScreenshot();
      if (!imageSrc) throw new Error("Failed to capture image");

      const analysis = await analyzeTrafficFrame(imageSrc);
      if (analysis) {
        setResult(analysis);
        setHistory(prev => [analysis, ...prev].slice(0, 10));
      } else {
        setError("AI Analysis failed. Please try again.");
      }
    } catch (err) {
      setError("Error accessing camera or AI service.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (autoMode) {
      interval = setInterval(() => {
        if (!isAnalyzing) {
          captureAndAnalyze();
        }
      }, 5000); // Analyze every 5 seconds in auto mode
    }
    return () => clearInterval(interval);
  }, [autoMode, isAnalyzing, captureAndAnalyze]);

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tighter flex items-center gap-2">
            <Shield className="w-6 h-6" />
            TRAFFIC GUARD AI
          </h1>
          <p className="text-xs font-mono opacity-60 uppercase tracking-widest mt-1">
            Real-time Rule Detection System // v1.0.4
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={toggleCamera}
            className="px-3 py-1 border border-[#141414] rounded-full text-[10px] font-mono hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors"
          >
            SWITCH CAMERA
          </button>
          <div className="flex items-center gap-2 px-3 py-1 border border-[#141414] rounded-full text-xs font-mono">
            <Activity className={`w-3 h-3 ${isAnalyzing ? 'animate-pulse text-red-600' : 'text-green-600'}`} />
            {isAnalyzing ? 'PROCESSING' : 'STANDBY'}
          </div>
          <button 
            onClick={() => setAutoMode(!autoMode)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${autoMode ? 'bg-[#141414] text-[#E4E3E0]' : 'border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0]'}`}
          >
            {autoMode ? 'AUTO-PILOT ON' : 'MANUAL MODE'}
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-88px)]">
        {/* Left Panel: Camera View */}
        <section className="lg:col-span-8 border-r border-[#141414] p-6 flex flex-col gap-6">
          <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-[#141414] shadow-2xl flex items-center justify-center">
            {!cameraError ? (
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                className="w-full h-full object-cover opacity-80"
                videoConstraints={{ facingMode }}
                onUserMediaError={handleCameraError}
                onUserMedia={() => setCameraError(null)}
              />
            ) : (
              <div className="text-center p-8 space-y-4">
                <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
                <p className="text-red-400 text-sm font-mono max-w-xs">{cameraError}</p>
                <button 
                  onClick={() => { setCameraError(null); setFacingMode("user"); }}
                  className="px-4 py-2 bg-white text-black text-xs font-bold rounded hover:bg-gray-200"
                >
                  TRY FRONT CAMERA
                </button>
              </div>
            )}
            
            {/* Overlay Grid */}
            <div className="absolute inset-0 pointer-events-none border-[20px] border-transparent">
              <div className="w-full h-full border border-white/10 grid grid-cols-3 grid-rows-3">
                {[...Array(9)].map((_, i) => (
                  <div key={i} className="border border-white/5" />
                ))}
              </div>
            </div>

            {/* Status Indicator */}
            <AnimatePresence>
              {result && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute bottom-6 left-6 right-6"
                >
                  <div className={`p-4 rounded border backdrop-blur-md flex items-center gap-4 ${
                    result.status === 'violation' ? 'bg-red-500/20 border-red-500 text-red-200' :
                    result.status === 'warning' ? 'bg-yellow-500/20 border-yellow-500 text-yellow-200' :
                    'bg-green-500/20 border-green-500 text-green-200'
                  }`}>
                    {result.status === 'violation' ? <AlertTriangle className="w-6 h-6 shrink-0" /> :
                     result.status === 'warning' ? <Info className="w-6 h-6 shrink-0" /> :
                     <CheckCircle className="w-6 h-6 shrink-0" />}
                    <div>
                      <p className="font-bold text-sm uppercase tracking-tight">{result.status} DETECTED</p>
                      <p className="text-xs opacity-90">{result.summary}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Corner Accents */}
            <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-white/40" />
            <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-white/40" />
            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-white/40" />
            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-white/40" />
          </div>

          <div className="flex gap-4">
            <button
              onClick={captureAndAnalyze}
              disabled={isAnalyzing}
              className="flex-1 bg-[#141414] text-[#E4E3E0] py-4 rounded-lg font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-all active:scale-[0.98]"
            >
              <Camera className="w-5 h-5" />
              {isAnalyzing ? 'ANALYZING FRAME...' : 'CAPTURE & ANALYZE'}
            </button>
          </div>

          {error && (
            <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </div>
          )}
        </section>

        {/* Right Panel: Data & History */}
        <aside className="lg:col-span-4 overflow-y-auto bg-[#E4E3E0]">
          <div className="p-6 space-y-8">
            {/* Detections List */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif italic text-xs uppercase tracking-widest opacity-50">Active Detections</h2>
                <Settings className="w-4 h-4 opacity-30" />
              </div>
              <div className="space-y-2">
                {result?.detections.map((det, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-3 border border-[#141414] rounded flex items-start gap-3 bg-white/50"
                  >
                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${det.isViolation ? 'bg-red-600 animate-pulse' : 'bg-green-600'}`} />
                    <div>
                      <p className="text-xs font-mono font-bold uppercase">{det.object}</p>
                      <p className="text-[11px] opacity-70 leading-tight">{det.description}</p>
                    </div>
                  </motion.div>
                )) || (
                  <div className="py-12 text-center border border-dashed border-[#141414] rounded opacity-30">
                    <p className="text-xs font-mono">NO DATA CAPTURED</p>
                  </div>
                )}
              </div>
            </section>

            {/* History Feed */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <History className="w-4 h-4 opacity-50" />
                <h2 className="font-serif italic text-xs uppercase tracking-widest opacity-50">Event Log</h2>
              </div>
              <div className="space-y-1">
                {history.map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-2 border-b border-[#141414]/10 text-[10px] font-mono">
                    <span className="opacity-50">[{new Date().toLocaleTimeString()}]</span>
                    <span className={`font-bold ${
                      item.status === 'violation' ? 'text-red-600' :
                      item.status === 'warning' ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>{item.status.toUpperCase()}</span>
                    <span className="truncate max-w-[150px] opacity-70">{item.summary}</span>
                  </div>
                ))}
                {history.length === 0 && (
                  <p className="text-center py-4 text-[10px] font-mono opacity-30 italic">WAITING FOR INPUT...</p>
                )}
              </div>
            </section>

            {/* System Info */}
            <section className="pt-8 border-t border-[#141414]/10">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 border border-[#141414] rounded bg-[#141414] text-[#E4E3E0]">
                  <p className="text-[9px] font-mono opacity-50 uppercase">Model</p>
                  <p className="text-xs font-bold">GEMINI-3-FLASH</p>
                </div>
                <div className="p-3 border border-[#141414] rounded">
                  <p className="text-[9px] font-mono opacity-50 uppercase">Latency</p>
                  <p className="text-xs font-bold">~1.2s</p>
                </div>
              </div>
            </section>
          </div>
        </aside>
      </main>
    </div>
  );
}
