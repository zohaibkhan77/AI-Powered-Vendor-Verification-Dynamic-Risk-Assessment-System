import React, { useRef, useState, useEffect } from 'react';

const LiveSelfieCapture = ({ onCaptureComplete }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [turnStep, setTurnStep] = useState('left');

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      setError('');
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Camera Error:", err);
      setError('Camera access denied. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    const currentStream = streamRef.current || stream || (videoRef.current ? videoRef.current.srcObject : null);
    if (currentStream) {
      try {
        currentStream.getTracks().forEach(track => track.stop());
      } catch (e) {
      }
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    streamRef.current = null;
    setStream(null);
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const context = canvasRef.current.getContext('2d');
    context.drawImage(videoRef.current, 0, 0, 640, 480);
    const imageData = canvasRef.current.toDataURL('image/jpeg');
    
    stopCamera();
    submitImage(imageData);
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null;
    const context = canvasRef.current.getContext('2d');
    context.drawImage(videoRef.current, 0, 0, 640, 480);
    return canvasRef.current.toDataURL('image/jpeg');
  };

  const checkHeadTurn = async (requiredTurn) => {
    const frame = captureFrame();
    if (!frame) return;

    setCapturing(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/liveness/head_turn', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ image: frame, required_turn: requiredTurn })
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Head turn check failed');
        return;
      }

      if (!data.passed) {
        setError(`Please turn your head ${requiredTurn} and try again.`);
        return;
      }

      if (requiredTurn === 'left') setTurnStep('right');
      if (requiredTurn === 'right') setTurnStep('capture');
    } catch (err) {
      setError('Network error. Check console.');
    } finally {
      setCapturing(false);
    }
  };

  const submitImage = async (base64Image) => {
    setCapturing(true);
    setError('');
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:5000/api/capture-live-selfie', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ image: base64Image })
        });
        
        const data = await response.json();
        if (response.ok) {
            setResult(data);
            if (onCaptureComplete) onCaptureComplete(data);
        } else {
            setError(data.error || 'Verification failed');
        }
    } catch (err) {
        setError('Network error. Check console.');
    } finally {
        setCapturing(false);
    }
  };

  return (
    <div className="bg-slate-800 p-6 rounded-lg shadow-lg border border-slate-700 max-w-md mx-auto">
      <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
        <span className="text-2xl">📸</span> Live Identity Verification
      </h3>
      
      {error && <div className="bg-red-900/50 text-red-200 p-3 rounded mb-4 text-sm">{error}</div>}
      
      {!result ? (
        <div className="space-y-4">
            <div className="relative bg-black rounded-lg overflow-hidden aspect-video border border-slate-600">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                <div className="absolute inset-0 pointer-events-none border-2 border-blue-500/30 rounded-lg m-8"></div>
            </div>
            <canvas ref={canvasRef} width="640" height="480" className="hidden" />
            
            <button 
                onClick={() => {
                  if (turnStep === 'left') return checkHeadTurn('left');
                  if (turnStep === 'right') return checkHeadTurn('right');
                  return captureImage();
                }}
                disabled={capturing || !stream}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
                {capturing ? (
                   <>
                     <span className="animate-spin">⏳</span> Verifying...
                   </>
                ) : turnStep !== 'capture'
                  ? `Turn ${turnStep.toUpperCase()}`
                  : 'Capture & Verify'}
            </button>
            <p className="text-xs text-gray-400 text-center">
                {turnStep !== 'capture'
                  ? `Step: Turn your head ${turnStep} (keep your face inside the frame).`
                  : 'Position your face within the frame. Ensure good lighting.'}
            </p>
        </div>
      ) : (
        <div className="space-y-4 animate-fade-in text-center">
            <div className={`p-6 rounded-lg ${
                result.verification?.cnic_match?.match ? 'bg-green-900/20 border-green-800' : 'bg-yellow-900/20 border-yellow-800'
            } border`}>
                <div className="text-5xl mb-4">
                    {result.verification?.cnic_match?.match ? "✅" : "⚠️"}
                </div>
                
                <h4 className="text-xl font-bold text-white mb-2">
                    {result.verification?.cnic_match?.match ? "Identity Verified" : "Verification Flagged"}
                </h4>
                
                <p className="text-gray-300 text-sm mb-4">
                    {result.verification?.cnic_match?.match 
                        ? "Your live selfie has been successfully verified against your documents." 
                        : "We couldn't automatically verify your identity. Your account has been flagged for manual admin review."}
                </p>

                <div className="text-xs text-gray-500">
                    Liveness Check: <span className="text-green-400">PASSED</span>
                </div>
            </div>
            
            <div className="text-[10px] text-gray-500">
                This is an AI-based biometric consistency check, not NADRA verification.
            </div>

            <button onClick={() => { setResult(null); setError(''); setTurnStep('left'); startCamera(); }} className="w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded transition-colors">
                Verify Again
            </button>
        </div>
      )}
    </div>
  );
};

export default LiveSelfieCapture;
