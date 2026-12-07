import type {GuestId} from './edition.ts';
import type {CharacterLookContext, CharacterModel} from './registry.ts';
import {buildGuestHead, guestHeadGeometry} from './models/guestHeads.ts';
import {commuterHoodie, fieldJacket, guestLimb, guestShoes, tiedFlannel, tourShirt, traderJacket} from './models/guestOutfits.ts';

function rider(id: GuestId, profile: string, outfit: (context: CharacterLookContext) => void): CharacterModel {
  return {
    profile,
    headGeometry: () => guestHeadGeometry(id),
    buildHips: id === 'bam-margera' ? tiedFlannel : undefined,
    legStyle: id === 'bam-margera' ? 'flared' : id === 'tony-stock' ? 'tailored' : 'standard',
    buildLook(context) {
      buildGuestHead(context.head,id);
      outfit(context);
    },
    buildLimb: (_bone, group, kind, side) => guestLimb(id,group,kind,side),
    buildShoe: group => guestShoes(id,group),
  };
}

export const editionModels = {
  'tony-stock': rider('tony-stock','side-part-and-pinstripe',traderJacket),
  'bam-margera': rider('bam-margera','knit-cap-and-tour-shirt',tourShirt),
  'eric-glyman': rider('eric-glyman','cropped-beard-and-field-jacket',fieldJacket),
  'veeral-patel': rider('veeral-patel','swept-hair-and-commuter-hoodie',commuterHoodie),
} satisfies Record<GuestId, CharacterModel>;
