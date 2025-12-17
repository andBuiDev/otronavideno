import React, { useState, useEffect, useRef } from 'react';
import { Gift, Plus, Trash2, Link as LinkIcon, Copy, RotateCcw, Sparkles, Camera, X, MessageCircle, ChevronRight, User } from 'lucide-react';
import { Button } from './components/Button';
import { Participant, Match, RevealData } from './types';
import { realizarSorteo, decodeToken } from './services/santaLogic';
import { generateChristmasMessage, generateRevealMessage } from './services/geminiService';
import { processImage } from './utils/imageHelper';

const App: React.FC = () => {
  // Routing State
  const [view, setView] = useState<'setup' | 'results' | 'reveal'>('setup');
  
  // Setup State
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [newName, setNewName] = useState('');
  const [newPhoto, setNewPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  
  // Result State
  const [matches, setMatches] = useState<Match[]>([]);
  
  // Reveal State
  const [revealData, setRevealData] = useState<RevealData | null>(null);
  const [revealStep, setRevealStep] = useState<'closed' | 'thinking' | 'open'>('closed');
  const [aiMessage, setAiMessage] = useState<string>('');
  const [aiRevealMessage, setAiRevealMessage] = useState<string>('');
  const [tokenUsed, setTokenUsed] = useState(false);

  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#reveal=')) {
        const token = hash.replace('#reveal=', '');
        
        const isUsed = localStorage.getItem(`santa_token_${token}`);
        if (isUsed) {
            setTokenUsed(true);
            setRevealData({ status: 'error', mensaje: 'Este sobre ya fue abierto y su contenido se ha autodestruido por seguridad.' });
        } else {
            const data = decodeToken(token);
            setRevealData(data);
        }
        setView('reveal');
      } else {
        setView('setup');
      }
    };
    
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsProcessingImg(true);
      try {
        const base64 = await processImage(e.target.files[0]);
        setNewPhoto(base64);
      } catch (error) {
        console.error("Error processing image", error);
        alert("No se pudo cargar la imagen. Intenta con otra.");
      } finally {
        setIsProcessingImg(false);
      }
    }
  };

  const handleAddParticipant = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) return;
    
    const newParticipant: Participant = {
      id: crypto.randomUUID(),
      nombre: newName.trim(),
      foto_url: newPhoto || undefined
    };
    
    setParticipants([...participants, newParticipant]);
    setNewName('');
    setNewPhoto(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    // Focus back on input
    const nameInput = document.getElementById('name-input');
    if (nameInput) nameInput.focus();
  };

  const handleRemoveParticipant = (id: string) => {
    setParticipants(participants.filter(p => p.id !== id));
  };

  const handleDraw = () => {
    try {
      const results = realizarSorteo(participants);
      setMatches(results);
      setView('results');
    } catch (error) {
      alert((error as Error).message);
    }
  };

  const copyLink = (link: string) => {
    navigator.clipboard.writeText(link);
    alert('¡Enlace copiado!');
  };

  const shareWhatsApp = (name: string, link: string) => {
      const text = `🎄 Hola ${name}, aquí tienes el enlace para descubrir a tu Amigo Secreto (Ábrelo solo tú): ${link}`;
      const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
  };

  const handleRevealClick = async () => {
    if (!revealData || !revealData.dador_nombre || !revealData.nombre_receptor) return;

    setRevealStep('thinking');
    
    // Start hints
    const hint = await generateChristmasMessage(revealData.dador_nombre, revealData.nombre_receptor);
    setAiMessage(hint);
    
    const finalMsg = await generateRevealMessage(revealData.nombre_receptor);
    setAiRevealMessage(finalMsg);

    const hash = window.location.hash;
    const token = hash.replace('#reveal=', '');
    localStorage.setItem(`santa_token_${token}`, 'true');

    setRevealStep('open');
  };

  const resetApp = () => {
      window.location.hash = '';
      setTokenUsed(false);
      setRevealData(null);
      setRevealStep('closed');
      setParticipants([]);
      setMatches([]);
      setView('setup');
  };

  // --- REVEAL VIEW (Special UI) ---
  if (view === 'reveal') {
    if (tokenUsed || !revealData || revealData.status === 'error') {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50 text-gray-800">
            <div className="bg-white p-8 rounded-3xl card-shadow max-w-md w-full text-center border-t-8 border-gray-400">
                <div className="mb-6 flex justify-center">
                    <div className="bg-gray-100 p-4 rounded-full">
                         <Trash2 className="w-12 h-12 text-gray-400" />
                    </div>
                </div>
                <h1 className="text-2xl font-heading font-bold mb-4">Enlace Expirado</h1>
                <p className="text-gray-500 mb-8">{revealData?.mensaje || "Este sobre ya fue abierto y destruido."}</p>
                <Button onClick={resetApp} fullWidth variant="primary">Crear mi propio sorteo</Button>
            </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-brand-red relative overflow-hidden">
        {/* Floating background elements */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none" 
             style={{backgroundImage: 'radial-gradient(white 1px, transparent 1px)', backgroundSize: '30px 30px'}}>
        </div>
        
        <div className="z-10 max-w-md w-full perspective-1000">
          <div className={`relative transition-all duration-700 transform ${revealStep === 'open' ? 'rotate-y-180' : ''}`}>
            
            {/* FRONT */}
            {revealStep !== 'open' && (
               <div className="bg-white p-10 rounded-3xl card-shadow text-center relative border-b-8 border-red-200">
               <div className="mb-8">
                 <span className="bg-red-100 text-brand-red px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wider">
                   Para: {revealData.dador_nombre}
                 </span>
               </div>
               
               <Gift className={`w-32 h-32 mx-auto text-brand-red mb-8 ${revealStep === 'thinking' ? 'animate-bounce' : ''}`} />
               
               <h2 className="text-3xl font-heading font-bold text-gray-800 mb-6">
                 {revealStep === 'thinking' ? "Generando magia..." : "Tu Amigo Secreto"}
               </h2>
               
               {revealStep === 'closed' && (
                 <Button onClick={handleRevealClick} fullWidth variant="primary" className="text-lg py-4 shadow-xl rounded-xl">
                   <Sparkles className="w-5 h-5" />
                   Revelar ahora
                 </Button>
               )}
             </div>
            )}

            {/* BACK (RESULT) */}
            {revealStep === 'open' && (
              <div className="bg-white p-8 rounded-3xl card-shadow text-center animate-in fade-in zoom-in duration-500 relative overflow-hidden border-b-8 border-green-400">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-400 via-yellow-400 to-green-400"></div>

                <div className="mb-6 relative z-10">
                    <p className="text-gray-500 italic text-lg">
                        "{aiMessage}"
                    </p>
                </div>

                <div className="relative w-56 h-56 mx-auto mb-6 z-10">
                    <div className="absolute inset-0 bg-green-100 rounded-full animate-pulse transform scale-110"></div>
                    <img 
                        src={revealData.foto_receptor_url} 
                        alt="Receptor" 
                        className="w-56 h-56 rounded-full object-cover border-4 border-white shadow-xl relative z-10 bg-gray-200"
                    />
                    <div className="absolute bottom-2 right-4 bg-brand-red text-white p-2 rounded-full shadow-lg z-20">
                         <Gift className="w-6 h-6" />
                    </div>
                </div>
                
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1">Debes regalar a:</h3>
                <h1 className="text-4xl font-heading font-bold text-gray-800 mb-4">{revealData.nombre_receptor}</h1>
                
                <p className="text-sm text-gray-600 mb-6 bg-gray-50 p-3 rounded-lg border border-gray-100">{aiRevealMessage}</p>

                <div className="bg-orange-50 p-3 rounded-lg text-xs text-orange-700 mb-6 flex items-start gap-2 text-left">
                    <span className="text-lg">📸</span>
                    <span>¡Haz una captura de pantalla! Si cierras esta página, no podrás volver a verla.</span>
                </div>

                <Button onClick={resetApp} variant="secondary" fullWidth>
                   Crear nuevo sorteo
                </Button>
              </div>
            )}

          </div>
        </div>
      </div>
    );
  }

  // --- MAIN SETUP VIEW ---
  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8">
      
      {/* Header */}
      <header className="text-center mb-10 mt-4">
        <div className="inline-flex items-center justify-center p-3 bg-red-100 rounded-full mb-4">
            <Gift className="w-8 h-8 text-brand-red" />
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-gray-800 mb-2">
          Amigo Secreto <span className="text-brand-red">Online</span>
        </h1>
        <p className="text-gray-500 text-lg">Organiza tu sorteo gratis, fácil y con fotos.</p>
      </header>

      {view === 'setup' && (
        <div className="space-y-6">
          
          {/* Input Card */}
          <div className="bg-white p-6 rounded-2xl card-shadow border border-gray-100">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-700 flex items-center gap-2">
                    <span className="bg-brand-red text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">1</span>
                    Añadir Participantes
                </h2>
                <span className="text-sm text-gray-400">{participants.length} añadidos</span>
            </div>

            <form onSubmit={handleAddParticipant} className="flex flex-col md:flex-row gap-3 items-stretch">
              {/* Photo Input */}
              <div className="relative group shrink-0 self-center md:self-auto">
                <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileSelect} 
                    accept="image/*" 
                    className="hidden" 
                    id="photo-upload"
                />
                <label 
                    htmlFor="photo-upload" 
                    className={`w-14 h-14 md:w-16 md:h-full rounded-xl flex items-center justify-center cursor-pointer border-2 border-dashed transition-all overflow-hidden ${newPhoto ? 'border-brand-red border-solid' : 'border-gray-300 hover:border-brand-red bg-gray-50'}`}
                >
                    {isProcessingImg ? (
                        <div className="animate-spin w-5 h-5 border-2 border-brand-red border-t-transparent rounded-full" />
                    ) : newPhoto ? (
                        <img src={newPhoto} alt="preview" className="w-full h-full object-cover" />
                    ) : (
                        <Camera className="w-6 h-6 text-gray-400 group-hover:text-brand-red" />
                    )}
                </label>
                {newPhoto && (
                    <button 
                        type="button"
                        onClick={() => { setNewPhoto(null); if(fileInputRef.current) fileInputRef.current.value='' }}
                        className="absolute -top-2 -right-2 bg-gray-800 text-white rounded-full p-1 shadow hover:bg-black"
                    >
                        <X className="w-3 h-3" />
                    </button>
                )}
              </div>

              {/* Name Input */}
              <input
                id="name-input"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nombre de la persona..."
                className="flex-1 bg-gray-50 border border-gray-200 focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-red-100 rounded-xl px-4 py-3 text-gray-800 outline-none transition-all"
              />
              
              <Button type="submit" variant="primary" disabled={!newName.trim() || isProcessingImg} className="md:w-auto">
                <Plus className="w-5 h-5" /> <span className="md:hidden">Añadir</span>
              </Button>
            </form>
          </div>

          {/* List Card */}
          {participants.length > 0 && (
              <div className="bg-white p-6 rounded-2xl card-shadow border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {participants.map((p) => (
                        <div key={p.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-red-100 hover:bg-red-50/30 transition-colors group">
                        <div className="flex items-center gap-3">
                            <img 
                            src={p.foto_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.nombre)}&background=random&color=fff`} 
                            alt="avatar" 
                            className="w-10 h-10 rounded-full object-cover shadow-sm bg-gray-200"
                            />
                            <span className="font-semibold text-gray-700">{p.nombre}</span>
                        </div>
                        <button 
                            onClick={() => handleRemoveParticipant(p.id)}
                            className="text-gray-400 hover:text-red-500 p-2 transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                        </div>
                    ))}
                </div>
              </div>
          )}

          {/* Action Area */}
          <div className="flex justify-center pt-4">
             <Button 
              onClick={handleDraw} 
              variant="primary"
              className="px-10 py-4 text-lg shadow-xl shadow-red-200"
              disabled={participants.length < 3}
            >
              <Sparkles className="w-5 h-5" />
              {participants.length < 3 ? `Añade ${3 - participants.length} más para sortear` : '¡Realizar Sorteo!'}
            </Button>
          </div>
          
          <p className="text-center text-sm text-gray-400 mt-8">
              Tus datos no se guardan en ningún servidor. Todo ocurre en tu navegador.
          </p>
        </div>
      )}

      {view === 'results' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-500">
           
           <div className="bg-green-50 border border-green-200 p-6 rounded-2xl text-center mb-8">
                <h2 className="text-2xl font-heading font-bold text-green-800 mb-2">¡Sorteo Completado! 🎉</h2>
                <p className="text-green-700">Ahora comparte el enlace secreto con cada persona.</p>
           </div>

           <div className="grid gap-4 md:grid-cols-2">
            {matches.map((match) => (
              <div key={match.dador_id} className="bg-white p-5 rounded-2xl card-shadow border border-gray-100 flex flex-col">
                <div className="flex items-center gap-3 mb-4">
                     <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-brand-red">
                        <User className="w-5 h-5" />
                     </div>
                     <div>
                         <span className="text-xs text-gray-400 uppercase font-bold tracking-wider">Enviar a:</span>
                         <h3 className="font-bold text-lg text-gray-800 leading-tight">{match.dador_nombre}</h3>
                     </div>
                </div>
                
                <div className="mt-auto grid grid-cols-2 gap-2">
                    <Button onClick={() => copyLink(match.link_revelacion)} variant="secondary" className="text-sm px-2">
                        <Copy className="w-4 h-4" /> Copiar
                    </Button>
                    <Button onClick={() => shareWhatsApp(match.dador_nombre, match.link_revelacion)} variant="whatsapp" className="text-sm px-2">
                        <MessageCircle className="w-4 h-4" /> Enviar
                    </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center pt-8 pb-10">
              <Button onClick={() => setView('setup')} variant="danger">
                <RotateCcw className="w-4 h-4" /> Empezar de nuevo
              </Button>
          </div>

        </div>
      )}
    </div>
  );
};

export default App;