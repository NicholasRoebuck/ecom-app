import { HEARING_CATALOG_CONTENT } from './hearing-catalog-content';
import { Product } from './product';
// Temporary content for existing Hearing fixtures only. Owner-authored entries and photos take precedence.
const photos = ['iu.jpeg','defendear-dx1.jpg','detectable.png','eu-phoria.png','filtered.png','imsolid.png','imsolid.png','inearz-charcoal.png','inearz-zulu.png','nirvana.png','p450.png','pop-stoppers.png','pro37-solid.png','pro.png','s250.png','sleep.png','sonicguard.png','sonicguard.png','soundgear-phantom.png','utopia.png'];
export function withHearingPreviewImage(product: Product): Product {
  if (product.departmentId !== 1 || product.purchasable !== false) return product;
  const item = /\bItem ([1-9]\d*)$/.exec(product.name);
  const number = item ? Number(item[1]) : product.id;
  if (!Number.isSafeInteger(number) || number < 1) return product;
  const photo = photos[(number - 1) % photos.length];
  const imageUrl = '/assets/images/products/hearing/preview/' + photo;
  const variants = product.variants.map(variant => !variant.imageUrl || variant.imageUrl.endsWith('/placeholder.png')
    ? {...variant, imageUrl} : variant);
  const placeholder = /^(?:Hearing Aids|Music|Shooting|Misc) (?:Item [1-9]\d*|sample)$/.test(product.name);
  const originalCopy = product.description?.trim() || '';
  const placeholderCopy = !originalCopy || /^Test .+ product #[1-9]\d*$/i.test(originalCopy) || originalCopy === 'Sample listing for owner feedback.';
  const draft = placeholder && placeholderCopy ? HEARING_CATALOG_CONTENT[photo] : undefined;
  const hasOwnerPhoto = product.variants.some(variant => !!variant.imageUrl && !variant.imageUrl.endsWith('/placeholder.png'));
  if (hasOwnerPhoto) return product;
  return variants.some((variant,index) => variant !== product.variants[index])
    ? {...product, variants, ...(draft ? {name: draft.name, description: draft.description} : {})} : product;
}
