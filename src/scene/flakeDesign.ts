// Each arm is a cut crystal with alternating branches and open V-shaped gaps.
export const armShapes=[
 '128,128 122,107 105,99 98,82 109,86 121,96 120,78 102,67 96,53 107,56 121,65 122,44 108,35 104,23 115,28 124,34 128,9 133,34 143,27 152,23 148,36 135,44 136,65 151,56 161,53 155,67 137,78 136,97 148,86 159,82 152,99 135,108',
 '128,128 121,107 100,88 96,75 109,80 121,94 121,70 104,54 100,40 112,45 122,57 128,13 134,57 146,45 157,40 153,54 136,70 135,94 148,80 160,75 155,88 135,107',
 '128,128 121,102 105,91 103,76 115,83 121,90 120,64 100,48 96,34 111,41 122,53 128,7 134,53 146,41 160,34 156,48 136,64 135,90 143,83 154,76 151,91 135,102',
];
export const fissure='M128 125 126 103 129 83 126 64 130 43 128 17 M127 103 105 86 M128 82 151 60 M127 62 105 42 M128 102 151 89';
export const armAngles=[0,60,120,180,240,300];

// 3 columns (shape variants) x 3 rows (crisp midground, atmospheric soft, foreground bokeh).
export function createFlakeAtlas(){
  const sharp=document.createElement('canvas');sharp.width=768;sharp.height=256;
  const sctx=sharp.getContext('2d')!;
  armShapes.forEach((shape,index)=>{
    const points=shape.split(' ').map(s=>s.split(',').map(Number));
    const gradient=sctx.createRadialGradient(128,129,4,128,129,115);
    gradient.addColorStop(0,'#ffab3e');gradient.addColorStop(.22,'#6b150a');gradient.addColorStop(.67,'#ad3510');gradient.addColorStop(1,'#ff9c40');
    sctx.save();
    sctx.translate(256*index+128,128);
    sctx.scale(.88,.88);
    sctx.translate(-128,-128);
    for(const angle of armAngles){
      sctx.save();sctx.translate(128,128);sctx.rotate(angle*Math.PI/180);sctx.translate(-128,-128);
      sctx.beginPath();points.forEach(([x,y],i)=>i?sctx.lineTo(x,y):sctx.moveTo(x,y));sctx.closePath();
      sctx.fillStyle=gradient;sctx.fill();sctx.lineWidth=3.6;sctx.strokeStyle='#ff9f4e';sctx.stroke();
      sctx.lineWidth=2.2;sctx.strokeStyle='#ffeac4';sctx.stroke(new Path2D(fissure));
      sctx.restore();
    }
    sctx.restore();
  });

  const atlas=document.createElement('canvas');atlas.width=768;atlas.height=768;
  const ctx=atlas.getContext('2d')!;
  ctx.drawImage(sharp,0,0);
  // Row 1: distant atmospheric softness
  ctx.save();ctx.filter='blur(2.4px)';ctx.drawImage(sharp,0,256);ctx.restore();
  // Row 2: foreground soft-focus bokeh
  ctx.save();ctx.filter='blur(6.5px)';ctx.drawImage(sharp,0,512);ctx.restore();
  return atlas;
}
