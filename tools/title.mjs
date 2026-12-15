// Park the game's cars on the actual road and expose the opening photograph
// through the in-game lens. This uses no external images.
import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
const size=Number(process.env.WIDTH??2816)
const height=Math.round(size*9/16)
const samples=Number(process.env.SAMPLES??72)
const root=process.env.NAME??'title'
const options=process.env.LOOKS?JSON.parse(process.env.LOOKS):[
  {s:55.35,frame:[-7.55,.315,.789,-.355,1.43],turn:.803,d:.83,focal:3,lights:1,roll:-1.671,
    stop:6,bias:-1,ev:.856,others:[[1,2.508,-2.17,.262,-.135]]},
]
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
await server.listen()
const chrome=await chromium.launch({headless:true,channel:'chromium'})
const page=await chrome.newPage({viewport:{width:size,height},deviceScaleFactor:1})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,330))}})
await mkdir('artifacts',{recursive:true})
try{
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>{
      if(fn.name!=='run')return raf(fn)
      window.advance=fn
      return 0
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(()=>window.advance&&window.dev||document.querySelector('[data-error]'),null,{timeout:45000})
  if(errors.length)throw Error(errors[0])
  for(const [i,shot] of options.entries()){
    const data=await page.evaluate(async({shot,samples,size,height})=>{
      const {roads}=await import('/src/sim/roads.ts')
      const {Vehicle}=await import('/src/sim/dynamics.ts')
      const {cars}=await import('/src/sim/cars.ts')
      const {Lens}=await import('/src/render/lens.ts')
      const {renderer:g,session,camera,drive:v}=window.dev
      const {road=0,s,sky=0,time=9.89,roll=-2,shift=0,stop=5,focal=3,ev=0,
        turn=.96,d=.941,frame,hero=0,lights=1,others=[[1,3.987,-1.74,.43,-.18]]}=shot
      if(shot.minutes!==undefined)session.forecast.start=shot.minutes
      window.sample(road,s,hero,sky,'chase',0,0,1,time,d)
      const place=(car,delta,offset,angle,steer=0)=>{
        const p=roads[road].at(s+delta,offset)
        const yaw=(shot.forward?0:Math.PI)+angle
        car.place(p)
        car.a=p.a+yaw
        car.pitch.x=Math.atan(p.slope*Math.cos(yaw)+p.bank*Math.sin(yaw))
        car.roll.x=Math.atan(p.bank*Math.cos(yaw)-p.slope*Math.sin(yaw))
        car.steer=steer
        car.wheelSteer[0]=car.wheelSteer[1]=steer
        return car
      }
      place(v,0,d,turn,shot.steer??-.28)
      const opponents=others.map(([idx,...params])=>place(new Vehicle(cars[idx]),...params))
      const [a,x,y,focus,h]=frame,point=roads[road].at(s)
      const p=(u,t,z)=>[point.x+z*Math.sin(point.a)+u*Math.cos(point.a),point.y+t+point.slope*z+point.bank*u,point.z-z*Math.cos(point.a)+u*Math.sin(point.a)]
      const eye=p(x,y,a),target=p(focus,h,0)
      const c=camera.camera
      const lens=new Lens()
      lens.busy=true
      lens.controls=[focal,stop,shot.bias??-2,ev,roll,shift,0,0]
      g.frame=0;g.valid=false;g.lastEye.setScalar(Infinity)
      const tile=document.createElement('canvas')
      tile.width=size;tile.height=height
      const ctx=tile.getContext('2d',{alpha:false})
      for(let k=0;k<samples;k++){
        c.position.set(...eye);c.lookAt(...target);c.clearViewOffset()
        lens.apply(c,v,0)
        g.render({player:v,paint:shot.paint??v.spec.paint,drivers:[],opponents,camera:c,trafficTime:time,
          garage:false,photo:true,time,dt:1/60,quality:2,scale:1,still:true,weather:session.forecast.current,lamps:lights,
          hood:false,cockpit:false,lens})
        if(k===samples-1)ctx.drawImage(g.canvas,0,0,size,height)
        if(k%6===4)await g.device.queue.onSubmittedWorkDone()
      }
      await g.device.queue.onSubmittedWorkDone()
      return tile.toDataURL('image/webp',.954)
    },{shot,samples,size,height})
    if(errors[0])throw Error(errors[0])
    const path=process.env.OUTPUT??('artifacts/'+root+'-'+i+'.webp')
    await writeFile(path,Buffer.from(data.split(',')[1],'base64'))
    console.log(path)
  }
}finally{await chrome.close();await server.close()}
