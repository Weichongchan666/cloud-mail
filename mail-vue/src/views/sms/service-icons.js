// Match the provider's displayed brand name. Provider codes are only for API requests.
const brands = [
  ['logos:google', 'Google', 'Google,youtube,Gmail'],
  ['logos:telegram', 'Telegram'],
  ['logos:whatsapp-icon', 'WhatsApp', 'WhatsApp Business'],
  ['logos:facebook', 'Facebook'],
  ['simple-icons:openai', 'OpenAI', 'ChatGPT'],
  ['simple-icons:tinder', 'Tinder'],
  ['logos:instagram-icon', 'Instagram', 'Instagram+Threads'],
  ['logos:tiktok-icon', 'TikTok', 'TikTok/Douyin'],
  ['logos:discord-icon', 'Discord'],
  ['fa6-brands:amazon', 'Amazon'],
  ['fa6-brands:uber', 'Uber'],
  ['simple-icons:x', 'Twitter/X', 'Twitter'],
  ['fa6-brands:vk', 'vk.com', 'VK'],
  ['fa6-brands:odnoklassniki', 'ok.ru', 'Odnoklassniki'],
  ['logos:netflix-icon', 'Netflix'],
  ['logos:microsoft-icon', 'Microsoft'],
  ['logos:linkedin-icon', 'LinkedIn'],
  ['logos:spotify-icon', 'Spotify'],
  ['logos:paypal', 'PayPal'],
  ['simple-icons:snapchat', 'Snapchat'],
  ['simple-icons:wechat', 'WeChat'],
  ['simple-icons:alipay', 'Alipay', 'Alipay/Alibaba/1688'],
  ['simple-icons:line', 'Line messenger'],
  ['simple-icons:xiaohongshu', 'RedBook', 'Xiaohongshu', '小红书'],
  ['simple-icons:googlechat', 'Google Chat'],
  ['simple-icons:apple', 'Apple'],
  ['simple-icons:xiaomi', 'Xiaomi'],
  ['simple-icons:baidu', 'Baidu'],
  ['simple-icons:reddit', 'Reddit'],
  ['simple-icons:ebay', 'eBay'],
  ['simple-icons:deliveroo', 'Deliveroo'],
  ['simple-icons:twitch', 'Twitch'],
  ['simple-icons:kakaotalk', 'KakaoTalk'],
  ['simple-icons:airbnb', 'Airbnb'],
  ['simple-icons:steam', 'Steam'],
  ['simple-icons:protonmail', 'ProtonMail'],
  ['simple-icons:sinaweibo', 'Weibo'],
  ['simple-icons:bookingdotcom', 'Booking.com'],
  ['simple-icons:viber', 'Viber'],
  ['simple-icons:signal', 'Signal'],
];

function normalizeBrand(name) {
  return String(name ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
}

const iconByName = new Map(
  brands.flatMap(([icon, ...names]) => names.map((name) => [normalizeBrand(name), icon]))
);

export function serviceIcon(service) {
  return iconByName.get(normalizeBrand(service?.name)) ?? '';
}
