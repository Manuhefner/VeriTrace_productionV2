import { useEffect, useRef, useState, useCallback } from "react";
import { BrowserMultiFormatReader, Result, BarcodeFormat, DecodeHintType } from "@zxing/library";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Camera, CameraOff, RefreshCw, Volume2, VolumeX, Flashlight, FlashlightOff } from "lucide-react";

interface BarcodeScannerProps {
  onScan: (result: string, format: string) => void;
  onError?: (error: Error) => void;
  formats?: BarcodeFormat[];
  continuous?: boolean;
  showPreview?: boolean;
  className?: string;
}

interface DeviceInfo {
  deviceId: string;
  label: string;
}

export default function BarcodeScanner({
  onScan,
  onError,
  formats = [
    BarcodeFormat.QR_CODE,
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.DATA_MATRIX,
  ],
  continuous = false,
  showPreview = true,
  className = "",
}: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>("");
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create audio context for beep sound
  const playBeep = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 1800;
      oscillator.type = "sine";
      gainNode.gain.value = 0.3;
      
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (e) {
      console.warn("Audio not supported:", e);
    }
  }, [soundEnabled]);

  // Vibrate for haptic feedback
  const vibrate = useCallback(() => {
    if (navigator.vibrate) {
      navigator.vibrate(100);
    }
  }, []);

  // Initialize reader and get devices
  useEffect(() => {
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, formats);
    hints.set(DecodeHintType.TRY_HARDER, true);
    
    readerRef.current = new BrowserMultiFormatReader(hints);

    // Get available video devices
    const reader = readerRef.current;
    reader.listVideoInputDevices()
      .then((videoInputDevices) => {
        const deviceList = videoInputDevices.map((device: { deviceId: string; label: string }, index: number) => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
        }));
        setDevices(deviceList);
        
        // Select back camera by default if available
        const backCamera = deviceList.find(
          (d: DeviceInfo) => d.label.toLowerCase().includes("back") || d.label.toLowerCase().includes("rear")
        );
        if (backCamera) {
          setSelectedDevice(backCamera.deviceId);
        } else if (deviceList.length > 0) {
          setSelectedDevice(deviceList[0].deviceId);
        }
      })
      .catch((err: Error) => {
        console.error("Error listing devices:", err);
        setError("Could not access camera. Please ensure camera permissions are granted.");
        onError?.(err);
      });

    return () => {
      if (readerRef.current) {
        readerRef.current.reset();
      }
    };
  }, [formats, onError]);

  // Handle scan result
  const handleResult = useCallback(
    (result: Result) => {
      const text = result.getText();
      const format = BarcodeFormat[result.getBarcodeFormat()];
      
      // Avoid duplicate scans
      if (text === lastResult) return;
      
      setLastResult(text);
      playBeep();
      vibrate();
      onScan(text, format);
      
      // Clear last result after delay for continuous scanning
      if (continuous) {
        setTimeout(() => setLastResult(null), 2000);
      }
    },
    [lastResult, playBeep, vibrate, onScan, continuous]
  );

  // Start scanning
  const startScanning = useCallback(async () => {
    if (!readerRef.current || !videoRef.current || !selectedDevice) return;

    setError(null);
    setIsScanning(true);

    try {
      await readerRef.current.decodeFromVideoDevice(
        selectedDevice,
        videoRef.current,
        (result, err) => {
          if (result) {
            handleResult(result);
            if (!continuous) {
              stopScanning();
            }
          }
          if (err && !(err.name === "NotFoundException")) {
            console.warn("Scan error:", err);
          }
        }
      );

      // Check torch support
      const stream = videoRef.current.srcObject as MediaStream;
      if (stream) {
        const track = stream.getVideoTracks()[0];
        const capabilities = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
        setTorchSupported(!!capabilities.torch);
      }
    } catch (err) {
      console.error("Error starting scanner:", err);
      setError("Failed to start camera. Please check permissions.");
      setIsScanning(false);
      onError?.(err as Error);
    }
  }, [selectedDevice, handleResult, continuous, onError]);

  // Stop scanning
  const stopScanning = useCallback(() => {
    if (readerRef.current) {
      readerRef.current.reset();
    }
    setIsScanning(false);
    setTorchEnabled(false);
  }, []);

  // Toggle torch
  const toggleTorch = useCallback(async () => {
    if (!videoRef.current) return;
    
    const stream = videoRef.current.srcObject as MediaStream;
    if (!stream) return;
    
    const track = stream.getVideoTracks()[0];
    const newTorchState = !torchEnabled;
    
    try {
      await track.applyConstraints({
        advanced: [{ torch: newTorchState } as MediaTrackConstraintSet],
      });
      setTorchEnabled(newTorchState);
    } catch (err) {
      console.error("Torch toggle failed:", err);
    }
  }, [torchEnabled]);

  // Handle device change
  useEffect(() => {
    if (isScanning && selectedDevice) {
      stopScanning();
      setTimeout(startScanning, 100);
    }
  }, [selectedDevice]);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Barcode Scanner
            </CardTitle>
            <CardDescription>
              Scan QR codes, barcodes, and batch numbers
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? "Mute" : "Unmute"}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </Button>
            {torchSupported && isScanning && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTorch}
                title={torchEnabled ? "Turn off flashlight" : "Turn on flashlight"}
              >
                {torchEnabled ? (
                  <FlashlightOff className="h-4 w-4" />
                ) : (
                  <Flashlight className="h-4 w-4" />
                )}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Device selector */}
        {devices.length > 1 && (
          <Select value={selectedDevice} onValueChange={setSelectedDevice}>
            <SelectTrigger>
              <SelectValue placeholder="Select camera" />
            </SelectTrigger>
            <SelectContent>
              {devices.map((device) => (
                <SelectItem key={device.deviceId} value={device.deviceId}>
                  {device.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Video preview */}
        {showPreview && (
          <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            {!isScanning && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <CameraOff className="h-12 w-12 text-white/50" />
              </div>
            )}
            {isScanning && (
              <div className="absolute inset-0 pointer-events-none">
                {/* Scanning overlay */}
                <div className="absolute inset-0 border-2 border-primary/50 rounded-lg" />
                <div className="absolute left-1/4 right-1/4 top-1/3 bottom-1/3 border-2 border-primary rounded-lg animate-pulse" />
                {/* Scanning line animation */}
                <div className="absolute left-1/4 right-1/4 top-1/3 h-0.5 bg-primary animate-scan" />
              </div>
            )}
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Last scan result */}
        {lastResult && (
          <div className="p-3 bg-primary/10 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Last scan:</span>
              <Badge variant="outline">Scanned</Badge>
            </div>
            <p className="font-mono text-sm mt-1 break-all">{lastResult}</p>
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-2">
          {!isScanning ? (
            <Button onClick={startScanning} className="flex-1" disabled={!selectedDevice}>
              <Camera className="h-4 w-4 mr-2" />
              Start Scanning
            </Button>
          ) : (
            <Button onClick={stopScanning} variant="destructive" className="flex-1">
              <CameraOff className="h-4 w-4 mr-2" />
              Stop Scanning
            </Button>
          )}
          {isScanning && (
            <Button variant="outline" onClick={() => { stopScanning(); setTimeout(startScanning, 100); }}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
