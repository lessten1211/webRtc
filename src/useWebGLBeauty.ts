import { useEffect, useRef, useCallback } from 'react';

const vertexShaderSource = `
attribute vec2 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`;

const fragmentShaderSource = `
precision mediump float;
uniform sampler2D u_texture;
varying vec2 v_texCoord;
uniform vec2 u_resolution;

void main() {
  vec2 onePixel = vec2(1.0) / u_resolution;
  
  // 高斯模糊 3x3 kernel
  vec4 colorSum = 
    texture2D(u_texture, v_texCoord + onePixel * vec2(-1, -1)) * 1.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2( 0, -1)) * 2.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2( 1, -1)) * 1.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2(-1,  0)) * 2.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2( 0,  0)) * 4.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2( 1,  0)) * 2.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2(-1,  1)) * 1.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2( 0,  1)) * 2.0 +
    texture2D(u_texture, v_texCoord + onePixel * vec2( 1,  1)) * 1.0;
  
  vec4 color = colorSum / 16.0;
  
  // 整体提亮
  color.rgb += 0.2;
  
  // clamp 到 0~1
  color.rgb = clamp(color.rgb, 0.0, 1.0);
  
  gl_FragColor = color;
}
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vertexShader: WebGLShader,
  fragmentShader: WebGLShader
): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  
  return program;
}

export function useWebGLBeauty(videoElement: HTMLVideoElement | null) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const textureRef = useRef<WebGLTexture | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const resolutionLocationRef = useRef<WebGLUniformLocation | null>(null);

  const initWebGL = useCallback(() => {
    if (!canvasRef.current) return false;

    const gl = canvasRef.current.getContext('webgl');
    if (!gl) {
      console.error('WebGL not supported');
      return false;
    }

    glRef.current = gl;

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);

    if (!vertexShader || !fragmentShader) {
      console.error('Failed to create shaders');
      return false;
    }

    const program = createProgram(gl, vertexShader, fragmentShader);
    if (!program) {
      console.error('Failed to create program');
      return false;
    }

    programRef.current = program;

    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const texCoordLocation = gl.getAttribLocation(program, 'a_texCoord');
    resolutionLocationRef.current = gl.getUniformLocation(program, 'u_resolution');

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const texCoordBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]),
      gl.STATIC_DRAW
    );

    const texture = gl.createTexture();
    if (!texture) {
      console.error('Failed to create texture');
      return false;
    }
    textureRef.current = texture;

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
    gl.enableVertexAttribArray(texCoordLocation);
    gl.vertexAttribPointer(texCoordLocation, 2, gl.FLOAT, false, 0, 0);

    return true;
  }, []);

  const render = useCallback(() => {
    const gl = glRef.current;
    const canvas = canvasRef.current;
    const texture = textureRef.current;
    const program = programRef.current;

    if (!gl || !canvas || !texture || !program || !videoElement) {
      return;
    }

    if (videoElement.readyState < videoElement.HAVE_CURRENT_DATA) {
      animationFrameRef.current = requestAnimationFrame(render);
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const displayWidth = videoElement.videoWidth;
    const displayHeight = videoElement.videoHeight;

    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
      canvas.style.width = displayWidth + 'px';
      canvas.style.height = displayHeight + 'px';
    }

    gl.viewport(0, 0, canvas.width, canvas.height);

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoElement);

    gl.useProgram(program);
    
    if (resolutionLocationRef.current) {
      gl.uniform2f(resolutionLocationRef.current, canvas.width, canvas.height);
    }

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    animationFrameRef.current = requestAnimationFrame(render);
  }, [videoElement]);

  const startRendering = useCallback(() => {
    if (!videoElement) return;

    const handleMetadata = () => {
      if (initWebGL()) {
        render();
      }
    };

    if (videoElement.readyState >= videoElement.HAVE_METADATA) {
      handleMetadata();
    } else {
      videoElement.addEventListener('loadedmetadata', handleMetadata, { once: true });
    }

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [videoElement, initWebGL, render]);

  useEffect(() => {
    return startRendering();
  }, [startRendering]);

  return canvasRef;
}
