import * as T from 'three'
import { fibres } from './fibres.js'
import { loom } from './loom.js'

const smooth=(p,a,b)=>T.MathUtils.smoothstep(p,a,b)
const mix=T.MathUtils.lerp
function release(group){
  group.traverse(obj=>{
    obj.geometry?.dispose()
    obj.material?.dispose()
  })
}

export async function createScene(canvas) {
  const texture = await new T.TextureLoader().loadAsync('/ikat.webp')
  // Mirror the tile at its boundaries so even individual dye streaks meet.
  texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38,1,.1,80)
  const macro = new T.OrthographicCamera(-1,1,.5,-.5,.01,8)
  macro.position.z=3
  let w,h,portrait,mobile,thread,cloth

  function resize(){
    w=canvas.clientWidth
    h=canvas.clientHeight
    const aspect=w/h
    mobile=w<=700
    portrait=aspect<=.9
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:1.75))
    renderer.setSize(w,h,false)
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    macro.left=-aspect/2
    macro.right=aspect/2
    if(thread){
      release(scene)
      scene.clear()
    }
    thread=fibres(mobile)
    cloth=loom(texture,mobile,portrait)
    scene.add(thread,cloth)
    const u=thread.material.uniforms
    u.aspect.value=aspect
    u.pixel.value=1/canvas.height
    u.portrait.value=Number(portrait)
  }

  function render(p){
    if(w!==canvas.clientWidth || h!==canvas.clientHeight) resize()
    const zoom=smooth(p,0,.32)
    const swap=smooth(p,.225,.34)
    const far=smooth(p,.645,.975)
    thread.visible=swap<1
    cloth.visible=swap>0
    const u=thread.material.uniforms
    u.zoom.value=zoom
    u.fade.value=1-swap
    macro.zoom=1+zoom*3.6
    macro.updateProjectionMatrix()
    renderer.autoClear=true
    if(cloth.visible){
      thread.visible=false
      // Slow the pass through the centre so the shuttle stays in view longer.
      const phase=(p-.51)/.24
      const edge=cloth.pitch*.5 + 3.3*phase + 4.7*phase**3
      cloth.update(edge,far,swap)
      cloth.rotation.order='ZXY'
      cloth.rotation.x=mix(.76,.08,far)
      cloth.rotation.y=mix(-.25,.04,far)
      cloth.rotation.z=(portrait?-Math.PI/2:0)+mix(.19,-.055,far)
      const follow=mix(edge*.49,0,far)
      cloth.position.set(-follow,0,0).applyEuler(cloth.rotation)
      const close=portrait?Math.min(8,4.4/camera.aspect):Math.min(5.1,8/camera.aspect)
      const distance=portrait?Math.max(18,6.7/camera.aspect):Math.max(11.8,14.6/camera.aspect)
      camera.position.z=mix(close*(.38+.62*swap),distance,far)/.68865
      renderer.render(scene,camera)
      renderer.autoClear=false
      renderer.clearDepth()
    }
    if(swap<1){
      thread.visible=true
      cloth.visible=false
      renderer.render(scene,macro)
    }
  }
  return {render,dispose(){release(scene);texture.dispose();renderer.dispose()}}
}
