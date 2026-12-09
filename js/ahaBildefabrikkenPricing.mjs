// Public planning rates shared by browser and server. Not an approval or live quote.
// Official API pricing reviewed 2026-12-09; USD cents, one output, no reference images.
export const runwayPriceSource='https://docs.dev.runwayml.com/guides/pricing/';
export const runwayPriceDate='2026-12-09';
const rates=Object.freeze({
 '1920:1920':[2,3,11], '1920:1280':[1,2,6], '1280:1920':[1,2,6],
 '2560:2560':[2,4,16], '2560:1712':[1,2,8], '1712:2560':[1,2,8],
 '2560:1440':[1,2,6], '1440:2560':[1,2,6]
});
export function runwayBaseCents(ratio,quality){
 const index=['low','medium','high'].indexOf(quality);
 if(index<0||!Object.hasOwn(rates,ratio))throw Error('Unsupported priced format');
 return rates[ratio][index];
}
