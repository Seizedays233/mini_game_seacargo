'use strict'
// 同一组路径供浏览器和小游戏使用。片中有半椭圆相接的镜头筒，使用缩放圆弧时不应打断当前路径。
function ovalPath(c,x,y,rx,ry,angle,start,end,reverse=false){
 if(c.ellipse){c.ellipse(x,y,rx,ry,angle,start,end,reverse);return}
 c.save()
 c.translate(x,y)
 if(angle)c.rotate(angle)
 c.scale(rx,ry)
 c.arc(0,0,1,start,end,reverse)
 c.restore()
}
function rounded(c,x,y,w,h,r){
 if(c.roundRect){c.roundRect(x,y,w,h,r);return}
 if(w<0){x+=w;w=-w}
 if(h<0){y+=h;h=-h}
 r=Math.min(r,w/2,h/2)
 const right=x+w,bottom=y+h
 c.moveTo(x+r,y)
 c.lineTo(right-r,y);c.quadraticCurveTo(right,y,right,y+r)
 c.lineTo(right,bottom-r);c.quadraticCurveTo(right,bottom,right-r,bottom)
 c.lineTo(x+r,bottom);c.quadraticCurveTo(x,bottom,x,bottom-r)
 c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y)
 c.closePath()
}
module.exports={ovalPath,rounded}
