/* A craft photo and the rectangle of it to keep, written in the photo's own pixels.
   The frame shows only that rectangle, so hands, tables and people can be cropped out.
   Give `w` and `h` as the photo's real size and `cw`/`ch` in the same shape as the frame,
   or the picture will be squeezed. */
export type Crop={src:string,alt:string,w:number,h:number,x:number,y:number,cw:number,ch:number};

export const cropStyle=(p:Crop)=>({
  width:`${p.w/p.cw*100}%`,height:`${p.h/p.ch*100}%`,
  left:`${-p.x/p.cw*100}%`,top:`${-p.y/p.ch*100}%`,
});

/* The frame must be position:relative and overflow:hidden; the stylesheet decides its size. */
export const CraftShot=({p,className}:{p:Crop,className?:string})=>
  <div className={className} aria-hidden={p.alt?undefined:true}>
    <img src={p.src} alt={p.alt} style={cropStyle(p)} loading="lazy" decoding="async"/></div>;

/* The photos used beside the selling pages. A handwoven carpet: no hands, no people. */
export const CARPET:Crop={src:'/products/handwoven-carpet-1.webp',
  alt:'A handwoven carpet with a medallion pattern',w:1280,h:964,x:640,y:60,cw:600,ch:450};

/* Dhokra brass figures, cropped to the figures themselves. */
export const BRASS:Crop={src:'/products/dhokra-brass-statue-1.webp',
  alt:'Dhokra brass figures',w:960,h:1280,x:60,y:380,cw:660,ch:495};
