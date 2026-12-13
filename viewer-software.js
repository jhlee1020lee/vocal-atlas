import { Color, Matrix3, Matrix4 } from './vendor/three.module.min.js';

// On devices without WebGL, project the same anatomical meshes with a small
// z-buffer rasterizer. Rotating or selecting a structure still works offline.
export function createSoftwareRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const clip = new Matrix4(), normalMatrix = new Matrix3(), base = new Color();
  const cache = new WeakMap();
  let pixels, depth;

  function paint(part, camera, opacity) {
    const geometry = part.geometry;
    const pos = geometry.attributes.position, normal = geometry.attributes.normal;
    const idx = geometry.index?.array;
    const count = pos.count;
    let v = cache.get(geometry);
    if (!v) { v = new Float32Array(count * 4); cache.set(geometry, v); }
    clip.multiplyMatrices(camera.matrixWorldInverse, part.matrixWorld);
    normalMatrix.getNormalMatrix(clip);
    clip.premultiply(camera.projectionMatrix);
    const m = clip.elements, n = normalMatrix.elements;
    const w = pixels.width, h = pixels.height;
    for (let i = 0; i < count; i++) {
      const k = i * 4;
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      v[k] = (m[0] * x + m[4] * y + m[8] * z + m[12] + 1) * w * .5;
      v[k+1] = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13])) * h * .5;
      v[k+2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      const lx = n[0]*nx + n[3]*ny + n[6]*nz;
      const ly = n[1]*nx + n[4]*ny + n[7]*nz;
      const lz = n[2]*nx + n[5]*ny + n[8]*nz;
      const length = Math.hypot(lx, ly, lz) || 1;
      v[k+3] = .46 + .56*Math.max(0,(-.48*lx + .62*ly + .62*lz)/length) + .13*Math.max(0,(.86*lx + .1*ly + .32*lz)/length);
    }
    base.copy(part.material.color).convertLinearToSRGB();
    const red = 255*base.r, green = 255*base.g, blue = 255*base.b;
    const touch=part.userData.touch,mask=touch&&geometry.attributes.touchMask.array;
    const target = pixels.data;
    const triangleCount = idx ? idx.length : count;
    for (let j = 0; j < triangleCount; j += 3) {
      const a = (idx ? idx[j] : j) * 4, b = (idx ? idx[j+1] : j+1)*4, c = (idx ? idx[j+2] : j+2)*4;
      const x0=v[a], y0=v[a+1], x1=v[b], y1=v[b+1], x2=v[c], y2=v[c+1];
      const denominator = (y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
      if (Math.abs(denominator) < .02) continue;
      const xStart = Math.max(0, Math.floor(Math.min(x0,x1,x2))), xEnd = Math.min(w-1, Math.ceil(Math.max(x0,x1,x2)));
      const yStart = Math.max(0, Math.floor(Math.min(y0,y1,y2))), yEnd = Math.min(h-1, Math.ceil(Math.max(y0,y1,y2)));
      const inv = 1/denominator;
      const dax=(y1-y2)*inv, dbx=(y2-y0)*inv, day=(x2-x1)*inv, dby=(x0-x2)*inv;
      for (let py=yStart; py<=yEnd; py++) {
        let wa = (xStart+.5-x2)*dax+(py+.5-y2)*day;
        let wb = (xStart+.5-x2)*dbx+(py+.5-y2)*dby;
        for (let px=xStart; px<=xEnd; px++, wa+=dax, wb+=dbx) {
          const wc=1-wa-wb;
          if (wa<0 || wb<0 || wc<0) continue;
          const i = py*w+px, z=wa*v[a+2]+wb*v[b+2]+wc*v[c+2];
          if (z>=depth[i]) continue;
          depth[i]=z;
          const shade=wa*v[a+3]+wb*v[b+3]+wc*v[c+3], k=i*4;
          const alpha = target[k+3] ? opacity : 1;
          if(mask){
            const hand=touch.reach*(wa*mask[a/2]+wb*mask[b/2]+wc*mask[c/2]);
            const cap=touch.reach*(wa*mask[a/2+1]+wb*mask[b/2+1]+wc*mask[c/2+1]);
            const skin=1-hand-cap;
            target[k]=(red*skin+255*(.76*hand+touch.r*cap))*shade;
            target[k+1]=(green*skin+255*(.77*hand+touch.g*cap))*shade;
            target[k+2]=(blue*skin+255*(hand+touch.b*cap))*shade;
            target[k+3]=255;
            continue;
          }
          target[k]=red*shade*alpha+target[k]*(1-alpha);
          target[k+1]=green*shade*alpha+target[k+1]*(1-alpha);
          target[k+2]=blue*shade*alpha+target[k+2]*(1-alpha);
          target[k+3]=255;
        }
      }
    }
  }
  return {
    setSize(width, height) {
      const resolution = Math.min(1.3, 720/height, 900/width);
      canvas.width = Math.max(2, Math.round(width*resolution)); canvas.height = Math.max(2, Math.round(height*resolution));
      pixels = ctx.createImageData(canvas.width,canvas.height);
      depth = new Float32Array(canvas.width*canvas.height);
    },
    render(parts, overlay, camera) {
      if (!pixels) return;
      pixels.data.fill(0); depth.fill(Infinity);
      camera.updateMatrixWorld();
      for (const part of parts) if (part.visible) paint(part,camera,1);
      if (overlay.length) {
        depth.fill(Infinity);
        for (const part of overlay) {
          if (part.userData.separateDepth) depth.fill(Infinity);
          paint(part,camera,part.material.opacity);
        }
      }
      ctx.putImageData(pixels,0,0);
    }
  };
}
