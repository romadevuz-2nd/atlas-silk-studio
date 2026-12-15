import * as T from 'three'

// Coordinates are in cloth space. All meshes share the same fold function
// and texture coordinates, including while the viewing angle changes.
const vertexShader = `
uniform float edge, pitch, halfWidth, unfold, reach, cycle, tip;
attribute float strand;
varying vec2 cloth;
varying float side, height, fibre, slope;
const float pi=3.14159265;
float drape(vec2 q){
  float a=q.x*1.54+.73*sin(q.y*.96)+q.y*.44;
  return unfold*(.37*sin(a)+.15*sin(a*2.24+.8)+.15*cos(q.y*1.82+q.x));
}
void main(){
  float x,y,z=0.;
  side=uv.y*2.-1.;
  fibre=0.;
  #ifdef SHEET
    x=mix(-7.,max(-7.,min(7.,edge-6.*pitch)),uv.x);
    y=(2.*uv.y-1.)*halfWidth;
    side=0.;
  #endif
  #ifdef WARP
    x=mix(clamp(edge-7.*pitch,-7.,7.),7.,uv.x);
    float loose=smoothstep(edge,edge+1.2,x);
    y=(strand+side*mix(.49,.24,loose))*pitch;
    z=pitch*.27*cos(pi*strand)*cos(pi*(min(x,edge+pitch)-.48*pitch*pow(smoothstep(edge-5.*pitch,edge,x),3.))/pitch);
    z+=loose*.1*sin(strand*31.);
    fibre=strand;
  #endif
  #ifdef WEFT
    float row=floor((edge+.0001)/pitch)-strand;
    float leading=1.-step(.5,strand);
    float direction=1.-2.*mod(row,2.);
    float endPoint=mix(halfWidth,tip,leading);
    float travel=mix(-halfWidth,endPoint,uv.x);
    y=travel*direction;
    float gap=pow(max(0.,1.-(strand+cycle)/6.),3.)*pitch*.48;
    float tail=leading*smoothstep(reach-.24,reach,travel);
    x=row*pitch+gap+side*pitch*(.45+.13*leading)+tail*tail*.62;
    z=-pitch*.31*direction*cos(pi*y/pitch)+.24*tail;
    fibre=row;
  #endif
  cloth=vec2(x,y);
  height=z/pitch;
  float h=drape(cloth);
  slope=(drape(cloth+vec2(.01,.004))-h)*100.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,h+z,1.);
}`
const fragmentShader = `
uniform sampler2D pattern;
uniform float edge,pitch,unfold,portrait,appear;
varying vec2 cloth;
varying float side, height, fibre, slope;
void main(){
  if(abs(cloth.x)>7.) discard;
  vec2 st=mix(cloth,vec2(cloth.y,-cloth.x),portrait)/5.55+.5;
  vec3 dye=texture2D(pattern,st).rgb;
  float light=.91-.39*slope+.38*pow(max(0.,1.-abs(slope+.38)),6.);
  float silk=.965+.035*sin(st.y*1880.);
  vec3 col=dye*light*silk;
  #ifdef SHEET
    float grain=cos(cloth.x*6.283/pitch)*cos(cloth.y*6.283/pitch);
    col*=1.+.12*grain*(1.-unfold);
  #else
    float top=sqrt(max(0.,1.-side*side));
    float shine=pow(max(0.,1.-abs(side+.28)),6.);
    float spec=.38+.38*sin(cloth.x*2.+cloth.y*2.5+fibre*.22);
    float loose=smoothstep(edge-.15,edge+.7,cloth.x);
    #ifdef WARP
      vec3 yarn=mix(vec3(.94,.73,.52),vec3(.93,.83,.72),.5+.5*cos(fibre*13.));
      if(mod(fibre,5.)<1.) yarn=vec3(.84,.12,.2);
      col=mix(col,yarn,loose);
    #endif
    #ifdef WEFT
      col=mix(col,vec3(1.,.69,.26),smoothstep(edge-3.*pitch,edge,cloth.x));
    #endif
    col*= (.28+.73*top)*clamp(.9+height*.5,.52,1.15);
    col+=vec3(1.,.91,.76)*shine*(.18+spec*.75);
    col*=.93+.07*sin(side*48.+fibre);
  #endif
  gl_FragColor=vec4(col,appear);
}`

export function loom(texture, mobile, portrait) {
  const group = new T.Group()
  const rows = mobile ? 50 : 82
  const halfWidth = portrait ? 3.1 : 4.15
  const pitch = 2*halfWidth / rows
  const uniforms = {
    pitch:{value:pitch},halfWidth:{value:halfWidth},pattern:{value:texture},
    edge:{value:0},cycle:{value:0},reach:{value:0},tip:{value:0},
    unfold:{value:0},portrait:{value:Number(portrait)},appear:{value:1}
  }
  function build(kind,base,count=0){
    let geo=base
    if(count){
      geo=new T.InstancedBufferGeometry()
      geo.index=base.index
      geo.attributes=base.attributes
      geo.instanceCount=count
      const ids=Float32Array.from({length:count},(_,i)=>kind==='WARP'?i-rows/2:i)
      geo.setAttribute('strand',new T.InstancedBufferAttribute(ids,1))
    }
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({
      transparent:true,defines:{[kind]:1},uniforms,vertexShader,fragmentShader,side:T.DoubleSide
    }))
    mesh.frustumCulled=false
    group.add(mesh)
    return mesh
  }
  build('SHEET',new T.PlaneGeometry(1,1,140,76))
  const warp=build('WARP',new T.PlaneGeometry(1,1,mobile?250:440),rows+1)
  const weft=build('WEFT',new T.PlaneGeometry(1,1,rows*9),8)
  group.pitch=pitch
  group.update=(position,fold,opacity)=>{
    uniforms.appear.value=opacity
    const n=position/pitch
    const cycle=n-Math.floor(n)
    uniforms.edge.value=Math.floor(n)*pitch
    uniforms.unfold.value=fold
    uniforms.cycle.value=cycle
    uniforms.reach.value=halfWidth*(2*cycle-1)
    uniforms.tip.value=uniforms.reach.value+.18
    warp.visible=weft.visible=position<7+7*pitch
  }
  return group
}
