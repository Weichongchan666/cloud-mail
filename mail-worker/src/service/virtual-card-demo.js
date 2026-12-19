import { publicAddressSamples, statesWithoutGeneralSalesTax } from './virtual-card-addresses.js';

const cardTypes = [
	{ id: 'visa', prefixes: ['400000', '400001'] },
	{ id: 'mastercard', prefixes: ['510000', '510001'] },
];
const paymentMethods = ['balance', 'transfer', 'bankCard'];
const maxAmountCents = 100000;

function addressArea(address) {
	return address.area ?? address.region;
}

const regionsByCountry = Object.fromEntries(
	Object.entries(publicAddressSamples).map(([country, samples]) => {
		const ids = [...new Set(samples.map(addressArea))];
		const regions = ids.map((id) => country === 'US'
			? { id, noStateSalesTax: statesWithoutGeneralSalesTax.has(id) }
			: { id });
		return [country, regions];
	})
);

export const demoCardOptions = {
	cardTypes,
	countries: Object.keys(publicAddressSamples),
	regionsByCountry,
	paymentMethods,
	maxAmountCents,
};

function randomInt(max) {
	return Math.floor(Math.random() * max);
}

function pick(items) {
	return items[randomInt(items.length)];
}

function isValidCountry(value) {
	return typeof value === 'string' && Object.hasOwn(publicAddressSamples, value);
}

export function createDemoCardProfile(country, { area = 'any', noStateSalesTaxOnly = false } = {}) {
	if (!isValidCountry(country) || typeof area !== 'string' || typeof noStateSalesTaxOnly !== 'boolean' ||
		(noStateSalesTaxOnly && country !== 'US')) return null;
	const candidates = publicAddressSamples[country].filter(address =>
		(area === 'any' || addressArea(address) === area || address.previousArea === area) &&
		(!noStateSalesTaxOnly || statesWithoutGeneralSalesTax.has(address.region))
	);
	if (!candidates.length) return null;

	const address = pick(candidates);
	const { line1, locality, region, postalCode } = address;
	const theme = pick(['cedar', 'cloud', 'ember', 'harbor', 'maple', 'river']);
	return {
		username: 'demo_' + theme + '_' + (10000 + randomInt(90000)),
		address: { line1, locality, region, postalCode, country, area: area === 'any' ? addressArea(address) : area },
	};
}

function mockCardNumber(prefix) {
	let digits = prefix;
	while (digits.length < 15) digits += randomInt(10);

	// Deliberately choose an invalid check digit so demo numbers cannot pass card validation.
	let sum = 0;
	for (let index = 0; index < digits.length; index++) {
		const value = Number(digits[index]) * (index % 2 === 0 ? 2 : 1);
		sum += value > 9 ? value - 9 : value;
	}
	return digits + ((11 - (sum % 10)) % 10);
}

export function issueDemoCard(input) {
	const { cardType, prefix, country, username, amountCents, paymentMethod } = input ?? {};
	const type = cardTypes.find(({ id }) => id === cardType);
	if (!type?.prefixes.includes(prefix) || !isValidCountry(country) ||
		typeof username !== 'string' || !/^demo_[a-z]+_[0-9]{5}$/.test(username) ||
		!Number.isInteger(amountCents) || amountCents < 0 || amountCents > maxAmountCents ||
		!paymentMethods.includes(paymentMethod)) return null;

	const expiry = new Date();
	const expiryMonth = String(expiry.getUTCMonth() + 1).padStart(2, '0');
	const expiryYear = String((expiry.getUTCFullYear() + 3) % 100).padStart(2, '0');

	return {
		reference: 'DEMO-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
		cardType,
		number: mockCardNumber(prefix),
		expiry: expiryMonth + '/' + expiryYear,
		cvv: String(randomInt(1000)).padStart(3, '0'),
		amountCents,
		paymentMethod,
	};
}
