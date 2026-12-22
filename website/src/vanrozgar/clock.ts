/* One clock for the whole site.
   The development panel can move it forward so the 48-hour cancel window and the
   7-day return window can be tested without waiting. In production the skew is
   always 0, because nothing outside the dev panel ever writes it. */
const KEY='vr-clock-skew';
export const skewMs=()=>{try{return Number(localStorage.getItem(KEY))||0}catch{return 0}};
export const setSkewMs=(ms:number)=>{try{localStorage.setItem(KEY,String(ms))}catch{}};
export const nowMs=()=>Date.now()+skewMs();
export const nowIso=()=>new Date(nowMs()).toISOString();
export const plusIso=(ms:number)=>new Date(nowMs()+ms).toISOString();
export const H=3600e3,DAY=24*H;
