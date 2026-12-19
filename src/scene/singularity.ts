import * as T from 'three';

// Periodic noise with mipmaps. Reuse one field for plasma, axial streams and sparks.
export function turbulence() {
  const n = 256, data = new Uint8Array(n*n*4);
  let seed = 731;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  for (let i=0; i<n*n; i++) {
    data[i*4+1] = random()*255;
    data[i*4+2] = random()>.985 ? random()*255 : 0;
    data[i*4+3] = 255;
  }
  for(let side=4;side<=n;side*=2) {
    const sample=(x:number,y:number)=>data[4*((y%side)*n+x%side)+1];
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      const u=x*side/n, v=y*side/n, a=Math.floor(u), b=Math.floor(v);
      const f=T.MathUtils.smoothstep(u-a,0,1), g=T.MathUtils.smoothstep(v-b,0,1);
      const p=T.MathUtils.lerp(sample(a,b),sample(a+1,b),f);
      const q=T.MathUtils.lerp(sample(a,b+1),sample(a+1,b+1),f);
      data[4*(y*n+x)]+=T.MathUtils.lerp(p,q,g)*.37*Math.pow(4/side,.62);
    }
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// A camera-facing aperture at the true chamber depth. Continue projecting rays
// through its throat once the eye crosses the mounting plane.
export const lensVertex = `
uniform float radius;
varying vec2 field;
varying vec2 ray;
void main() {
  vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
  float scale=length(modelViewMatrix[0].xyz);
  center.z=min(center.z,-.045);
  vec2 extent=vec2(1./projectionMatrix[0].x,1./projectionMatrix[1].y);
  float projected=radius*scale/(-center.z);
  field=uv*2.-1.;
  center.xy+=field*radius*scale;
  ray=field*projected/length(extent);
  gl_Position=projectionMatrix*center;
}`;

export const lensFragment = `
uniform sampler2D cloud;
uniform float time, pull, travel, opening, pulse;
varying vec2 field;
varying vec2 ray;
const float tau=6.2831853;
float band(float x,float k){return 1./(1.+x*x*k*k);}
vec3 fire(float x) {
  return vec3(1.-exp(-x*2.9),1.-exp(-x*.93),1.-exp(-x*.32))*min(1.1,x*3.+.45);
}
// Cylindrical ray intersections in the throat. Perspective compresses each
// successive flange into the vanishing point. The two walls move at different depths.
vec3 conduit(vec2 p){
  float z=travel*13.;
  float r=length(p);
  p+=vec2(sin(z*.92+3.*r),cos(z*.76+2.*r))*.078*sin(travel*3.14159)*(1.-.65*r);
  r=max(.002,length(p));
  float farField=smoothstep(.018,.25,r);
  float depth=.84/(r+.026);
  float a=atan(p.y,p.x+.000001)/tau;
  float flow=z+depth;
  float twist=a+.026*depth+.043*sin(flow*.9)+.033*z;
  // Use explicit gradients across the polar seam.
  vec2 uv=vec2(twist*3.,flow*.085-time*.028);
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=round(dx.x);dy.x-=round(dy.x);
  vec3 gas=textureGrad(cloud,uv,dx,dy).rgb;
  vec2 filament=vec2(uv.x*3.+gas.r*.27,uv.y*.62);
  float grain=textureGrad(cloud,filament,dx*2.,dy*2.).r;
  float stream=pow(max(0.,grain*1.37),5.)*(.24+gas.r);
  float sector=fract(12.*twist+.5)-.5;
  float rib=fract(flow*.67+.5)-.5;
  float gap=smoothstep(.38,.42,abs(sector));
  float steel=band(rib,13.)*(1.-gap);
  float stripe=band(rib+.068,145.)*(1.-gap);
  float guide=band(abs(sector)-.445,110.);
  float sparks=textureGrad(cloud,vec2(2.*a-depth*.014,flow*.023),dx*.45,dy*.45).b;
  float signal=(stripe*(.25+gas.r)+guide*.43+steel*.12)*farField;
  float blaze=(stream*.52+gas.r*.086+sparks*2.7)*(1.-steel*.84);
  vec3 titanium=vec3(.31,.37,.41)*steel*(.26+grain);
  vec3 color=fire(blaze+.81*signal)+titanium;
  color*=.26+.74*smoothstep(.014,.36,r);
  color+=vec3(.74,.40,.15)*band(r,12.)*.19;
  return color+vec3(.024,.029,.036);
}
void main() {
  float r=length(field);
  if(r>1.) discard;
  float horizon=.302+pull*.135;
  float edge=r-horizon;
  float aa=max(.002,fwidth(r));
  float inside=1.-smoothstep(-aa,aa,edge);
  vec3 col=vec3(.015,.013,.018);
  if(travel>0.) {
    float bore=smoothstep(.002,.115,travel);
    col+=conduit(ray)*bore*inside;
  }
  if(edge>-.11) {
    vec2 p=mat2(.967,-.255,.255,.967)*field;
    float a=atan(p.y,p.x+.000001)/tau;
    float d=max(.005,r);
    // Inverse radius deflection bends the far side of the inclined disk
    // into a secondary image above and below the photon ring.
    vec2 bent=p*(1.-(.76+.23*pull)*horizon*horizon/(d*d));
    float height=bent.y-.048*sin(8.*bent.x+time*.67);
    float disk=length(vec2(bent.x,height*3.85));
    float orbit=a*2.+.155/(abs(edge)+.13)-time*.12-pull*.8;
    float clouds=texture2D(cloud,vec2(orbit,disk*.78+time*.05)).r;
    float thread=texture2D(cloud,vec2(orbit*2.,4.*disk+.17*clouds)).r;
    float streak=band(height,26.)*(.62+clouds)*1.22;
    float plasma=pow(max(.0,clouds+.68*thread),3.)*1.75;
    float rim=band(edge-.008,88.)*1.65+band(edge,14.)*.51;
    float arc=band(edge-.046,160.)*(.25+thread);
    float energy=(rim+arc+.85*streak+plasma*band(edge,6.)+.53*plasma*band(height,7.))*(1.-inside);
    energy+=band(edge,43.)*.48;
    col+=fire(energy*pulse*(1.-p.x*.51)*(.77-.30*pull));
    col+=vec3(.56,.16,.025)*band(edge,5.5)*(.26+clouds);
  }
  float alpha=1.-smoothstep(.68,1.,r);
  float exitR=length(ray)-opening;
  col+=vec3(.99,.56,.21)*(band(exitR,245.)+.25*band(exitR,34.))*smoothstep(.0,.06,opening);
  gl_FragColor=vec4(col,alpha);
}`;
