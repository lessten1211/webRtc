import { useEffect, useRef, useState } from 'react';
import AgoraRTC, {
  IAgoraRTCClient,
  ICameraVideoTrack,
  IRemoteVideoTrack,
  IRemoteAudioTrack,
} from 'agora-rtc-sdk-ng';

// ⚠️ 请确认您的 Agora 项目配置：
// 1. 去 Agora 控制台 https://console.agora.io/ 
// 2. 选择您的项目 -> 配置
// 3. 如果是测试：关闭「启用主要证书」，使用 TOKEN = null
// 4. 如果需要鉴权：在控制台生成临时 Token（100+字符的长字符串）

const APP_ID = '1ab2717872be44bd9d472c6d38ab7e4a';
const CHANNEL = 'test-channel';
const TOKEN = '007eJxTYOAo4g66HbeT12/9LfUA62c3Mn5Ic5XLrTivarJ3Kre6lq4Cg2FikpG5obmFuVFSqolJUopliom5UbJZirFFYpJ5qklix+OuzIZARoZZgb6MjAwQCOLzMJSkFpfoJmck5uWl5jAwAAB57SAl'; // 测试模式设为 null，或填入完整的 Token（不是 Certificate）

export function useAgora() {
  const [localVideoTrack, setLocalVideoTrack] = useState<ICameraVideoTrack | null>(null);
  const [remoteUsers, setRemoteUsers] = useState<Map<string, { video?: IRemoteVideoTrack; audio?: IRemoteAudioTrack }>>(new Map());
  const [error, setError] = useState<string | null>(null);
  
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const joinedRef = useRef(false);
  const publishedRef = useRef(false);

  useEffect(() => {
    const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
    clientRef.current = client;

    client.on('user-published', async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
        console.log('Subscribed to user:', user.uid, mediaType);

        if (mediaType === 'video') {
          setRemoteUsers((prev) => {
            const newMap = new Map(prev);
            const userData = newMap.get(user.uid as string) || {};
            userData.video = user.videoTrack;
            newMap.set(user.uid as string, userData);
            return newMap;
          });
        }

        if (mediaType === 'audio') {
          setRemoteUsers((prev) => {
            const newMap = new Map(prev);
            const userData = newMap.get(user.uid as string) || {};
            userData.audio = user.audioTrack;
            newMap.set(user.uid as string, userData);
            return newMap;
          });
          user.audioTrack?.play();
        }
      } catch (error) {
        console.error('Subscribe failed:', error);
      }
    });

    client.on('user-unpublished', (user, mediaType) => {
      console.log('User unpublished:', user.uid, mediaType);
      
      if (mediaType === 'video') {
        setRemoteUsers((prev) => {
          const newMap = new Map(prev);
          const userData = newMap.get(user.uid as string);
          if (userData) {
            delete userData.video;
            if (!userData.audio) {
              newMap.delete(user.uid as string);
            } else {
              newMap.set(user.uid as string, userData);
            }
          }
          return newMap;
        });
      }
    });

    client.on('user-left', (user) => {
      console.log('User left:', user.uid);
      setRemoteUsers((prev) => {
        const newMap = new Map(prev);
        newMap.delete(user.uid as string);
        return newMap;
      });
    });

    const init = async () => {
      if (joinedRef.current) {
        console.log('Already joined, skipping');
        return;
      }

      try {
        await client.join(APP_ID, CHANNEL, TOKEN, null);
        joinedRef.current = true;
        console.log('Joined channel successfully');

        const videoTrack = await AgoraRTC.createCameraVideoTrack({
          encoderConfig: {
            width: 640,
            height: 480,
            frameRate: 30,
            bitrateMin: 600,
            bitrateMax: 1000,
          },
        });

        setLocalVideoTrack(videoTrack);

        if (!publishedRef.current) {
          await client.publish([videoTrack]);
          publishedRef.current = true;
          console.log('Published local video track');
        }
      } catch (error) {
        console.error('Agora initialization failed:', error);
        joinedRef.current = false;
        
        // 设置友好的错误提示
        if (error instanceof Error && error.message.includes('CAN_NOT_GET_GATEWAY_SERVER')) {
          setError('您的 Agora 项目需要 Token。请去控制台关闭鉴权或生成临时 Token。');
        } else if (error instanceof Error && error.message.includes('INVALID_PARAMS')) {
          setError('APP_ID 无效，请检查配置。');
        } else {
          setError('连接失败：' + (error instanceof Error ? error.message : '未知错误'));
        }
      }
    };

    init();

    return () => {
      const cleanup = async () => {
        try {
          if (localVideoTrack) {
            localVideoTrack.stop();
            localVideoTrack.close();
          }

          if (joinedRef.current && clientRef.current) {
            await clientRef.current.leave();
            console.log('Left channel');
          }
        } catch (error) {
          console.error('Cleanup error:', error);
        } finally {
          joinedRef.current = false;
          publishedRef.current = false;
        }
      };

      cleanup();
    };
  }, []);

  return { localVideoTrack, remoteUsers, error };
}
