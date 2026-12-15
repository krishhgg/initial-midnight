import atlas from '../render/bakes/names.png'
import names from '../render/bakes/names.json'
const image=new Image()
image.src=atlas

export function mapName(name:string){
  const i=names.indexOf(name)
  if(i<0)return '<small>'+name+'</small>'
  return `<small class="map-name" aria-label="${name}" style="width:${name.length+.064}em;mask-position:0 ${i*100/(names.length-1)}%"></small>`
}
export function roamName(c:CanvasRenderingContext2D,name:string,x:number,y:number){
  const prefix='FREE ROAM    /    '
  const i=names.indexOf(name)
  if(i<0||!image.complete||!image.naturalWidth){
    c.fillText(prefix+name,x,y)
    return
  }
  c.fillText(prefix,x,y)
  c.drawImage(image,0,i*56,384,56,x+c.measureText(prefix).width,y-8,384/3.5,16)
}
