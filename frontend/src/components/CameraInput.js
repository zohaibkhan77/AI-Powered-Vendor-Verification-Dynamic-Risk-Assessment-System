import React, { useRef, useState, useEffect } from 'react';

const CameraInput = ({ onCapture, onCancel }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [error, setError] = useState('');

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
    
    canvasRef.current.toBlob((blob) => {
        if (blob) {
            const file = new File([blob], "live_selfie.jpg", { type: "image/jpeg" });
            onCapture(file);
            stopCamera();
        }
    }, 'image/jpeg', 0.95);
  };

  return (
    <div className="bg-black rounded-lg overflow-hidden relative w-full max-w-md aspect-video border-2 border-slate-600">
      {error ? (
        <div className="flex items-center justify-center h-full text-red-400 p-4 text-center">
            {error}
        </div>
      ) : (
        <>
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
            <canvas ref={canvasRef} width="640" height="480" className="hidden" />
            
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
                <button 
                    type="button"
                    onClick={() => { stopCamera(); onCancel(); }}
                    className="bg-red-600/80 text-white px-4 py-2 rounded-full hover:bg-red-700 backdrop-blur-sm"
                >
                    Cancel
                </button>
                <button 
                    type="button"
                    onClick={captureImage}
                    className="bg-blue-600 text-white px-6 py-2 rounded-full hover:bg-blue-700 font-bold shadow-lg backdrop-blur-sm"
                >
                    📸 Capture
                </button>
            </div>
        </>
      )}
    </div>
  );
};

export default CameraInput;
