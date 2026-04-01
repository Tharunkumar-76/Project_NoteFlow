'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, RotateCw, Maximize, Minimize, Download } from 'lucide-react';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfViewerProps {
  fileUrl: string;
  pageCount?: number;
}

export default function PdfViewer({ fileUrl, pageCount: initialPageCount }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number>(initialPageCount || 0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pageInput, setPageInput] = useState('1');

  // Track container width for responsive rendering
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth);
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setLoading(false);
    setError(false);
  }, []);

  const onDocumentLoadError = useCallback(() => {
    setLoading(false);
    setError(true);
  }, []);

  const goToPrev = () => setCurrentPage((p) => Math.max(1, p - 1));
  const goToNext = () => setCurrentPage((p) => Math.min(numPages, p + 1));
  const zoomIn = () => setScale((s) => Math.min(2.5, s + 0.2));
  const zoomOut = () => setScale((s) => Math.max(0.5, s - 0.2));
  const fitWidth = () => setScale(1.0);
  const rotatePdf = () => setRotation((r) => (r + 90) % 360);
  
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };

  const handlePageInputSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const pageNum = parseInt(pageInput, 10);
      if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= numPages) {
        setCurrentPage(pageNum);
      } else {
        setPageInput(currentPage.toString());
      }
    }
  };

  useEffect(() => {
    setPageInput(currentPage.toString());
  }, [currentPage]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-[#f8f9fa]">
        <div className="w-16 h-16 bg-red-50 text-red-400 rounded-2xl flex items-center justify-center mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/>
            <path d="M14 2v4a2 2 0 0 0 2 2h4"/>
          </svg>
        </div>
        <h3 className="text-lg font-bold mb-2 text-(--fg)">Could not load PDF</h3>
        <p className="text-sm text-(--muted-fg) mb-4 max-w-xs">
          The document failed to load. You can open it directly instead.
        </p>
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-2.5 rounded-xl bg-(--primary) text-white font-semibold text-sm flex items-center gap-2 hover:opacity-90 transition-opacity shadow-md"
        >
          Open PDF
        </a>
      </div>
    );
  }

  return (
    <div className={`flex flex-col w-full bg-[#f8f9fa] ${isFullscreen ? 'h-screen fixed inset-0 z-[100]' : 'h-full'}`} ref={containerRef}>
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-white/80 backdrop-blur-md border-b border-gray-200/80 shrink-0 gap-3 shadow-sm z-10">
        
        {/* Navigation Group */}
        <div className="flex items-center gap-1.5 bg-gray-100/80 p-1 rounded-xl shadow-xs border border-gray-200/50">
          <button
            onClick={goToPrev}
            disabled={currentPage <= 1}
            className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all active:scale-95"
            title="Previous page"
          >
            <ChevronLeft className="w-4 h-4 text-gray-700" />
          </button>
          <div className="flex items-center gap-1.5 mx-1">
            <input 
              type="text" 
              value={pageInput}
              onChange={handlePageInputChange}
              onKeyDown={handlePageInputSubmit}
              onBlur={() => setPageInput(currentPage.toString())}
              className="w-10 text-center text-xs font-semibold text-gray-800 bg-white border border-gray-300 rounded-md py-1 focus:outline-none focus:ring-2 focus:ring-(--primary)/50 focus:border-(--primary)"
            />
            <span className="text-xs font-semibold text-gray-500 tabular-nums">
              of {numPages || '...'}
            </span>
          </div>
          <button
            onClick={goToNext}
            disabled={currentPage >= numPages}
            className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all active:scale-95"
            title="Next page"
          >
            <ChevronRight className="w-4 h-4 text-gray-700" />
          </button>
        </div>

        {/* View Controls Group */}
        <div className="flex items-center gap-1.5 bg-gray-100/80 p-1 rounded-xl shadow-xs border border-gray-200/50">
          <button
            onClick={zoomOut}
            disabled={scale <= 0.5}
            className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-40 transition-all active:scale-95 text-gray-600 hover:text-blue-600"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-bold text-gray-600 min-w-[42px] text-center tabular-nums cursor-default">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={zoomIn}
            disabled={scale >= 2.5}
            className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm disabled:opacity-40 transition-all active:scale-95 text-gray-600 hover:text-blue-600"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          
          <div className="w-px h-4 bg-gray-300 mx-1"></div>
          
          <button
            onClick={fitWidth}
            className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm transition-all active:scale-95 text-gray-600 hover:text-blue-600"
            title="Fit to width"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={rotatePdf}
            className="p-1.5 rounded-lg hover:bg-white hover:shadow-sm transition-all active:scale-95 text-gray-600 hover:text-blue-600"
            title="Rotate 90 degrees"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
        
        {/* Utility Group */}
        <div className="flex items-center gap-2">
          <a
            href={fileUrl}
            download
            className="p-2 rounded-xl bg-(--card) hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-semibold shadow-xs hover:shadow-sm flex items-center gap-1.5 transition-all active:scale-95"
            title="Download PDF"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download</span>
          </a>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-(--primary) text-white/90 hover:text-white border border-(--primary) shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* PDF canvas area */}
      <div className="flex-1 overflow-auto flex justify-center py-4 custom-scrollbar">
        {loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-10 h-10 border-3 border-(--primary) border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-(--muted-fg) font-medium">Loading document...</span>
          </div>
        )}
        <Document
          file={fileUrl}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          loading={null}
          className="flex flex-col items-center"
        >
          <Page
            pageNumber={currentPage}
            scale={scale}
            rotate={rotation}
            width={containerWidth > 0 ? Math.min(containerWidth - 48, 1000) * scale : undefined}
            className="shadow-2xl rounded-sm transition-transform duration-200 ease-out"
            renderTextLayer={true}
            renderAnnotationLayer={true}
          />
        </Document>
      </div>
    </div>
  );
}
