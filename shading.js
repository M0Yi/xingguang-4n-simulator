import * as T from 'three';

// Contact shading: paired samples across the depth buffer cancel the slope of a flat face.
export function contactPass(renderer,camera){
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
 const target=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:depth,colorSpace:T.SRGBColorSpace});
 const tri=new T.BufferGeometry();
 tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const material=new T.ShaderMaterial({
  uniforms:{
   picture:{value:target.texture},depths:{value:depth},
   dims:{value:new T.Vector2()},zoom:{value:1},
   near:{value:camera.near},far:{value:camera.far}
  },
  depthWrite:false,depthTest:false,transparent:false,
  vertexShader:`varying vec2 coord;
  void main(){coord=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D picture,depths;
  uniform vec2 dims;
  uniform float zoom,near,far;
  varying vec2 coord;
  float readZ(vec2 p){
    return near*far/(far-texture2D(depths,p).r*(far-near));
  }
  float influence(vec2 off,float z,float dist,float bias){
    float d=z-readZ(coord+off);
    return d*inversesqrt(d*d+dist*dist)*(1.-smoothstep(bias,2.*bias,abs(d)));
  }
  void main(){
    vec4 col=texture2D(picture,coord);
    float z=readZ(coord);
    if(z<far*.99){
     vec2 dir=vec2(.9584,.2854);
     float accu=0.;
     float pixel=z/zoom;
     for(int i=0;i<14;i++){
       float u=(float(i)+.5)/14.;
       float mm=max(1.25*pixel,.24+u*u*6.4);
       vec2 offset=dir*mm/(dims*pixel);
       float b=influence(offset,z,mm,5.+mm)+influence(-offset,z,mm,5.+mm);
       accu+=max(0.,b-.09);
       dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
     }
     col.rgb*=exp(-1.44*accu/14.);
    }
    gl_FragColor=vec4(col.rgb/max(.0001,col.a),col.a);
    #include <colorspace_fragment>
    gl_FragColor.rgb*=col.a;
  }`
 });
 const quad=new T.Mesh(tri,material);quad.frustumCulled=false;
 const passScene=new T.Scene();passScene.add(quad);
 const passCam=new T.Camera();
 let good=renderer.capabilities.maxSamples>=4;
 return function draw(scene){
  const s=renderer.getDrawingBufferSize(material.uniforms.dims.value);
  if(!good){renderer.render(scene,camera);return}
  target.setSize(s.x,s.y);
  material.uniforms.zoom.value=s.y*camera.projectionMatrix.elements[5]/2;
  renderer.setRenderTarget(target);
  renderer.render(scene,camera);
  renderer.setRenderTarget(null);
  renderer.render(passScene,passCam);
 };
}
