import * as T from 'three'

// Each instance is a narrow filament with its own radius, twist and phase.
export function fibres(mobile) {
  const geometry = new T.InstancedBufferGeometry()
  const segments = mobile ? 150 : 240
  const count = mobile ? 122 : 246
  const strip = new T.PlaneGeometry(1,1,1,segments)
  geometry.index = strip.index
  geometry.attributes = strip.attributes
  geometry.instanceCount = count * 3
  const seed = []
  let value = 317
  const random = () => (value = value * 16807 % 2147483647) / 2147483647
  for (let i=0; i<3; i++) {
    for (let j=0; j<count; j++) seed.push(i,random()*6.283,Math.sqrt(random())*(j<.93*count?1:1.64),random())
  }
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4))
  const material = new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:true,
    uniforms:{aspect:{value:1},portrait:{value:0},fade:{value:1},zoom:{value:0},pixel:{value:.001}},
    vertexShader:`
      attribute vec4 seed;
      uniform float aspect,portrait,zoom,pixel;
      varying vec3 tint;
      varying float side,alpha;
      const float pi=3.14159265;
      vec3 line(float t,float k) {
        float x=.75+.127*sin(6.1*t-1.38)-.18*t;
        if(k==1.) x=.83+.136*sin(6.9*t+1.46)-.07*t;
        if(k==2.) x=.94-.41*t+.083*sin(7.7*t+.24);
        if(k>0.) x-=.19*(1.-smoothstep(.0,.32,t));
        if(k==1.) x-=.18*smoothstep(.68,1.,t);
        float z=.14*sin(t*7.+k*2.1+.65);
        if(portrait>.5){
          float y=.689+.108*sin(5.1*t+k*2.)-.116*(t-.5);
          return vec3((t-.5)*aspect,.5-y,z);
        }
        return vec3((x-.5)*aspect,.5-t,z);
      }
      void main(){
        float k=seed.x, t=uv.y*1.6-.3;
        float r=seed.z;
        vec3 center=line(t,k);
        vec3 tangent=normalize(line(t+.001,k)-line(t-.001,k));
        vec3 normal=normalize(vec3(-tangent.y,tangent.x,0.));
        float angle=seed.y+8.*t+1.4*sin(t*6.+k)+.33*sin(t*12.+seed.y);
        float width=(.046+.031*sin(t*8.+k*1.8+.35))*(k==0.?1.18:.9);
        width*=mix(1.,.59,portrait);
        float loosen=smoothstep(.85,1.7,r);
        float u=r*cos(angle), v=r*sin(angle);
        float drift=sin(seed.y*2.+t*15.+seed.w)*(.003+loosen*.036);
        vec3 coord=center+normal*(width*u+drift)+vec3(0.,0.,width*v);
        coord.xy-=mix(vec2(.225*aspect,0.),vec2(0.,-.20),portrait)*zoom;
        side=2.*uv.x-1.;
        coord+=normal*side*(.00048+.0011*seed.w+pixel*.46)*(1.-.62*loosen);
        float facing=clamp(.55+.46*v-.28*u,0.,1.);
        float band=pow(.5+.5*cos(15.*t+2.3*k+.9*u+seed.w*.38),5.);
        float sheen=pow(max(0.,v*.83-u*.51),5.);
        float gloss=(.12+.88*band)*(.55+sheen)*(.45+seed.w);
        vec3 color=vec3(.94,.038,.135);
        vec3 shine=vec3(1.,.37,.36);
        if(k==1.) {color=vec3(1.,.83,.63);shine=vec3(1.,.99,.95);}
        if(k==2.) {color=vec3(.66,.34,.13);shine=vec3(1.,.78,.45);}
        tint=color*(.19+facing*(.38+.47*seed.w)+band*.23)+shine*gloss*.73;
        alpha=(1.-.58*loosen)*(.74+.26*seed.w);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(coord,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float side,alpha;
      uniform float fade;
      void main(){
        float s=1.-side*side;
        gl_FragColor=vec4(tint*(.55+.47*s),alpha*fade*smoothstep(0.,.46,s));
      }`
  })
  const mesh = new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=5
  return mesh
}
