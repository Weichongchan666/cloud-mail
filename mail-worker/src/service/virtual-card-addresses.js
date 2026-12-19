import { chinaAddressSamples } from './virtual-card-addresses-cn.js';
import { japanAddressSamples } from './virtual-card-addresses-jp.js';
import {
	canadaAddressSamples,
	germanyAddressSamples,
	singaporeAddressSamples,
	ukAddressSamples,
} from './virtual-card-addresses-regions.js';
import { usAddressSamples } from './virtual-card-addresses-us.js';

// Expose only regions that have at least one published address.
export const publicAddressSamples = {
	US: usAddressSamples,
	CA: canadaAddressSamples,
	GB: ukAddressSamples,
	DE: germanyAddressSamples,
	JP: japanAddressSamples,
	SG: singaporeAddressSamples,
	CN: chinaAddressSamples,
};

// Statewide general sales tax only. Local or special taxes can still apply.
export const statesWithoutGeneralSalesTax = new Set(['AK', 'DE', 'MT', 'NH', 'OR']);
