<script setup lang="ts">
import {watch,ref, onMounted, onBeforeUnmount} from 'vue'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import file from './Fan.glb?url'

const canvas=ref<HTMLCanvasElement>()
const angles=[[-32,15],[0,0],[-90,0],[180,0]]
const names=['透视','正面','侧面','背面']
const thumbs=ref<string[]>([]), active=ref(0), spin=ref(false), tilt=ref(0), bg=ref(0), full=ref(false)
const message=ref('正在加载模型…')
const icons={
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 shrink:'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 spin:'M9 8c-4 .5-7 2-7 4.5S6.5 17 12 17s10-2 10-4.5S19 8.5 15 8m-3 6 3 3-3 3M12 4v6',
 pause:'M9 5v14m6-14v14',
 mouse:'M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7zm0 4v4'
}
let camera:T.PerspectiveCamera, control:OrbitControls, head:T.Object3D|undefined, baseRotation=0, distance=1
let cleanup=()=>{}
function stop(){spin.value=false;active.value=-1}
function view(i:number){
 if(!control)return
 spin.value=false;active.value=i
 const [az,el]=angles[i]
 control.target.set(0,0,0)
 camera.position.setFromSphericalCoords(distance,T.MathUtils.degToRad(90-el),T.MathUtils.degToRad(az))
 control.update()
}
let dirty=true
watch(tilt, value=>{
 if(head)head.rotation.x=baseRotation-T.MathUtils.degToRad(value)
 dirty=true
})

function reset(){tilt.value=0;view(0)}
function zoom(f:number){
 if(!control)return
 camera.position.sub(control.target).multiplyScalar(f).add(control.target);control.update()
}
async function fullscreen(){
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
}
onMounted(async()=>{
 try{
 const renderer=new T.WebGLRenderer({canvas:canvas.value,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 const scene=new T.Scene()
 camera=new T.PerspectiveCamera(32,1,.005,10)
 control=new OrbitControls(camera,renderer.domElement)
 control.autoRotateSpeed=1.5
 control.minDistance=.062;control.maxDistance=1.25
 control.addEventListener('start',stop)
 const generator=new T.PMREMGenerator(renderer), room=new RoomEnvironment()
 const env=generator.fromScene(room,.035)
 scene.environment=env.texture;scene.environmentIntensity=.6
 room.dispose();generator.dispose()
 for(const [x,y,z,p] of [[-3,5,4,1.6],[4,3,-4,2.1],[2,1,3,.45]]){
  const light=new T.DirectionalLight(0xffffff,p);light.position.set(x,y,z);scene.add(light)
 }
 const model=(await new GLTFLoader().loadAsync(file)).scene
 model.traverse(o=>{
  if(o.name.startsWith('机头'))head=o
  if(o instanceof T.Mesh && o.name.startsWith('黑色镜面')){
   o.material.envMapIntensity=.12
   o.material.roughness=.26
  }
 })
 baseRotation=head?.rotation.x??0
 const box=new T.Box3().setFromObject(model)
 model.position.sub(box.getCenter(new T.Vector3()));scene.add(model)
 renderer.setSize(160,160,false);distance=.354
 for(let i=0;i<4;i++){view(i);renderer.render(scene,camera);thumbs.value.push(renderer.domElement.toDataURL())}
 const tex=document.createElement('canvas');tex.width=tex.height=256
 const ctx=tex.getContext('2d')!,grad=ctx.createRadialGradient(128,128,0,128,128,128)
 grad.addColorStop(0,'#201b2180');grad.addColorStop(.56,'#201b2140');grad.addColorStop(1,'#201b2100')
 ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
 const shadow=new T.Mesh(new T.PlaneGeometry(.253,.137),new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.076;scene.add(shadow)
 function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  const old=distance
  distance=Math.max(.463,.365/camera.aspect, .465*750/h)
  camera.position.sub(control.target).multiplyScalar(distance/old).add(control.target)
  dirty=true
  full.value=!!document.fullscreenElement
 }
 resize();view(0);message.value=''
 window.addEventListener('resize',resize)
 document.addEventListener('fullscreenchange',resize)
 let prev=performance.now()
 const invalidate=()=>{dirty=true}
 control.addEventListener('change',invalidate)
 window.addEventListener('resize',invalidate)

 renderer.setAnimationLoop(now=>{
  control.autoRotate=spin.value
  if(spin.value){active.value=-1;control.update(Math.min(.06,(now-prev)/1000))}
  prev=now
  shadow.visible=camera.position.y>-.07
  if(dirty){renderer.render(scene,camera);dirty=false}
 })
 cleanup=()=>{window.removeEventListener('resize',resize);window.removeEventListener('resize',invalidate);document.removeEventListener('fullscreenchange',resize);renderer.setAnimationLoop(null);control.dispose();env.dispose();renderer.dispose()}
 }catch(e){console.error(e);message.value='加载失败，请检查浏览器是否启用了 WebGL 2 后刷新。'}
})
onBeforeUnmount(()=>cleanup())
</script>
<template>
<main :class="'bg'+bg">
<svg width="0" height="0" style="position:absolute"><defs><path v-for="(d,id) in icons" :id="id" :key="id" :d="d"/></defs></svg>
<canvas ref="canvas" aria-label="可旋转的桌面风扇三维模型"></canvas>
<header>
<div class="logo"><svg viewBox="0 0 24 24"><path v-for="r in [0,120,240]" :key="r" :transform="'rotate('+r+' 12 12)'" d="M12 9C9 4 14 0 18 3C21 6 16 10 14 11Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/></svg></div>
<h1>桌面风扇</h1><span class="sub">3D 查看器</span>
<a :href="file" download="Fan.glb" aria-label="下载 GLB"><svg viewBox="0 0 24 24"><use href="#download"/></svg><span>下载 GLB</span></a>
<button class="square" @click="fullscreen" :title="full?'退出全屏':'全屏'"><svg viewBox="0 0 24 24"><use :href="full?'#shrink':'#expand'"/></svg></button>
</header>
<p v-if="message" role="status">{{message}}</p>
<template v-else>
<nav><button v-for="(url,i) in thumbs" :key="i" :class="{chosen:active===i}" @click="view(i)"><img :src="url" alt="">{{names[i]}}</button></nav>
<aside class="panel">
<button title="放大" @click="zoom(.8)"><svg viewBox="0 0 24 24"><use href="#plus"/></svg></button>
<button title="缩小" @click="zoom(1.25)"><svg viewBox="0 0 24 24"><use href="#minus"/></svg></button>
<button title="恢复初始视角" @click="reset"><svg viewBox="0 0 24 24"><use href="#reset"/></svg></button>
</aside>
<footer>
<section class="panel">
<button class="auto" :class="{on:spin}" @click="spin=!spin"><svg viewBox="0 0 24 24"><use :href="spin?'#pause':'#spin'"/></svg>{{spin?'停止旋转':'自动旋转'}}</button>
<label>俯仰<input aria-label="机头俯仰角度" type="range" min="-15" max="15" v-model.number="tilt"><output>{{tilt}}°</output></label>
<div class="swatches"><button v-for="(c,i) in ['#eeeef1','#c3cfdd','#30323a']" :key="c" :style="{background:c}" :title="['浅色背景','蓝灰背景','深色背景'][i]" :class="{selected:bg===i}" @click="bg=i"></button></div>
</section>
<div class="hint"><svg viewBox="0 0 24 24"><use href="#mouse"/></svg>拖动旋转 <b>·</b> 滚轮缩放 <b>·</b> 右键平移</div>
</footer>
</template>
</main>
</template>
