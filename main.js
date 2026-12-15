import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const $ = selector => document.querySelector(selector)
const stage = $('.stage')
const intro = $('.intro')
const steps = [...document.querySelectorAll('.steps a')]
const menu = $('#menu')
const links = $('#links')
const dialog = $('dialog')
let selected

function toggle(open) {
  links.hidden = !open
  menu.setAttribute('aria-expanded', String(open))
}
document.addEventListener('click', e => toggle(menu.contains(e.target) && links.hidden))
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !links.hidden) {
    toggle(false)
    menu.focus({preventScroll:true})
  }
})
$('header').addEventListener('focusout', e => {
  if (!e.currentTarget.contains(e.relatedTarget)) toggle(false)
})
$('.next').onclick = () => {
  const index = steps.findIndex(a => a.hasAttribute('aria-current'))
  ;(steps[index + 1] || $('.cta')).click()
}
for (const button of document.querySelectorAll('article button')) {
  button.onclick = () => {
    selected = button
    const image = button.querySelector('img')
    $('dialog img').src = image.src
    $('dialog img').alt = image.alt
    $('#design').textContent = button.nextElementSibling.textContent
    dialog.showModal()
  }
}
$('dialog button').onclick = () => dialog.close()
const detail = $('.detail')
const zoomButton = $('.detail button')
zoomButton.onclick = e => {
  const zoomed = zoomButton.getAttribute('aria-pressed') === 'true'
  const x = e.detail ? e.offsetX : detail.clientWidth/2
  const y = e.detail ? e.offsetY : detail.clientHeight/2
  zoomButton.setAttribute('aria-pressed', String(!zoomed))
  detail.scrollTo(x*2-detail.clientWidth/2, y*2-detail.clientHeight/2)
}
dialog.onclose = () => {
  zoomButton.setAttribute('aria-pressed','false')
  selected.focus({preventScroll:true})
}

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ignoreMobileResize:true})
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let dispose
async function setup() {
  dispose?.()
  document.body.classList.remove('static')
  function fallback() {
    dispose?.()
    document.body.classList.add('static')
    if (location.hash && !scrollY) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }
  const canvas = $('canvas')
  if (reduced.matches || !canvas.getContext('webgl2',{alpha:true,antialias:true})) return fallback()
  try {
    const { createScene } = await import('./scene.js')
    const scene = await createScene(canvas)
    const state = { progress: 0 }
    function paint() {
      const p = state.progress
      const active = p < .285 ? 0 : p < .76 ? 1 : 2
      steps.forEach((a,i) => i === active ? a.setAttribute('aria-current','step') : a.removeAttribute('aria-current'))
      const clamp = gsap.utils.clamp(0,1)
      const light = clamp((p-.79)*5.5)
      stage.classList.toggle('light', light > .68)
      stage.style.setProperty('--light',light)
      stage.style.setProperty('--shade',(.6+.4*clamp((p-.12)*6))*(1-light))
      stage.style.setProperty('--intro',clamp(1-p*5))
      stage.style.setProperty('--rise', Math.min(p,.25)*innerHeight*1.25+'px')
      intro.inert = p >= .20
      scene.render(p)
    }
    const animation = gsap.to(state, {
      progress: 1, ease:'none', onUpdate:paint,
      scrollTrigger:{trigger:'#jarayon',start:'top top',end:'bottom bottom',scrub:true,onRefresh:paint}
    })
    const resize = new ResizeObserver(paint)
    resize.observe(stage)
    canvas.addEventListener('webglcontextlost',fallback)
    dispose = () => {
      dispose = null
      canvas.removeEventListener('webglcontextlost',fallback)
      animation.scrollTrigger.kill()
      animation.kill()
      resize.disconnect()
      scene.dispose()
      stage.removeAttribute('style')
      stage.classList.remove('light')
      intro.inert = false
    }
    ScrollTrigger.refresh()
    paint()
  } catch (error) {
    console.warn('3D sahnani yuklab bo‘lmadi',error)
    fallback()
  }
}
reduced.addEventListener('change',setup)
setup()
