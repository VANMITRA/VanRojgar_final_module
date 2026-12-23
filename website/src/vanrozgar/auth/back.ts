/* Where to send someone once they have logged in: the page they were on when we asked.
   Kept in sessionStorage, so it is gone when the tab closes and never leaves this browser. */
const KEY='vr-login-back';

/* Pages nobody should land back on. */
const SKIP=/^#\/(login|signup|admin\/login)(\/|$)/;

export function rememberBack(hash:string=location.hash){
  try{if(!SKIP.test(hash||'#/'))sessionStorage.setItem(KEY,hash||'#/')}catch{}
}

/** The remembered page, used once. '#/' when there is none. */
export function takeBack():string{
  try{const r=sessionStorage.getItem(KEY);sessionStorage.removeItem(KEY);return r&&!SKIP.test(r)?r:'#/'}catch{return '#/'}
}

/** Send someone to log in, remembering where they were. */
export function goLogin(back:string=location.hash){
  rememberBack(back);
  location.hash='#/login';
}
