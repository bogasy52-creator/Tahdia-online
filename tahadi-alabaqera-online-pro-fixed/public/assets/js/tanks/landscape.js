// In portrait the game surface rotates clockwise. Use its local coordinates
// everywhere, including previews, floating sticks and canvas picking.
export const turned=()=>typeof innerHeight==='number' && innerHeight>innerWidth;
export const touchX=e=>turned()?e.clientY:e.clientX;
export const touchY=e=>turned()?innerWidth-e.clientX:e.clientY;
export function bounds(el){
 const r=el.getBoundingClientRect();
 return turned()?{left:r.top,top:innerWidth-r.left-r.width,width:r.height,height:r.width}:r;
}

