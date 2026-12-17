/* Sample requests so the My requests screens have something to show. TODO: replace with API calls.
   `p` is a product slug from products.ts and `v` is that product's place. */
export type Status='pending'|'countered'|'accepted'|'rejected'|'cancelled';
export type Req={id:string,p:string,v:string,qty:number,st:Status,d:string,why:string,how:string,need:string,msg?:string,co?:{qty:number,msg:string}};

export const STATUS_LABEL:Record<Status,string>={pending:'Pending',countered:'Counter offer',accepted:'Accepted',rejected:'Rejected',cancelled:'Cancelled'};

export const MOCK_REQUESTS:Req[]=[
  {id:'VR-0005',p:'channapatna-wooden-toys',v:'karnataka',qty:4,st:'pending',d:'27 Oct 2026',why:'A gift',how:'Pick up',need:'2026-11-10'},
  {id:'VR-0004',p:'rajasthani-mojari-jutti',v:'Rajasthan',qty:6,st:'accepted',d:'24 Oct 2026',why:'Resale in my shop',how:'Deliver to me',need:'2026-11-05',msg:'Accepted. The pairs will be ready from Monday.'},
  {id:'VR-0003',p:'lac-bangles',v:'Karnataka',qty:12,st:'countered',d:'22 Oct 2026',why:'Resale in my shop',how:'Pick up',need:'2026-11-02',co:{qty:8,msg:'We can make 8 sets now. The rest will be ready in two weeks.'}},
  {id:'VR-0002',p:'odisha-pattachitra-painting',v:'Puri odisha',qty:2,st:'rejected',d:'20 Oct 2026',why:'Resale in my shop',how:'Deliver to me',need:'2026-10-30',msg:'Both pieces are already promised to another buyer. Please ask again after the next batch.'},
  {id:'VR-0001',p:'assam-pickle-achar',v:'assam',qty:3,st:'cancelled',d:'18 Oct 2026',why:'My own use',how:'Pick up',need:'2026-11-05'},
];
