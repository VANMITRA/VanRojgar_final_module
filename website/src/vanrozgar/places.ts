/* Where a product comes from, written properly.

   The catalogue was typed in by hand, so the place field holds things like "Bhopal mp",
   "Puri odisha" and "wast bengol", and the community field often holds a state or a language
   rather than a community. This file tidies the way those two are SHOWN. It never changes a
   product's name, price or photos, and it never invents a place that was not already in the data.

   Two rules:
   1. A place is written out in full: town first, then the state.
   2. A community is shown only when the stored value is a real artisan or tribal community
      AND the product itself says so. Anything else is a place, and only the place is shown. */

/* Every distinct place string in the catalogue, written out properly.
   The left side is exactly what is stored; the right side is only its spelling. */
const PLACE:Record<string,string>={
  'agra':'Agra, Uttar Pradesh',
  'anandnagar, pune city subdistrict, pune':'Anandnagar, Pune, Maharashtra',
  'andhra pradesh':'Andhra Pradesh',
  'assam':'Assam',
  'beed maharashtra':'Beed, Maharashtra',
  'bhopal mp':'Bhopal, Madhya Pradesh',
  'bidr karnatak':'Bidar, Karnataka',
  'chattisgarh':'Chhattisgarh',
  'gujrat':'Gujarat',
  'hampi':'Hampi, Karnataka',
  'hampi karnataka':'Hampi, Karnataka',
  'hariyana':'Haryana',
  'kach gujrat':'Kutch, Gujarat',
  'karnataka':'Karnataka',
  'madhya pradesh':'Madhya Pradesh',
  'maharashtra':'Maharashtra',
  'manipur':'Manipur',
  'mp':'Madhya Pradesh',
  'odisha':'Odisha',
  'palghar':'Palghar, Maharashtra',
  'pune':'Pune, Maharashtra',
  'pune, pune city subdistrict, pune':'Pune, Maharashtra',
  'puri odisha':'Puri, Odisha',
  'rachi jharkharnd':'Ranchi, Jharkhand',
  'rajasthan':'Rajasthan',
  'saranpur up':'Saharanpur, Uttar Pradesh',
  'telangana':'Telangana',
  'up':'Uttar Pradesh',
  'wast bengol':'West Bengal',
  'west bengal':'West Bengal',
};

/* A craft town named in the product itself, where the stored place gives only the state.
   Nothing is guessed: the town is taken from the product's own name. */
const TOWN:[RegExp,string][]=[
  [/channapatna/i,'Channapatna, Karnataka'],
];

/* Real artisan and tribal communities. A name is shown as a community only if it is on this
   list. States, districts and languages are not communities, however they were typed in. */
const COMMUNITY:Record<string,string>={
  gond:'Gond',
  pardhan:'Pardhan',
  banjara:'Banjara',
  bhil:'Bhil',
  bhill:'Bhil',
};

type Like={name:string,community?:string|null,location?:string};

/* The place, written properly. Anything the list does not know keeps its own spelling,
   with each word capitalised, so nothing is ever dropped. */
export function placeOf(p:Like):string{
  const raw=(p.location||'').trim();
  for(const [re,town] of TOWN)if(re.test(p.name))return town;
  const known=PLACE[raw.toLowerCase()];
  if(known)return known;
  return raw.replace(/\b[a-z]/g,c=>c.toUpperCase());
}

/* The community, or null when the stored value is really a place.
   The product has to name the community itself: the field alone is not enough, because the
   same community name was pasted onto products from quite different places. */
export function communityOf(p:Like):string|null{
  const raw=(p.community||'').trim().toLowerCase();
  if(!raw)return null;
  const proper=COMMUNITY[raw];
  if(!proper)return null;
  const said=`${p.name}`.toLowerCase();
  return said.includes(proper.toLowerCase())?proper:null;
}

/* One line for a card or a product page: the community when there is one, then the place. */
export function originOf(p:Like):string{
  const c=communityOf(p);
  const place=placeOf(p);
  return c?`${c} community · ${place}`:place;
}
