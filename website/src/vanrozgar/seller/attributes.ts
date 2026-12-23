/* The questions asked about a product, which change with the category and the kind of piece.
   suggestAttributes() is the one call the backend AI replaces: with VITE_SELLER_API set it asks
   POST /seller/ai/attributes; until then it answers here, from the category, the product name
   and the main colour of the first photo. The seller always checks and corrects the answers. */
import {http} from './api';
import {USE_REAL_API} from './config';

export type AttrDef={key:string,label:string,type:'text'|'number'|'select',unit?:string,options?:string[],ph?:string};
export type AttrSuggestion={category:string,attributes:AttrDef[],values:Record<string,string>};

const N=(key:string,label:string,unit:string,ph:string):AttrDef=>({key,label,type:'number',unit,ph});
const T=(key:string,label:string,ph:string):AttrDef=>({key,label,type:'text',ph});
const S=(key:string,label:string,options:string[]):AttrDef=>({key,label,type:'select',options});
const COLOUR=T('colour','Colour','e.g. Natural brown, Indigo blue');
const MATERIAL=T('material','Material','e.g. Bamboo, Brass, Cotton');

/* The kind of piece, from words in its name, so a basket and a bag in the same category
   are asked different things. */
const has=(name:string,re:RegExp)=>re.test(name.toLowerCase());

export function attributesFor(category:string,name=''):AttrDef[]{
  switch(category){
    case 'Paintings & Wall Art':return [N('length','Length','cm','e.g. 60'),N('breadth','Breadth','cm','e.g. 45'),
      S('medium','Medium',['Natural colours','Acrylic','Watercolour','Oil','Ink','Mixed']),
      S('surface','Painted on',['Canvas','Paper','Cloth','Wood','Wall plate','Other']),S('framed','Framed?',['Yes','No'])];
    case 'Textiles, Clothing & Footwear':
      if(has(name,/saree|sari|stole|dupatta|scarf|shawl/))return [N('length','Length','m','e.g. 5.5'),
        T('fabric','Fabric','e.g. Handloom cotton, Silk'),COLOUR,T('design','Design or pattern','e.g. Temple border, Ikat')];
      if(has(name,/mojari|jutti|chappal|shoe|sandal|kolhapuri/))return [T('size','Size','e.g. UK 7'),COLOUR,MATERIAL];
      return [S('size','Size',['XS','S','M','L','XL','XXL','Free size']),T('fabric','Fabric','e.g. Khadi cotton'),COLOUR,
        T('design','Design or pattern','e.g. Hand block print')];
    case 'Jewellery & Accessories':return [MATERIAL,T('size','Size','e.g. Bangle size 2.6, Earring drop 4 cm'),COLOUR,
      N('weight','Weight','g','e.g. 18')];
    case 'Bags, Baskets & Natural Fibre':
      if(has(name,/bag|tote|pouch|purse/))return [N('length','Length','cm','e.g. 35'),N('height','Height','cm','e.g. 30'),MATERIAL,COLOUR];
      return [N('diameter','Diameter','cm','e.g. 25'),N('height','Height','cm','e.g. 15'),MATERIAL,COLOUR];
    case 'Home Decor & Showpieces':return [N('height','Height','cm','e.g. 30'),N('width','Width','cm','e.g. 12'),
      N('depth','Depth','cm','e.g. 12'),MATERIAL,COLOUR];
    case 'Kitchen & Dining':return [MATERIAL,T('capacity','Size or capacity','e.g. 250 ml, 10-inch plate'),
      N('pieces','Pieces in the set','','e.g. 4'),COLOUR];
    case 'Toys, Dolls & Gifts':return [N('height','Height','cm','e.g. 20'),MATERIAL,COLOUR,
      S('age','Suitable age',['All ages','3 years and up','6 years and up','12 years and up','Decorative, not a toy'])];
    case 'Food & Forest Produce':return [T('packSize','Pack size','e.g. 250 g jar'),T('shelfLife','Shelf life','e.g. 6 months')];
    default:return [T('size','Size or dimensions','e.g. 20 cm x 15 cm'),MATERIAL,COLOUR];
  }
}

/* ---- what the photo shows: its main colour, named in plain words ---- */
const NAMED:[string,number,number,number][]=[
  ['White',240,240,240],['Cream',236,226,198],['Beige',214,196,160],['Natural brown',150,105,60],['Dark brown',85,55,35],
  ['Black',30,30,30],['Grey',128,128,128],['Red',190,40,40],['Maroon',120,30,40],['Orange',225,120,40],
  ['Yellow',230,200,60],['Mustard',200,160,40],['Green',60,140,70],['Olive green',110,120,50],['Teal',30,120,120],
  ['Blue',40,90,190],['Indigo blue',40,50,110],['Pink',225,120,160],['Purple',120,60,140],['Gold',200,165,80],['Silver',190,190,195],
];
async function mainColour(url:string):Promise<string>{
  return new Promise(res=>{
    const img=new Image();
    img.onload=()=>{try{
      const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d')!;
      /* the middle of the photo, where the product usually is */
      x.drawImage(img,img.width*.2,img.height*.2,img.width*.6,img.height*.6,0,0,40,40);
      const d=x.getImageData(0,0,40,40).data;let r=0,g=0,b=0,n=0;
      for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
      r/=n;g/=n;b/=n;
      let best='',bd=1e9;for(const [nm,R,G,B] of NAMED){const dd=(R-r)**2+(G-g)**2+(B-b)**2;if(dd<bd){bd=dd;best=nm}}
      res(best);
    }catch{res('')}};
    img.onerror=()=>res('');img.src=url;
  });
}
const MATERIAL_WORDS=['bamboo','brass','bell metal','copper','iron','silver','gold','wood','cotton','silk','jute','khadi','clay',
  'terracotta','stone','glass','leather','lac','shell','banana fibre','sabai grass','kauna','paper','canvas'];

export async function suggestAttributes(category:string,name:string,photos:string[]):Promise<AttrSuggestion>{
  if(USE_REAL_API)return http<AttrSuggestion>('POST','/seller/ai/attributes',{category,name,photos});
  const attributes=attributesFor(category,name);
  const values:Record<string,string>={};
  const keys=new Set(attributes.map(a=>a.key));
  if(keys.has('colour')&&photos[0]){const c=await mainColour(photos[0]);if(c)values.colour=c}
  const mat=MATERIAL_WORDS.find(w=>name.toLowerCase().includes(w));
  if(keys.has('material')&&mat)values.material=mat.replace(/\b\w/g,ch=>ch.toUpperCase());
  return {category,attributes,values};
}

/* One readable line for the product page, from the measurements given. */
export function sizeLine(defs:AttrDef[],v:Record<string,string>):string{
  const dims=defs.filter(d=>d.type==='number'&&d.unit&&v[d.key]).map(d=>`${d.label} ${v[d.key]} ${d.unit}`);
  const size=v.size||v.capacity||v.packSize||'';
  return [...dims,size].filter(Boolean).join(' · ');
}
