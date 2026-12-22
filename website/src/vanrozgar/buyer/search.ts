/* Text search that copes with Hindi, Hinglish and spelling mistakes.
   "tokri" and "baskit" both find baskets. No library: a small word list plus a
   simple edit-distance check is enough for a catalogue this size. */
import type {ShopProduct} from './types';

/* Hindi and Hinglish words buyers actually type, mapped to the English words in our data. */
const WORDS:Record<string,string[]>={
  tokri:['basket'],tokari:['basket'],topli:['basket'],jhola:['bag'],thaila:['bag'],bag:['bag'],
  chitra:['painting','art'],chitrakari:['painting'],painting:['painting'],
  murti:['statue','figure','showpiece'],moorti:['statue'],
  bartan:['utensil','thali','plate','pot'],thali:['thali','plate'],katora:['bowl'],
  chappal:['footwear','mojari','jutti'],jutti:['mojari','jutti'],mojri:['mojari'],
  saree:['saree','sari'],sari:['saree','sari'],dupatta:['stole','dupatta'],chunri:['stole'],
  kapda:['textile','cloth','fabric'],kapade:['textile'],
  gehna:['jewellery'],zevar:['jewellery'],jewelry:['jewellery'],kangan:['bangle'],
  chudi:['bangle'],chudiyan:['bangle'],bali:['earring'],jhumka:['earring'],haar:['necklace'],
  khilona:['toy','doll'],gudiya:['doll'],guriya:['doll'],
  achar:['pickle'],achaar:['pickle'],masala:['masala','spice'],chutney:['chutney'],
  mithai:['sweet'],diya:['lamp'],deepak:['lamp'],batti:['lamp'],
  lakdi:['wood','wooden'],bans:['bamboo'],baans:['bamboo'],pital:['brass'],chandi:['silver'],
  mitti:['clay','terracotta'],jute:['jute'],sutli:['jute'],
  ghar:['home','decor'],sajawat:['decor','showpiece'],rasoi:['kitchen'],
};

const norm=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\u0900-\u097F ]+/g,' ').replace(/\s+/g,' ').trim();

/* How many single-letter edits turn a into b. Stops early once it passes max. */
function near(a:string,b:string,max:number){
  if(Math.abs(a.length-b.length)>max)return false;
  const prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    let left=prev[0];prev[0]=i;let best=i;
    for(let j=1;j<=b.length;j++){
      const up=prev[j];
      prev[j]=Math.min(prev[j]+1,prev[j-1]+1,left+(a[i-1]===b[j-1]?0:1));
      left=up;best=Math.min(best,prev[j]);
    }
    if(best>max)return false;
  }
  return prev[b.length]<=max;
}

/* Every word a query should look for: the word itself, its Hinglish meanings,
   and a plural/singular guess. */
function expand(word:string){
  const out=new Set<string>([word]);
  (WORDS[word]||[]).forEach(w=>out.add(w));
  if(word.endsWith('s')&&word.length>3)out.add(word.slice(0,-1));
  else out.add(word+'s');
  /* a misspelling close to a word we know */
  if(word.length>=4)for(const k of Object.keys(WORDS))
    if(!WORDS[word]&&near(word,k,1))WORDS[k].forEach(w=>out.add(w));
  return [...out];
}

const haystack=(p:ShopProduct)=>norm([p.name,p.category,p.about,p.location,p.community||'',p.material||'',p.id].join(' '));

/* Returns the matching products, best first. */
export function searchProducts(all:ShopProduct[],query:string):ShopProduct[]{
  const q=norm(query);
  if(!q)return all;
  const words=q.split(' ').filter(Boolean);
  const scored=all.map(p=>{
    const hay=haystack(p),name=norm(p.name),hayWords=hay.split(' ');
    let score=0;
    for(const w of words){
      const forms=expand(w);
      let best=0;
      for(const f of forms){
        if(name.includes(f))best=Math.max(best,f===w?6:5);
        else if(hay.includes(f))best=Math.max(best,f===w?4:3);
        else if(f.length>=4&&hayWords.some(h=>h.length>=4&&near(h,f,f.length>=7?2:1)))best=Math.max(best,2);
      }
      score+=best;
    }
    return {p,score};
  }).filter(x=>x.score>0);
  scored.sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name));
  return scored.map(x=>x.p);
}

/* Used by the shop to say what it understood, when the words were not literal. */
export function searchHint(query:string){
  const words=norm(query).split(' ').filter(Boolean);
  const hits=words.flatMap(w=>WORDS[w]||[]);
  return hits.length?[...new Set(hits)].slice(0,3):[];
}
