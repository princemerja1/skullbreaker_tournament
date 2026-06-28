"use client";

import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Crop, Search, X } from "lucide-react";

export function TournamentBannerField({ 
  initialValue = "", 
  initialGame = "BGMI",
  name = "banner_url",
  label = "Banner Image URL",
  onlyHeroes = false
}: { 
  initialValue?: string; 
  initialGame?: string;
  name?: string;
  label?: string;
  onlyHeroes?: boolean;
}) {
  const [bannerUrl, setBannerUrl] = useState(initialValue);
  const [searchQuery, setSearchQuery] = useState(initialGame);
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    setBannerUrl(initialValue);
  }, [initialValue]);

  useEffect(() => {
    setSearchQuery(initialGame);
  }, [initialGame]);

  // Cropper states
  const [showCropModal, setShowCropModal] = useState(false);
  const [scale, setScale] = useState(1);
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [imgDimensions, setImgDimensions] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const cropWidth = 400;
  const cropHeight = 225; // 16:9 ratio
  const imgRef = useRef<HTMLImageElement>(null);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const naturalWidth = img.naturalWidth;
    const naturalHeight = img.naturalHeight;
    
    // Fit image to cover the crop box (16:9)
    const ratioX = cropWidth / naturalWidth;
    const ratioY = cropHeight / naturalHeight;
    const fitRatio = Math.max(ratioX, ratioY);
    
    setImgDimensions({
      width: naturalWidth * fitRatio,
      height: naturalHeight * fitRatio
    });
    setPosX(0);
    setPosY(0);
    setScale(1);
  };

  const limitPos = (x: number, y: number, currentScale: number) => {
    const maxDragX = Math.max(0, (imgDimensions.width * currentScale - cropWidth) / 2);
    const maxDragY = Math.max(0, (imgDimensions.height * currentScale - cropHeight) / 2);
    return {
      x: Math.max(-maxDragX, Math.min(maxDragX, x)),
      y: Math.max(-maxDragY, Math.min(maxDragY, y))
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - posX, y: e.clientY - posY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const nextX = e.clientX - dragStart.x;
    const nextY = e.clientY - dragStart.y;
    const limited = limitPos(nextX, nextY, scale);
    setPosX(limited.x);
    setPosY(limited.y);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    setIsDragging(true);
    setDragStart({ 
      x: e.touches[0].clientX - posX, 
      y: e.touches[0].clientY - posY 
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const nextX = e.touches[0].clientX - dragStart.x;
    const nextY = e.touches[0].clientY - dragStart.y;
    const limited = limitPos(nextX, nextY, scale);
    setPosX(limited.x);
    setPosY(limited.y);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleSaveCrop = () => {
    const imgElement = imgRef.current;
    if (!imgElement || !bannerUrl) return;

    const canvas = document.createElement("canvas");
    canvas.width = 1200; // Output width
    canvas.height = 675; // Output height (16:9)

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scaleFactor = canvas.width / cropWidth;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    // Translate origin to canvas center plus scaled offset
    ctx.translate(canvas.width / 2 + posX * scaleFactor, canvas.height / 2 + posY * scaleFactor);
    // Apply zoom scale
    ctx.scale(scale, scale);

    // Draw the image centered at the new origin
    const w = imgDimensions.width * scaleFactor;
    const h = imgDimensions.height * scaleFactor;
    ctx.drawImage(imgElement, -w / 2, -h / 2, w, h);

    ctx.restore();

    try {
      const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      setBannerUrl(dataUrl);
      setShowCropModal(false);
    } catch (e) {
      console.error("Tainted canvas error:", e);
      alert("Failed to crop image due to browser security restrictions (CORS). Please upload a file or try another image URL.");
    }
  };

  const triggerSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsFetching(true);
    try {
      const res = await fetch(`/api/admin/steamgriddb?query=${encodeURIComponent(searchQuery)}&t=${Date.now()}${onlyHeroes ? "&onlyHeroes=true" : ""}`);
      const data = await res.json();
      if (data.url) {
        setBannerUrl(data.url);
      } else if (data.error) {
        alert(data.error);
      }
    } catch (e) {
      console.error("Failed to fetch image:", e);
      alert("Failed to connect to image generator.");
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500">{label}</label>
        <Input 
          name={name} 
          placeholder="https://example.com/banner.jpg" 
          value={bannerUrl}
          onChange={(e) => setBannerUrl(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3 bg-zinc-950/40 border border-zinc-800 rounded-lg p-3">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">SteamGridDB Game Search</label>
          <Input 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. Valorant, BGMI, PUBG" 
            className="h-9 bg-zinc-950/80 border-zinc-800" 
            type="text"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                triggerSearch();
              }
            }}
          />
        </div>
        <div className="flex gap-2">
          <Button 
            type="button" 
            disabled={isFetching} 
            onClick={triggerSearch} 
            className="h-9 bg-zinc-900 text-zinc-300 hover:bg-brand hover:text-white border border-zinc-800 transition-colors uppercase font-bold text-xs tracking-wider"
          >
            {isFetching ? "Searching..." : "🎲 Random Grid"}
          </Button>
          {bannerUrl && (
            <Button
              type="button"
              onClick={() => setShowCropModal(true)}
              className="h-9 bg-zinc-900 text-zinc-300 hover:bg-brand hover:text-white border border-zinc-800 transition-colors uppercase font-bold text-xs tracking-wider gap-2"
            >
              <Crop className="h-4 w-4" /> Crop
            </Button>
          )}
        </div>
      </div>

      {bannerUrl && (
        <div className="mt-4 border border-zinc-800 bg-zinc-950/50 p-3 rounded-lg max-w-md">
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-2">Live Preview:</p>
          <div className="aspect-video w-full rounded overflow-hidden relative bg-zinc-900 border border-zinc-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={bannerUrl} 
              alt="Banner Preview" 
              className="object-cover w-full h-full"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      )}

      {/* Premium Dark Glass Crop Modal */}
      {showCropModal && bannerUrl && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <h3 className="text-lg font-bold uppercase text-white tracking-wider flex items-center gap-2">
                <Crop className="h-5 w-5 text-brand" /> Crop Banner Image
              </h3>
              <button 
                type="button" 
                onClick={() => setShowCropModal(false)}
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center space-y-4">
              <p className="text-xs text-zinc-400 font-sans text-center">
                Drag to position the image inside the crop window, and use the zoom slider below.
              </p>

              {/* Crop Box Window */}
              <div 
                className="relative overflow-hidden border-2 border-brand bg-zinc-900 rounded-lg cursor-move select-none" 
                style={{ width: `${cropWidth}px`, height: `${cropHeight}px` }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleMouseUp}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  ref={imgRef}
                  src={bannerUrl.startsWith("data:") ? bannerUrl : `/api/admin/image-proxy?url=${encodeURIComponent(bannerUrl)}`} 
                  alt="Crop Target"
                  draggable={false}
                  className="max-w-none max-h-none pointer-events-none"
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: `${imgDimensions.width}px`,
                    height: `${imgDimensions.height}px`,
                    transform: `translate(-50%, -50%) translate(${posX}px, ${posY}px) scale(${scale})`,
                    transformOrigin: "center center",
                  }}
                  onLoad={handleImageLoad}
                />
                
                {/* Visual guidelines */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-20">
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-white" />
                  <div className="border-r border-white" />
                  <div />
                </div>
              </div>

              {/* Zoom Slider */}
              <div className="w-full space-y-2">
                <div className="flex justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                  <span>Zoom: {Math.round(scale * 100)}%</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="4" 
                  step="0.05"
                  value={scale} 
                  onChange={(e) => {
                    const nextScale = parseFloat(e.target.value);
                    const limited = limitPos(posX, posY, nextScale);
                    setScale(nextScale);
                    setPosX(limited.x);
                    setPosY(limited.y);
                  }}
                  className="w-full accent-brand h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-zinc-900 pt-4">
              <Button 
                type="button" 
                onClick={() => setShowCropModal(false)}
                className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold uppercase text-xs tracking-wider"
              >
                Cancel
              </Button>
              <Button 
                type="button" 
                onClick={handleSaveCrop}
                className="bg-brand hover:bg-brand-hover text-white font-bold uppercase text-xs tracking-wider"
              >
                Apply Crop
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
