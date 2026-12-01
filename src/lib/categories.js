export const CATS = [
 {id:'food',n:'Khaana',c:'#2a78d6',b:6000,kw:['swiggy','zomato','chai','dinner','lunch','breakfast','nashta','cafe','pizza','burger','restaurant','khana','khaana','momos','coffee','dominos','kfc','biryani','thali','dhaba']},
 {id:'shop',n:'Shopping',c:'#eb6834',b:4000,kw:['amazon','myntra','flipkart','ajio','kapde','shoes','meesho','nykaa','shirt','tshirt','jeans','gift','watch','headphone']},
 {id:'groc',n:'Grocery',c:'#1baf7a',b:4000,kw:['blinkit','zepto','dmart','bigbasket','sabzi','doodh','milk','grocery','kirana','instamart','fruits','atta','ration']},
 {id:'travel',n:'Travel',c:'#eda100',b:2500,kw:['uber','ola','rapido','petrol','metro','auto','train','flight','bus','cab','fuel','irctc','toll','parking']},
 {id:'fun',n:'Masti',c:'#e87ba4',b:2000,kw:['movie','netflix','bookmyshow','party','game','pvr','spotify','prime','hotstar','concert','trip','outing']},
 {id:'health',n:'Health',c:'#008300',b:1500,kw:['doctor','medicine','pharmacy','gym','apollo','dawai','hospital','test','pharmeasy','1mg']},
 {id:'rent',n:'Rent',c:'#4a3aa7',b:12000,kw:['rent','kiraya','pg','maintenance','society'],fixed:true},
 {id:'bills',n:'Bills',c:'#e34948',b:2500,kw:['bijli','wifi','recharge','electricity','bill','jio','airtel','gas','water','broadband','emi'],fixed:true},
 {id:'help',n:'Maid / Cook',c:'#0e8f9c',b:0,kw:['maid','bai','cook','kaamwali','tiffin','mess','driver'],fixed:true},
 {id:'home',n:'Ghar bhejna',c:'#a0642c',b:0,kw:['ghar bheja','ghar paisa','mummy','papa','home transfer','bhai','behen'],fixed:true},
 {id:'care',n:'Grooming',c:'#b64fc8',b:0,kw:['haircut','salon','barber','parlour','grooming','laundry','dhobi','perfume','trimmer']},
 {id:'insure',n:'Insurance',c:'#5a6bd8',b:0,kw:['insurance','lic','premium','policy'],fixed:true},
 {id:'other',n:'Other',c:'#8D948F',b:500,kw:[]},
];
export const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
export const defaultBudgets = () => Object.fromEntries(CATS.map((c) => [c.id, c.b]));

export function guessCat(note) {
  const s = note.toLowerCase();
  for (const c of CATS) for (const k of c.kw) if (new RegExp('\\b' + k).test(s)) return c.id;
  return null;
}
