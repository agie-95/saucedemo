// helpers/utils.ts
import { faker as fakerId } from '@faker-js/faker/locale/id_ID';
import { faker } from '@faker-js/faker';

// Jelas: ini untuk generate identifier, bukan human name
export function generateRandomIdentifier(prefix: string = ''): string {
  return `${prefix}${faker.string.alphanumeric({ length: 6, casing: 'lower' })}`;
}

// Tambahkan type untuk explicit contract
export interface CheckoutData {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export function generateCheckoutData(): CheckoutData {
  return {
    firstName: fakerId.person.firstName('female'),   // nama cewe Indonesia
    lastName: fakerId.person.lastName('female'),              // nama belakang Indonesia
    postalCode: faker.location.zipCode('#####'),      // pastikan format sesuai requirement app
  };
}