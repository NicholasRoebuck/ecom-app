import { HEARING_CATALOG_CONTENT } from './hearing-catalog-content';
import { withHearingPreviewImage } from './hearing-catalog-preview';
import { Product } from './product';
describe('Hearing placeholder photography',()=>{
 const fixture=()=>({id:2,name:'Hearing Aids Item 1',departmentId:1,purchasable:false,variants:[{id:5,imageUrl:'/assets/images/products/placeholder.png',unitPrice:null,active:false,unitsInStock:0}]} as Product);
 it('assigns supplied photos without changing the original entry or commerce flags',()=>{
  const original=fixture(), result=withHearingPreviewImage(original);
  expect(result.variants[0].imageUrl).toBe('/assets/images/products/hearing/preview/iu.jpeg');
  expect(result.purchasable).toBeFalse();expect(result.variants[0].unitPrice).toBeNull();
  expect(original.variants[0].imageUrl).toContain('/placeholder.png');
 });
 it('leaves Vision entries and owner-provided photos unchanged',()=>{
  const vision={...fixture(),departmentId:2,purchasable:true};expect(withHearingPreviewImage(vision)).toBe(vision);
  const actual=fixture();actual.variants[0].imageUrl='https://example.com/real-photo.png';expect(withHearingPreviewImage(actual)).toBe(actual);
 });
 it('handles blank deployment placeholders and repeats the supplied set deterministically',()=>{
  const sample=fixture();sample.name='Sample hearing information';sample.id=1;sample.variants[0].imageUrl='';
  expect(withHearingPreviewImage(sample).variants[0].imageUrl).toContain('/iu.jpeg');
  const last=fixture();last.name='Hearing Aids Item 20';expect(withHearingPreviewImage(last).variants[0].imageUrl).toContain('/utopia.png');
  last.name='Hearing Aids Item 21';expect(withHearingPreviewImage(last).variants[0].imageUrl).toContain('/iu.jpeg');
 });
 it('matches confirmed model descriptions to their actual photos without adding prices',()=>{
  const item=fixture();item.name='Hearing Aids Item 2';const result=withHearingPreviewImage(item);
  expect(result.name).toBe('DefendEar Digital DX1');expect(result.description).toContain('Custom-fit digital earplugs');
  expect(result.variants[0].imageUrl).toContain('/defendear-dx1.jpg');expect(result.description).not.toContain('$');
  expect(item.name).toBe('Hearing Aids Item 2');
 });
 it('does not invent a model or description for unmatched photos',()=>{
  const item=fixture();item.description='Original placeholder';const result=withHearingPreviewImage(item);
  expect(result.name).toBe(item.name);expect(result.description).toBe(item.description);
 });
 it('keeps all fourteen content/photo matches free of old prices and checkout instructions',()=>{
  expect(Object.keys(HEARING_CATALOG_CONTENT).length).toBe(14);
  for(const entry of Object.values(HEARING_CATALOG_CONTENT)){
   expect(entry.name.length).toBeGreaterThan(0);expect(entry.description.length).toBeGreaterThan(30);
   expect(entry.description).not.toMatch(/\$|checkout|starting at|NRR/);
  }
 });
 it('preserves owner-edited descriptions even when the title still looks like a placeholder',()=>{
  const item=fixture();item.name='Hearing Aids Item 2';item.description='Owner-edited information';
  const result=withHearingPreviewImage(item);expect(result.name).toBe(item.name);expect(result.description).toBe(item.description);
 });
});
