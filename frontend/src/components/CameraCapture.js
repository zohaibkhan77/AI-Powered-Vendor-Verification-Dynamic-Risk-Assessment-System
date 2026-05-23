import React, { useRef, useState, useEffect } from 'react';

const CameraCapture = ({ onCapture, onCancel }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timersRef = useRef([]);
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [capturing, setCapturing] = useState(false);
  const [instruction, setInstruction] = useState('Move your head LEFT');

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      setCameraError('');
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      setInstruction('Move your head LEFT');
      timersRef.current = [
        setTimeout(() => setInstruction('Move your head RIGHT'), 3000),
        setTimeout(() => setInstruction('Now look STRAIGHT and capture'), 6000)
      ];
    } catch (err) {
      console.error("Camera Error:", err);
      setCameraError('Camera access denied. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    if (timersRef.current && timersRef.current.length) {
      timersRef.current.forEach((t) => {
        try {
          clearTimeout(t);
        } catch (e) {
        }
      });
      timersRef.current = [];
    }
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

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    if (capturing) return;
    setCapturing(true);

    const context = canvasRef.current.getContext('2d');
    context.drawImage(videoRef.current, 0, 0, 640, 480);

    canvasRef.current.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], "live_selfie.jpg", { type: "image/jpeg" });
        onCapture(file);
        stopCamera();
      }
      setCapturing(false);
    }, 'image/jpeg', 0.95);
  };

  const handleCancel = () => {
    stopCamera();
    if (onCancel) onCancel();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 p-6 rounded-lg shadow-xl max-w-lg w-full border border-slate-700">
        <h3 className="text-xl font-bold text-white mb-4">Capture Photo</h3>

        <div className="text-xs text-gray-300 mb-3">
          {instruction}
        </div>
        
        {cameraError ? (
           <div className="text-red-400 mb-4">{cameraError}</div>
        ) : (
           <div className="relative bg-black rounded-lg overflow-hidden aspect-video mb-4">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
           </div>
        )}
        
        <canvas ref={canvasRef} width="640" height="480" className="hidden" />
        
        <div className="flex gap-4">
            <button 
                onClick={handleCancel}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-2 rounded transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={handleCapture}
                disabled={!!cameraError || !stream || capturing}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded transition-colors disabled:opacity-50"
            >
                {capturing ? 'Capturing...' : 'Capture & Save'}
            </button>
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
