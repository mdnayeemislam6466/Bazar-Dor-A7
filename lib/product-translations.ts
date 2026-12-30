import type { Product } from '@/lib/products';
import type { Language } from '@/lib/i18n';

const productNames: Record<string, string> = {
  'স্বর্ণমাছি চাল': 'Swarnamashi Rice',
  'মিনিকেট চাল': 'Miniket Rice',
  'নাজির চাল': 'Nazir Rice',
  'বাটাম সাইত চাল': 'Batam Sait Rice',
  'মসুর ডাল': 'Red Lentils',
  'ছোলা': 'Chickpeas',
  'সয়াবিন তেল': 'Soybean Oil',
  'আলু': 'Potato',
  'পেঁয়াজ': 'Onion',
  'আদা': 'Ginger',
  'বেগুন': 'Eggplant',
  'কাঁচামরিচ': 'Green Chili',
  'রুই মাছ': 'Rui Fish',
  'ইলিশ মাছ': 'Hilsa Fish',
  'ব্রয়লার মুরগি': 'Broiler Chicken',
  'গরুর মাংস': 'Beef',
  'ডিম': 'Eggs',
  'দুধ': 'Milk',
  'রসুন': 'Garlic',
  'টমেটো': 'Tomato',
  'ক্যাপসিকাম': 'Bell Pepper',
  'তেলাপিয়া মাছ': 'Tilapia Fish',
};

export function getProductName(product: Product, language: Language) {
  if (language === 'bn') return product.name;
  return productNames[product.name] || product.name;
}

export function getProductUnit(unit: string, language: Language) {
  if (language === 'bn') return unit;

  const units: Record<string, string> = {
    'প্রতি কেজি': 'per kg',
    'প্রতি লিটার': 'per litre',
    'প্রতি ডজন': 'per dozen',
    'প্রতি পিস': 'per piece',
    'প্রতি হালি': 'per 4 pieces',
    'প্রতি মণ': 'per maund',
  };

  return units[unit] || unit.replace('প্রতি ', 'per ');
}
