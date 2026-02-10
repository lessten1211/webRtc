import React, { useEffect, useRef, useState } from 'react';
import { useAgora } from './useAgora';
import { useWebGLBeauty } from './useWebGLBeauty';

function RemoteVideo({ uid, videoTrack }: { uid: string; videoTrack: any }) {
    const divRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (divRef.current && videoTrack) {
            videoTrack.play(divRef.current);
        }

        return () => {
            if (videoTrack) {
                videoTrack.stop();
            }
        };
    }, [videoTrack]);

    return (
        <div
            ref={divRef}
            style={{
                width: '640px',
                height: '480px',
                backgroundColor: '#000',
                border: '2px solid #666',
            }}
        />
    );
}

function App() {
    const { localVideoTrack, remoteUsers, error } = useAgora();
    const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
    const canvasRef = useWebGLBeauty(videoElement);
    useEffect(() => {
        console.log('重新执行', canvasRef)
    }, [canvasRef]);
    useEffect(() => {
        if (!localVideoTrack) return;

        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;
        video.style.display = 'none';

        const mediaStream = new MediaStream([localVideoTrack.getMediaStreamTrack()]);
        video.srcObject = mediaStream;

        video.play().catch((error) => {
            console.error('Video play failed:', error);
        });

        setVideoElement(video);

        return () => {
            video.pause();
            video.srcObject = null;
            setVideoElement(null);
        };
    }, [localVideoTrack]);

    return (
        <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
            <h1>WebRTC Beauty Demo</h1>

            {error && (
                <div style={{
                    padding: '15px',
                    backgroundColor: '#fff3cd',
                    border: '1px solid #ffc107',
                    borderRadius: '4px',
                    marginBottom: '20px',
                    color: '#856404'
                }}>
                    <strong>⚠️ 连接错误：</strong> {error}
                    <div style={{ marginTop: '10px', fontSize: '14px' }}>
                        <strong>解决方案：</strong>
                        <ol style={{ marginTop: '5px', paddingLeft: '20px' }}>
                            <li>访问 <a href="https://console.agora.io/" target="_blank" rel="noopener noreferrer">Agora 控制台</a></li>
                            <li>进入您的项目设置</li>
                            <li>在「鉴权机制」中选择「仅 APP ID（测试模式）」</li>
                            <li>或在控制台生成临时 Token 并填入 useAgora.ts 中</li>
                        </ol>
                    </div>
                </div>
            )}

            <div style={{ marginBottom: '20px' }}>
                <h2>本地视频（美颜）</h2>
                <canvas
                    ref={canvasRef}
                    style={{
                        border: '2px solid #333',
                        backgroundColor: '#000',
                        display: 'block',
                    }}
                />
            </div>

            <div>
                <h2>远端视频</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    {remoteUsers.size === 0 && !error && (
                        <p style={{ color: '#666' }}>等待远端用户加入...</p>
                    )}
                    {Array.from(remoteUsers.entries()).map(([uid, user]) =>
                        user.video ? (
                            <RemoteVideo key={uid} uid={uid} videoTrack={user.video} />
                        ) : null
                    )}
                </div>
            </div>
        </div>
    );
}

export default App;
