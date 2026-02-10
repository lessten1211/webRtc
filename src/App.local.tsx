import React, { useEffect, useRef, useState } from 'react';
import { useWebGLBeauty } from './useWebGLBeauty';

function AppLocal() {
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useWebGLBeauty(videoElement);
  const rawVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 },
          },
        });

        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;
        video.style.display = 'none';
        video.srcObject = stream;

        await video.play();
        setVideoElement(video);

        if (rawVideoRef.current) {
          rawVideoRef.current.srcObject = stream;
        }

        console.log('摄像头初始化成功');
      } catch (err) {
        console.error('摄像头访问失败:', err);
        setError('无法访问摄像头，请检查权限设置');
      }
    };

    initCamera();

    return () => {
      if (videoElement?.srcObject) {
        const stream = videoElement.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <h1>WebGL 美颜效果演示（无需 API Key）</h1>
      
      {error && (
        <div style={{ 
          padding: '10px', 
          backgroundColor: '#fee', 
          color: '#c00', 
          borderRadius: '4px',
          marginBottom: '20px' 
        }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div>
          <h2>美颜后（WebGL）</h2>
          <canvas
            ref={canvasRef}
            style={{
              border: '2px solid #4CAF50',
              backgroundColor: '#000',
              display: 'block',
            }}
          />
          <p style={{ color: '#666', fontSize: '14px', marginTop: '8px' }}>
            ✨ 高斯模糊 + 提亮
          </p>
        </div>

        <div>
          <h2>原始画面</h2>
          <video
            ref={rawVideoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: '640px',
              height: '480px',
              border: '2px solid #999',
              backgroundColor: '#000',
              display: 'block',
            }}
          />
          <p style={{ color: '#666', fontSize: '14px', marginTop: '8px' }}>
            📹 原始摄像头
          </p>
        </div>
      </div>

      <div style={{ marginTop: '30px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
        <h3>美颜效果说明</h3>
        <ul style={{ lineHeight: '1.8' }}>
          <li><strong>高斯模糊</strong>：使用 3x3 卷积核进行皮肤平滑</li>
          <li><strong>提亮</strong>：RGB 通道整体增加 0.2 并钳制到 [0,1]</li>
          <li><strong>GPU 加速</strong>：完全在 GPU 中运行，性能优异</li>
          <li><strong>实时渲染</strong>：使用 requestAnimationFrame 循环</li>
        </ul>
      </div>
    </div>
  );
}

export default AppLocal;
