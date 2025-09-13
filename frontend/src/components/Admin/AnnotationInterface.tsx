import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../Common/Toast';
import Header from '../Common/Header';
import Navbar from '../Common/Navbar';
import '../../styles/AnnotationInterface.css';

interface Annotation {
  id: string;
  type: 'rectangle' | 'circle' | 'arrow' | 'freehand' | 'text';
  startX: number;
  startY: number;
  endX?: number;
  endY?: number;
  points?: { x: number; y: number }[];
  text?: string;
  color: string;
  strokeWidth: number;
}

interface SubmissionData {
  _id: string;
  patientInfo: {
    name: string;
    age: number;
    gender: string;
  };
  images: Array<{
    filename: string;
    originalName: string;
  }>;
  annotations?: Annotation[];
}

const AnnotationInterface: React.FC = () => {
  const { submissionId } = useParams<{ submissionId: string }>();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(window.location.search);
  const initialImageIndex = parseInt(searchParams.get('imageIndex') || '0', 10);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [submission, setSubmission] = useState<SubmissionData | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(initialImageIndex);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [currentTool, setCurrentTool] = useState<'rectangle' | 'circle' | 'arrow' | 'freehand' | 'text'>('rectangle');
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [annotationNotes, setAnnotationNotes] = useState('');
  const [selectedColor, setSelectedColor] = useState('#ff0000');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    fetchSubmissionData();
  }, [submissionId]);

  useEffect(() => {
    if (imageLoaded && submission) {
      drawCanvas();
    }
  }, [annotations, currentImageIndex, imageLoaded, submission, scale, offset]);

  const fetchSubmissionData = async () => {
    try {
      const token = localStorage.getItem('token');
      console.log('Token exists:', !!token);
      console.log('Fetching submission ID:', submissionId);
      
      const response = await fetch(`http://localhost:5000/api/admin/submissions/${submissionId}/annotate`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);
      
      if (data.success) {
        setSubmission(data.submission);
        // Load existing annotations if any
        if (data.submission.annotations && data.submission.annotations.length > 0) {
          setAnnotations(data.submission.annotations);
        }
        setAnnotationNotes(data.submission.notes || '');
      } else {
        throw new Error(data.message || 'Failed to fetch submission');
      }
    } catch (error: any) {
      console.error('Error fetching submission:', error);
      if (error.response?.status === 401) {
        logout();
        navigate('/login');
        return;
      }
      showToast({
        type: 'warning',
        title: 'Warning',
        message: 'Failed to load submission data. Using mock data for demonstration.'
      });
      // Use mock data for demonstration
      setSubmission({
        _id: submissionId || 'mock1',
        patientInfo: { name: 'John Doe', age: 35, gender: 'Male' },
        images: [
          { filename: 'teeth-1757694414269-818808537.jpg', originalName: 'front_teeth.jpg' },
          { filename: 'teeth-1757694761959-449321979.jpg', originalName: 'side_view.jpg' }
        ]
      });
    }
  };

  const drawCanvas = () => {
    console.log('drawCanvas called');
    const canvas = canvasRef.current;
    if (!canvas || !submission) {
      console.log('Canvas or submission not available:', { canvas: !!canvas, submission: !!submission });
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.log('Canvas context not available');
      return;
    }

    console.log('Canvas dimensions:', canvas.width, 'x', canvas.height);
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw a test rectangle to verify canvas is working
    ctx.strokeStyle = 'red';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 100, 50);
    ctx.fillStyle = 'blue';
    ctx.fillText('Canvas Test', 15, 30);
    console.log('Test rectangle drawn');

    // Draw image
    const img = new Image();
    // Remove crossOrigin to avoid CORS issues with local images
    // img.crossOrigin = 'anonymous';
    console.log('Creating new image element');
    
    img.onload = () => {
      console.log('Image loaded successfully:', img.src);
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const imgAspect = img.width / img.height;
      const canvasAspect = canvasWidth / canvasHeight;

      let drawWidth, drawHeight, drawX, drawY;

      if (imgAspect > canvasAspect) {
        drawWidth = canvasWidth * scale;
        drawHeight = (canvasWidth / imgAspect) * scale;
        drawX = offset.x;
        drawY = (canvasHeight - drawHeight) / 2 + offset.y;
      } else {
        drawWidth = (canvasHeight * imgAspect) * scale;
        drawHeight = canvasHeight * scale;
        drawX = (canvasWidth - drawWidth) / 2 + offset.x;
        drawY = offset.y;
      }

      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
      setImageLoaded(true);
      
      // Draw annotations on top of the image
      annotations.forEach(annotation => {
        ctx.strokeStyle = annotation.color;
        ctx.lineWidth = annotation.strokeWidth;
        ctx.fillStyle = annotation.color;
        
        switch (annotation.type) {
          case 'rectangle':
            if (annotation.endX !== undefined && annotation.endY !== undefined) {
              ctx.rect(annotation.startX, annotation.startY,
                      annotation.endX - annotation.startX,
                      annotation.endY - annotation.startY);
              ctx.stroke();
            }
            break;

          case 'circle':
            if (annotation.endX !== undefined && annotation.endY !== undefined) {
              const radius = Math.sqrt(
                Math.pow(annotation.endX - annotation.startX, 2) +
                Math.pow(annotation.endY - annotation.startY, 2)
              );
              ctx.beginPath();
              ctx.arc(annotation.startX, annotation.startY, radius, 0, 2 * Math.PI);
              ctx.stroke();
            }
            break;

          case 'arrow':
            if (annotation.endX !== undefined && annotation.endY !== undefined) {
              ctx.beginPath();
              drawArrow(ctx, annotation.startX, annotation.startY, annotation.endX, annotation.endY);
            }
            break;
            
          case 'freehand':
            if (annotation.points && annotation.points.length > 1) {
              ctx.beginPath();
              ctx.moveTo(annotation.points[0].x, annotation.points[0].y);
              annotation.points.forEach(point => {
                ctx.lineTo(point.x, point.y);
              });
              ctx.stroke();
            }
            break;
            
          case 'text':
            if (annotation.text) {
              ctx.font = '16px Arial';
              ctx.fillText(annotation.text, annotation.startX, annotation.startY);
            }
            break;
        }
      });
    };
    
    img.onerror = (error) => {
      console.error('Failed to load image:', img.src, error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load image. Please check if the image exists.'
      });
      setImageLoaded(false);
    };
    
    if (submission.images[currentImageIndex]) {
      const imageUrl = `http://localhost:5000/uploads/${submission.images[currentImageIndex].filename}`;
      console.log('Loading image:', imageUrl);
      console.log('Current image index:', currentImageIndex);
      console.log('Available images:', submission.images);
      img.src = imageUrl;
    } else {
      console.error('No image found at index:', currentImageIndex);
      console.log('Submission data:', submission);
    }
  };

  const drawArrow = (ctx: CanvasRenderingContext2D, fromX: number, fromY: number, toX: number, toY: number) => {
    const headLength = 15;
    const angle = Math.atan2(toY - fromY, toX - fromX);

    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6), toY - headLength * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6), toY - headLength * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  };

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    console.log('Mouse down event triggered');
    const coords = getCanvasCoordinates(e);
    console.log('Canvas coordinates:', coords);
    console.log('Current tool:', currentTool);
    setIsDrawing(true);
    setStartPoint(coords);
    
    if (currentTool === 'freehand') {
      setCurrentPath([coords]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !startPoint) return;
    console.log('Mouse move event triggered, isDrawing:', isDrawing);

    const coords = getCanvasCoordinates(e);
    
    if (currentTool === 'freehand') {
      setCurrentPath(prev => [...prev, coords]);
      
      // Draw current path
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx && currentPath.length > 0) {
          drawCanvas(); // Redraw everything
          ctx.strokeStyle = selectedColor;
          ctx.lineWidth = strokeWidth;
          ctx.beginPath();
          ctx.moveTo(currentPath[0].x, currentPath[0].y);
          [...currentPath, coords].forEach(point => {
            ctx.lineTo(point.x, point.y);
          });
          ctx.stroke();
        }
      }
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    console.log('Mouse up event triggered, isDrawing:', isDrawing);
    if (!isDrawing || !startPoint) return;

    const coords = getCanvasCoordinates(e);
    console.log('Creating annotation with coords:', { start: startPoint, end: coords });
    const newAnnotation: Annotation = {
      id: Date.now().toString(),
      type: currentTool,
      startX: startPoint.x,
      startY: startPoint.y,
      endX: coords.x,
      endY: coords.y,
      color: selectedColor,
      strokeWidth: strokeWidth
    };

    if (currentTool === 'freehand') {
      newAnnotation.points = [...currentPath, coords];
    }

    if (currentTool === 'text') {
      const text = prompt('Enter text:');
      if (text) {
        newAnnotation.text = text;
        setAnnotations(prev => [...prev, newAnnotation]);
        console.log('Text annotation added:', newAnnotation);
      }
    } else {
      setAnnotations(prev => [...prev, newAnnotation]);
      console.log('Annotation added:', newAnnotation);
    }

    setIsDrawing(false);
    setStartPoint(null);
    setCurrentPath([]);
  };

  const clearAnnotations = () => {
    setAnnotations([]);
  };

  const undoLastAnnotation = () => {
    setAnnotations(prev => prev.slice(0, -1));
  };

  const saveAnnotations = async () => {
    try {
      if (!canvasRef.current || annotations.length === 0) {
        showToast({
          type: 'warning',
          title: 'Warning',
          message: 'No annotations to save'
        });
        return;
      }

      // Get the canvas data as base64
      const canvas = canvasRef.current;
      const annotatedImageData = canvas.toDataURL('image/png');

      const response = await fetch(`http://localhost:5000/api/admin/submissions/${submissionId}/annotate`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          annotations: annotations,
          annotatedImageData: annotatedImageData,
          aiInsights: annotationNotes,
          treatmentRecommendations: annotationNotes
        })
      });

      const data = await response.json();
      
      if (data.success) {
        showToast({
          type: 'success',
          title: 'Success',
          message: 'Annotations saved successfully'
        });
      } else {
        throw new Error(data.message || 'Failed to save annotations');
      }
    } catch (error: any) {
      console.error('Error saving annotations:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to save annotations: ' + error.message
      });
    }
  };

  const zoomIn = () => setScale(prev => Math.min(prev * 1.2, 3));
  const zoomOut = () => setScale(prev => Math.max(prev / 1.2, 0.5));
  const resetZoom = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  if (!submission) {
    return (
      <div className="annotation-interface">
        <Header />
        <Navbar />
        <div className="container">
          <div className="loading">Loading submission data...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="annotation-interface">
      <Header />
      <Navbar />
      
      <div className="container">
        <div className="annotation-header">
          <div className="breadcrumb">
            <Link to="/admin/dashboard">Dashboard</Link>
            <span>/</span>
            <Link to={`/admin/submissions/${submissionId}`}>Submission Detail</Link>
            <span>/</span>
            <span>Annotation</span>
          </div>
          
          <div className="patient-info">
            <h2>Annotating: {submission.patientInfo.name}</h2>
            <p>Age: {submission.patientInfo.age} • Gender: {submission.patientInfo.gender}</p>
          </div>
        </div>

        <div className="annotation-workspace">
          <div className="canvas-section">
            <div className="canvas-toolbar">
              <div className="tool-group">
                <button 
                  className={`tool-btn ${currentTool === 'rectangle' ? 'active' : ''}`}
                  onClick={() => setCurrentTool('rectangle')}
                  title="Rectangle"
                >
                  ⬜
                </button>
                <button 
                  className={`tool-btn ${currentTool === 'circle' ? 'active' : ''}`}
                  onClick={() => setCurrentTool('circle')}
                  title="Circle"
                >
                  ⭕
                </button>
                <button 
                  className={`tool-btn ${currentTool === 'arrow' ? 'active' : ''}`}
                  onClick={() => setCurrentTool('arrow')}
                  title="Arrow"
                >
                  ➡️
                </button>
                <button 
                  className={`tool-btn ${currentTool === 'freehand' ? 'active' : ''}`}
                  onClick={() => setCurrentTool('freehand')}
                  title="Freehand"
                >
                  ✏️
                </button>
                <button 
                  className={`tool-btn ${currentTool === 'text' ? 'active' : ''}`}
                  onClick={() => setCurrentTool('text')}
                  title="Text"
                >
                  📝
                </button>
              </div>
              
              <div className="tool-group">
                <input 
                  type="color" 
                  value={selectedColor} 
                  onChange={(e) => setSelectedColor(e.target.value)}
                  title="Color"
                />
                <input 
                  type="range" 
                  min="1" 
                  max="10" 
                  value={strokeWidth} 
                  onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  title="Stroke Width"
                />
              </div>
              
              <div className="tool-group">
                <button onClick={zoomIn} title="Zoom In">🔍+</button>
                <button onClick={zoomOut} title="Zoom Out">🔍-</button>
                <button onClick={resetZoom} title="Reset Zoom">🔄</button>
              </div>
              
              <div className="tool-group">
                <button onClick={undoLastAnnotation} title="Undo">↶</button>
                <button onClick={clearAnnotations} title="Clear All">🗑️</button>
              </div>
            </div>
            
            <div className="canvas-container">
              <canvas
                ref={canvasRef}
                width={800}
                height={600}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                className="annotation-canvas"
              />
            </div>
            
            {submission.images.length > 1 && (
              <div className="image-navigation">
                <button 
                  onClick={() => setCurrentImageIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentImageIndex === 0}
                >
                  ← Previous
                </button>
                <span>
                  Image {currentImageIndex + 1} of {submission.images.length}: {submission.images[currentImageIndex].originalName}
                </span>
                <button 
                  onClick={() => setCurrentImageIndex(prev => Math.min(submission.images.length - 1, prev + 1))}
                  disabled={currentImageIndex === submission.images.length - 1}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
          
          <div className="notes-section">
            <h3>Annotation Notes</h3>
            <textarea
              value={annotationNotes}
              onChange={(e) => setAnnotationNotes(e.target.value)}
              placeholder="Add your professional notes, observations, and diagnostic comments here..."
              rows={15}
            />
            
            <div className="annotation-actions">
              <button onClick={saveAnnotations} className="btn btn-primary">
                💾 Save Annotations
              </button>
              <Link 
                to={`/admin/submissions/${submissionId}`}
                className="btn btn-secondary"
              >
                📋 Back to Details
              </Link>
            </div>
            
            <div className="annotation-stats">
              <p><strong>Annotations:</strong> {annotations.length}</p>
              <p><strong>Current Tool:</strong> {currentTool}</p>
              <p><strong>Zoom:</strong> {Math.round(scale * 100)}%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnotationInterface;