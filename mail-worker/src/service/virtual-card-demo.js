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

const englishNames = {
	surnames: ['Bennett', 'Brooks', 'Hayes', 'Morgan', 'Park', 'Reed', 'Taylor', 'Walker'],
	female: ['Amelia', 'Avery', 'Claire', 'Ella', 'Emma', 'Olivia', 'Nora', 'Sophie'],
	male: ['Adam', 'Ethan', 'Henry', 'Hugo', 'James', 'Leo', 'Lucas', 'Noah'],
};
const nameStyles = {
	DE: {
		surnames: ['Braun', 'Fischer', 'Hoffmann', 'Klein', 'Schmidt', 'Wagner'],
		female: ['Clara', 'Emilia', 'Hannah', 'Lena', 'Mia', 'Sophie'],
		male: ['Emil', 'Felix', 'Jonas', 'Leon', 'Lukas', 'Paul'],
	},
	QC: {
		surnames: ['Beaulieu', 'Dubois', 'Gagnon', 'Lavoie', 'Roy', 'Tremblay'],
		female: ['Amélie', 'Camille', 'Élodie', 'Juliette', 'Léa', 'Sophie'],
		male: ['Antoine', 'Émile', 'Gabriel', 'Jules', 'Louis', 'Thomas'],
	},
	CN: {
		surnames: ['陈', '方', '何', '李', '林', '沈', '许', '周'],
		female: ['安然', '静怡', '若宁', '舒雅', '晓雨', '语桐'],
		male: ['博文', '承宇', '皓然', '明哲', '文轩', '子谦'],
	},
	JP: {
		surnames: ['青木', '伊藤', '木村', '佐藤', '鈴木', '田中', '山田', '渡辺'],
		female: ['葵', '彩花', '結衣', '咲良', '美咲', '優奈'],
		male: ['健太', '颯太', '大輝', '拓海', '遥斗', '蓮'],
	},
	SG: {
		surnames: ['Chan', 'Lee', 'Lim', 'Ng', 'Ong', 'Tan', 'Teo', 'Wong'],
		female: ['Amelia', 'Chloe', 'Hannah', 'Isabel', 'Jia Yi', 'Rachel'],
		male: ['Daniel', 'Ethan', 'Jia Jun', 'Joshua', 'Marcus', 'Sean'],
	},
};

function demoPhone(country, area) {
	if (country === 'US' || country === 'CA') {
		const areaCode = country === 'US' ? '202' : area === 'QC' ? '514' : '416';
		return '+1 ' + areaCode + ' 555 ' + String(100 + randomInt(100)).padStart(4, '0');
	}
	const lastThree = String(randomInt(1000)).padStart(3, '0');
	if (country === 'GB') return '+44 7700 900' + lastThree;
	if (country === 'DE') return '+49 30 23125 ' + lastThree;

	const masks = {
		CN: { hongKong: '+852 XXXX ', macao: '+853 6XXX ', taiwan: '+886 9XX XXX ', default: '+86 1XX XXXX ' },
		JP: { default: '+81 90-XXXX-' },
		SG: { default: '+65 8XXX ' },
	};
	const suffix = String(randomInt(10000)).padStart(4, '0');
	if (country === 'CN' && area === 'taiwan') return masks.CN.taiwan + lastThree;
	return (masks[country][area] ?? masks[country].default) + suffix;
}

function demoIdentity(country, area) {
	const names = nameStyles[country === 'CA' && area === 'QC' ? 'QC' : country] ?? englishNames;
	const gender = pick(['female', 'male']);
	const givenName = pick(names[gender]);
	const surname = pick(names.surnames);
	const fullName = country === 'CN' ? surname + givenName
		: country === 'JP' ? surname + ' ' + givenName : givenName + ' ' + surname;
	return { fullName, gender, phone: demoPhone(country, area) };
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
		...demoIdentity(country, addressArea(address)),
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
